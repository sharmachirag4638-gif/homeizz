import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { createAdmin } from '@/lib/supabase-server';
import {
  isSubscriptionCharged,
  planFromRazorpayPlanId,
  shouldPreserveNewerSubscriptionStatus,
  subscriptionPatchFromRazorpay,
  updateBillingMetadata,
} from '@/lib/billing';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const PROFILE_FIELDS =
  'id, plan, billing_interval, subscription_status, razorpay_subscription_id, subscription_current_start, subscription_cancel_at_cycle_end, subscription_pending_plan, subscription_pending_interval';

function timingSafeHexEqual(expected, received) {
  const a = Buffer.from(expected, 'hex');
  const b = Buffer.from(received || '', 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function verifyWebhookSignature(rawBody, signature) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) throw new Error('RAZORPAY_WEBHOOK_SECRET is not configured');

  const expected = crypto
    .createHmac('sha256', secret)
    .update(rawBody)
    .digest('hex');

  return timingSafeHexEqual(expected, signature);
}

async function findProfile(admin, subscription) {
  const subscriptionId = subscription?.id;
  const noteUserId = subscription?.notes?.homeizz_user_id;

  if (subscriptionId) {
    const { data } = await admin
      .from('profiles')
      .select(PROFILE_FIELDS)
      .eq('razorpay_subscription_id', subscriptionId)
      .maybeSingle();
    if (data) return data;
  }

  if (noteUserId) {
    const { data } = await admin
      .from('profiles')
      .select(PROFILE_FIELDS)
      .eq('id', noteUserId)
      .maybeSingle();
    if (data) return data;
  }

  return null;
}

export async function POST(req) {
  let admin = null;
  let recordedEventId = null;
  try {
    const rawBody = await req.text();
    const signature = req.headers.get('x-razorpay-signature');
    const headerEventId = req.headers.get('x-razorpay-event-id');

    if (!signature || !verifyWebhookSignature(rawBody, signature)) {
      return NextResponse.json({ ok: false, error: 'invalid signature' }, { status: 400 });
    }

    const event = JSON.parse(rawBody);
    const eventType = event?.event || 'unknown';
    const subscription = event?.payload?.subscription?.entity;
    const payment = event?.payload?.payment?.entity;

    if (!subscription?.id) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    admin = createAdmin();
    const profile = await findProfile(admin, subscription);

    // Record the event BEFORE applying it, so a concurrent Razorpay retry
    // dedupes on the unique event_id instead of double-applying. If
    // applying fails below, the record is removed so the retry can
    // reprocess. Fallback id covers the (rare) missing header case.
    const eventId =
      headerEventId ||
      `fallback:${eventType}:${subscription.id}:${event?.created_at || ''}`;
    const { data: inserted, error: eventError } = await admin
      .from('subscription_events')
      .upsert(
        {
          event_id: eventId,
          profile_id: profile?.id || null,
          razorpay_subscription_id: subscription.id,
          event_type: eventType,
          payload: event,
        },
        { onConflict: 'event_id', ignoreDuplicates: true },
      )
      .select('event_id');
    if (eventError) {
      console.error('[razorpay/webhook] event log failed', eventError);
      return NextResponse.json({ ok: false, error: 'database update failed' }, { status: 500 });
    }
    if (!inserted || inserted.length === 0) {
      return NextResponse.json({ ok: true, duplicate: true });
    }
    recordedEventId = eventId;

    if (!profile?.id) {
      return NextResponse.json({ ok: true, ignored: true, reason: 'no profile' });
    }

    // Stale subscription: the profile has moved on to a different
    // subscription (e.g. cancelled autopay replaced by a new one). Events
    // for the old id must not overwrite current billing state. A profile
    // with no subscription id yet accepts its first one.
    if (
      profile.razorpay_subscription_id &&
      profile.razorpay_subscription_id !== subscription.id
    ) {
      return NextResponse.json({ ok: true, ignored: true, reason: 'stale subscription' });
    }

    const mappedPlan = planFromRazorpayPlanId(subscription.plan_id);
    const charged = isSubscriptionCharged(subscription);
    const pendingWasApplied =
      charged &&
      mappedPlan &&
      profile.subscription_pending_plan === mappedPlan.planId &&
      profile.subscription_pending_interval === mappedPlan.billingInterval;

    const patch = subscriptionPatchFromRazorpay(subscription, {
      subscription_cancel_at_cycle_end:
        subscription.status === 'cancelled' ? false : profile.subscription_cancel_at_cycle_end || false,
      subscription_pending_plan: pendingWasApplied ? null : profile.subscription_pending_plan || null,
      subscription_pending_interval: pendingWasApplied ? null : profile.subscription_pending_interval || null,
      subscription_last_payment_id: payment?.id || null,
      subscription_last_event: eventType,
    });

    if (shouldPreserveNewerSubscriptionStatus(profile.subscription_status, patch.subscription_status)) {
      patch.subscription_status = profile.subscription_status;
    }

    if (subscription.status !== 'cancelled' && subscription.ended_at == null) {
      delete patch.subscription_cancelled_at;
    }

    const { error: updateError } = await admin.from('profiles').update(patch).eq('id', profile.id);
    if (updateError) {
      console.error('[razorpay/webhook] profile update failed', updateError);
      throw new Error('database update failed');
    }

    const { data: userData } = await admin.auth.admin.getUserById(profile.id);
    if (userData?.user) {
      await updateBillingMetadata(admin, userData.user, patch);
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    // Applying failed after recording: drop the dedupe record so
    // Razorpay's retry reprocesses this event instead of acking it away.
    if (admin && recordedEventId) {
      await admin
        .from('subscription_events')
        .delete()
        .eq('event_id', recordedEventId)
        .then(() => null, () => null);
    }
    console.error('[razorpay/webhook]', error);
    return NextResponse.json({ ok: false, error: error.message || 'server error' }, { status: 500 });
  }
}

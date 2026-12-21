import { NextResponse } from 'next/server';
import { createServer, createAdmin } from '@/lib/supabase-server';
import { trialEndsAt } from '@/lib/trial';
import {
  findPlan,
  getPlanPrice,
  getRazorpayPlanId,
  hasLiveSubscription,
  isProfessionalAccount,
  isTerminalSubscription,
  normalizeBillingInterval,
  razorpayRequest,
  subscriptionPatchFromRazorpay,
  updateBillingMetadata,
} from '@/lib/billing';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function totalBillingCycles(interval) {
  return interval === 'annual' ? 10 : 120;
}

async function getProfile(admin, userId) {
  const { data } = await admin
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();
  return data || null;
}

export async function POST(req) {
  try {
    const sb = createServer();
    const { data: userData } = await sb.auth.getUser();
    const user = userData?.user;
    if (!user) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 });

    const body = await req.json();
    // Autopay during trial: mandate is authorised now, first charge is
    // deferred to trial end via Razorpay start_at. ₹0 during the trial,
    // cancel anytime before the first charge.
    const autopay = body?.autopay === true;
    const targetPlanId = body?.planId || (autopay ? 'starter' : undefined);
    const billingInterval = normalizeBillingInterval(body?.billingInterval || body?.billing);
    const targetPlan = findPlan(targetPlanId);
    if (!targetPlan) return NextResponse.json({ error: 'invalid plan' }, { status: 400 });

    const { envName, razorpayPlanId } = getRazorpayPlanId(targetPlanId, billingInterval);
    if (!razorpayPlanId) {
      return NextResponse.json({ error: `${envName} is not configured` }, { status: 500 });
    }

    const admin = createAdmin();
    const profile = await getProfile(admin, user.id);
    if (!isProfessionalAccount(user, profile)) {
      return NextResponse.json({ error: 'professional account required' }, { status: 403 });
    }

    const existingStatus = profile?.subscription_status;
    const existingSubscriptionId = profile?.razorpay_subscription_id;
    const existingIsReusable =
      existingSubscriptionId &&
      existingStatus === 'created' &&
      profile?.razorpay_plan_id === razorpayPlanId;

    if (existingIsReusable) {
      return NextResponse.json({
        keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        subscriptionId: existingSubscriptionId,
        planId: targetPlanId,
        billingInterval,
        amount: getPlanPrice(targetPlanId, billingInterval),
        status: existingStatus,
      });
    }

    if (existingSubscriptionId && hasLiveSubscription(existingStatus)) {
      return NextResponse.json({ error: 'Use change plan for an existing subscription' }, { status: 409 });
    }

    if (existingSubscriptionId && existingStatus && !isTerminalSubscription(existingStatus)) {
      await razorpayRequest(`/subscriptions/${existingSubscriptionId}/cancel`, {
        method: 'POST',
        body: { cancel_at_cycle_end: false },
      }).catch(() => null);
    }

    // Trial rule: 90 day free trial is Starter only. Growth and Pro are paid immediately, no trial deferral.
    const trialEnd = autopay && targetPlanId === 'starter' ? trialEndsAt(profile, user) : null;
    const startAt = trialEnd && trialEnd.getTime() > Date.now()
      ? Math.floor(trialEnd.getTime() / 1000)
      : null;

    const subscriptionBody = {
      plan_id: razorpayPlanId,
      total_count: totalBillingCycles(billingInterval),
      quantity: 1,
      customer_notify: true,
      ...(startAt ? { start_at: startAt } : {}),
      notes: {
        homeizz_user_id: user.id,
        homeizz_email: user.email || '',
        homeizz_plan: targetPlanId,
        homeizz_billing_interval: billingInterval,
        homeizz_autopay_trial: startAt ? 'yes' : 'no',
      },
    };

    const subscription = await razorpayRequest('/subscriptions', {
      method: 'POST',
      body: subscriptionBody,
    });

    // A just-created subscription has not charged anything yet (autopay
    // during the trial defers the first charge to trial end). Keep the
    // account on Starter and record the target as pending; the webhook /
    // verify flow promotes it only once a charge actually happens.
    const patch = subscriptionPatchFromRazorpay(subscription, {
      plan: 'starter',
      billing_interval: billingInterval,
      subscription_status: subscription.status || 'created',
      subscription_cancel_at_cycle_end: false,
      subscription_cancelled_at: null,
      subscription_pending_plan: targetPlanId,
      subscription_pending_interval: billingInterval,
      subscription_last_event: 'subscription.created',
    });

    const { error: dbError } = await admin.from('profiles').upsert({
      id: user.id,
      full_name: profile?.full_name || user.user_metadata?.full_name || '',
      phone: profile?.phone || user.user_metadata?.phone || '',
      user_type: profile?.user_type || 'professional',
      ...patch,
    }, { onConflict: 'id' });
    if (dbError) throw dbError;

    await updateBillingMetadata(admin, user, patch);

    return NextResponse.json({
      keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
      subscriptionId: subscription.id,
      shortUrl: subscription.short_url,
      planId: targetPlanId,
      billingInterval,
      amount: getPlanPrice(targetPlanId, billingInterval),
      status: subscription.status,
      startAt: subscription.start_at,
      autopay: !!startAt,
      paidImmediately: !startAt,
      firstChargeAt: startAt ? new Date(startAt * 1000).toISOString() : null,
    });
  } catch (error) {
    console.error('[razorpay/create-subscription]', error);
    return NextResponse.json({ error: error.message || 'server error' }, { status: error.status || 500 });
  }
}

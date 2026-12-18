import { Resend } from "resend";
import { waitUntil } from "@vercel/functions";
import { createAdmin } from "@/lib/supabase-server";
import { escapeHTML } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

let _resend = null;
function getResend() {
  if (_resend) return _resend;
  const key = process.env.RESEND_API_KEY;
  if (!key) return null;
  _resend = new Resend(key);
  return _resend;
}

const KINDS = ["professional", "homeowner"];

// Simple in-memory IP throttle (per server instance): max 5 leads/hour/IP.
// Vercel sets x-forwarded-for; first entry is the client IP.
const RATE_LIMIT = 5;
const RATE_WINDOW_MS = 60 * 60 * 1000;
const leadHits = new Map();
function rateLimited(request) {
  const ip =
    (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() ||
    "unknown";
  const now = Date.now();
  const hits = (leadHits.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
  if (hits.length >= RATE_LIMIT) {
    leadHits.set(ip, hits);
    return true;
  }
  hits.push(now);
  leadHits.set(ip, hits);
  if (leadHits.size > 5000) leadHits.clear();
  return false;
}
const MAX = {
  name: 120,
  phone: 20,
  email: 160,
  city: 80,
  category: 120,
  portfolio_url: 300,
  budget: 60,
  message: 1500,
  source: 80,
};

function clean(v, field) {
  if (v == null) return null;
  const s = String(v).trim();
  if (!s) return null;
  return s.slice(0, MAX[field] || 200);
}

// Indian mobile: 10 digits starting 6-9, optionally +91 / 0 prefixed.
function normalisePhone(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  const ten = digits.length > 10 ? digits.slice(-10) : digits;
  if (!/^[6-9]\d{9}$/.test(ten)) return null;
  return ten;
}

/**
 * POST /api/lead
 * Public endpoint. Captures a professional signup or a homeowner match
 * request without requiring an account. Writes with the service role key,
 * so nothing is exposed through the anon key. Never accepts a recipient or
 * HTML from the client.
 */
export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));

    // Honeypot — bots fill hidden fields, humans don't.
    if (body?.company) return Response.json({ ok: true });

    if (rateLimited(request)) {
      return Response.json(
        { error: "Too many requests. Please try again later." },
        { status: 429 },
      );
    }

    const kind = String(body?.kind || "");
    if (!KINDS.includes(kind)) {
      return Response.json({ error: "Invalid request." }, { status: 400 });
    }

    const name = clean(body?.name, "name");
    const phone = normalisePhone(body?.phone);
    if (!name || name.length < 2) {
      return Response.json(
        { error: "Please enter your name." },
        { status: 400 },
      );
    }
    if (!phone) {
      return Response.json(
        { error: "Please enter a valid 10-digit mobile number." },
        { status: 400 },
      );
    }

    const row = {
      kind,
      name,
      phone,
      email: clean(body?.email, "email"),
      city: clean(body?.city, "city"),
      category: clean(body?.category, "category"),
      portfolio_url: clean(body?.portfolio_url, "portfolio_url"),
      budget: clean(body?.budget, "budget"),
      message: clean(body?.message, "message"),
      source: clean(body?.source, "source"),
    };

    let admin;
    try {
      admin = createAdmin();
    } catch {
      console.error("[lead] SUPABASE_SERVICE_ROLE_KEY missing");
      return Response.json(
        {
          error:
            "We could not save that right now. Please email hello@homeizz.in instead.",
        },
        { status: 500 },
      );
    }

    // Insert only: an upsert would let anyone overwrite someone else's lead
    // by resubmitting with their phone number. A duplicate is treated as
    // already-received and the original row is left untouched.
    const { error } = await admin.from("leads").insert(row);
    if (error?.code === "23505") return Response.json({ ok: true, duplicate: true });

    if (error) {
      console.error("[lead] insert failed:", error.message);
      return Response.json(
        {
          error:
            "We could not save that right now. Please email hello@homeizz.in instead.",
        },
        { status: 500 },
      );
    }

    // Notify ourselves. Non-fatal: the lead is already saved.
    const to = process.env.LEAD_NOTIFY_EMAIL;
    const resend = getResend();
    if (to && resend) {
      const e = escapeHTML;
      const isPro = kind === "professional";
      const rows = [
        ["Name", row.name],
        ["Phone", row.phone],
        ["Email", row.email],
        ["City", row.city],
        [isPro ? "Does" : "Project", row.category],
        isPro ? ["Portfolio", row.portfolio_url] : ["Budget", row.budget],
        ["Message", row.message],
        ["Source", row.source],
      ].filter(([, v]) => v);

      // Notify in the background: the lead is saved, so the response
      // should not wait on Resend. waitUntil keeps the function alive
      // until the email finishes on Vercel.
      const sendPromise = resend.emails.send({
          from: "Homeizz <notifications@homeizz.in>",
          to,
          subject: isPro
            ? `New professional signup — ${row.name}${row.city ? ", " + row.city : ""}`
            : `New homeowner lead — ${row.name}${row.city ? ", " + row.city : ""}`,
          html: `<div style="font-family:sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#FAF6F0;border-radius:16px;">
 <h2 style="color:#C4622D;margin:0 0 16px;">${isPro ? "New professional signup" : "New homeowner lead"}</h2>
 <div style="background:#fff;border-radius:12px;padding:20px;border:1px solid #E2CDB8;">
 <table style="width:100%;border-collapse:collapse;font-size:14px;">
 ${rows.map(([k, v]) => `<tr><td style="padding:7px 0;color:#8C6444;width:110px;vertical-align:top;">${e(k)}</td><td style="padding:7px 0;color:#2C1508;font-weight:600;">${e(v)}</td></tr>`).join("")}
 </table>
 </div>
 <p style="color:#8C6444;font-size:13px;margin:16px 0 0;">Call within 24 hours. A lead you ring the same day converts several times better than one you ring on day three.</p>
</div>`,
      }).catch((mailErr) => {
        console.error("[lead] notify email failed:", mailErr?.message);
      });
      try { waitUntil(sendPromise); } catch { /* local dev: fire and forget */ }
    }

    return Response.json({ ok: true });
  } catch (e) {
    console.error("[lead]", e);
    return Response.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}

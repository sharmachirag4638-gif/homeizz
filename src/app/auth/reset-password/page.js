"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase-browser";

export const dynamic = "force-dynamic";

// Landing page for the Supabase password-recovery email link.
// The recovery session is picked up from the URL by supabase-js;
// we then let the user set a new password.
export default function ResetPasswordPage() {
  const sb = createClient();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    sb.auth.getSession().then(({ data }) => setReady(!!data.session));
    const { data: sub } = sb.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || session) setReady(true);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  async function submit(e) {
    e.preventDefault();
    setErr("");
    if (password.length < 8) return setErr("Password must be at least 8 characters.");
    if (password !== confirm) return setErr("Passwords do not match.");
    setBusy(true);
    const { error } = await sb.auth.updateUser({ password });
    setBusy(false);
    if (error) return setErr(error.message || "Could not reset password. Request a new link.");
    setDone(true);
    setTimeout(() => router.push("/dashboard"), 1500);
  }

  const inp = {
    width: "100%", padding: "13px 16px", border: "1.5px solid #E5E7EB",
    borderRadius: 12, fontSize: "16px", color: "#111", background: "#fff",
    outline: "none", fontFamily: "var(--fb)", boxSizing: "border-box",
  };
  const lbl = { display: "block", fontSize: ".8rem", fontWeight: 600, color: "#374151", marginBottom: 6 };

  return (
    <div style={{ minHeight: "100vh", background: "var(--c)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div style={{ width: "100%", maxWidth: 420, background: "#fff", borderRadius: 20, padding: "36px 32px", border: "1.5px solid var(--borderl)", boxShadow: "var(--sh)" }}>
        <a href="/" aria-label="Homeizz home" style={{ fontFamily: "var(--fd)", fontSize: "1.5rem", fontWeight: 700, color: "var(--t)", marginBottom: 20, display: "inline-block", textDecoration: "none" }}>
          Home<span style={{ color: "var(--b)" }}>izz</span>
        </a>
        <h1 style={{ fontFamily: "var(--fd)", color: "var(--b)", fontSize: "1.6rem", marginBottom: 8 }}>Set a new password</h1>
        {done ? (
          <p style={{ color: "var(--tm)", lineHeight: 1.7 }}>Password updated. Taking you to your dashboard…</p>
        ) : !ready ? (
          <p style={{ color: "var(--tm)", lineHeight: 1.7 }}>
            This page works from the password-reset link in your email. If the
            link has expired, go to <a href="/auth" style={{ color: "var(--t)", fontWeight: 600 }}>sign in</a> and
            tap “Forgot password?” to get a fresh one.
          </p>
        ) : (
          <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 16 }}>
            {err && <div style={{ background: "#FEF2F2", border: "1px solid #FECACA", color: "#DC2626", borderRadius: 10, padding: "11px 14px", fontSize: ".84rem" }}>{err}</div>}
            <div>
              <label htmlFor="new-password" style={lbl}>New password</label>
              <input id="new-password" type="password" autoComplete="new-password" required minLength={8}
                value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Min 8 characters" style={inp} />
            </div>
            <div>
              <label htmlFor="confirm-password" style={lbl}>Confirm new password</label>
              <input id="confirm-password" type="password" autoComplete="new-password" required minLength={8}
                value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Repeat password" style={inp} />
            </div>
            <button type="submit" disabled={busy}
              style={{ padding: 14, background: busy ? "#E5E7EB" : "var(--t)", color: "#fff", border: "none", borderRadius: 12, fontWeight: 700, cursor: busy ? "not-allowed" : "pointer", fontSize: ".95rem" }}>
              {busy ? "Updating…" : "Update password"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

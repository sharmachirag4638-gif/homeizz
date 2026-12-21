"use client";
import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase-browser";
import { SubmitButton, ButtonSpinner } from "@/components/MicroInteractions";

export const dynamic = "force-dynamic";

function AuthForm() {
  const sb = createClient();
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawRedirect = searchParams.get("redirect") || "/";
  // Only same-origin paths (mirrors safeNext in auth/callback).
  const redirect =
    rawRedirect.startsWith("/") &&
    !rawRedirect.startsWith("//") &&
    !rawRedirect.startsWith("/\\")
      ? rawRedirect
      : "/";
  const defaultMode = searchParams.get("mode") || "signin";
  const [mode, setMode] = useState(defaultMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [err, setErr] = useState("");
  const [success, setSuccess] = useState("");
  const [btnSuccess, setBtnSuccess] = useState(false);

  useEffect(() => {
    sb.auth.getUser().then(({ data }) => {
      if (data.user) {
        const meta = data.user.user_metadata;
        if (meta?.role === "professional") router.push("/pro-dashboard");
        else router.push(redirect === "/" ? "/dashboard" : redirect);
      }
    });
  }, []);

  async function signInWithGoogle() {
    setGoogleBusy(true);
    setErr("");
    // Free route to hide the supabase.co domain on Google sign in:
    // Google One Tap on homeizz.in plus signInWithIdToken. Needs
    // NEXT_PUBLIC_GOOGLE_CLIENT_ID in Vercel (same OAuth client as Supabase).
    const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if (googleClientId) {
      try {
        await new Promise((resolve, reject) => {
          if (window.google?.accounts?.id) return resolve();
          const script = document.createElement("script");
          script.src = "https://accounts.google.com/gsi/client";
          script.async = true;
          script.onload = resolve;
          script.onerror = reject;
          document.head.appendChild(script);
        });
        const handled = await new Promise((resolve) => {
          let settled = false;
          const done = (v) => { if (!settled) { settled = true; resolve(v); } };
          window.google.accounts.id.initialize({
            client_id: googleClientId,
            callback: async (response) => {
              const { data, error } = await sb.auth.signInWithIdToken({
                provider: "google",
                token: response.credential,
              });
              if (error) { setErr(error.message); setGoogleBusy(false); done(true); return; }
              const meta = data.user?.user_metadata;
              router.push(meta?.role === "professional" ? "/pro-dashboard" : redirect === "/" ? "/dashboard" : redirect);
              done(true);
            },
          });
          window.google.accounts.id.prompt((notification) => {
            if (notification.isNotDisplayed() || notification.isSkippedMoment()) done(false);
          });
          setTimeout(() => done(false), 8000);
        });
        if (handled) return;
      } catch (e) { /* fall through to OAuth redirect */ }
    }
    const { error } = await sb.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(redirect)}`,
      },
    });
    if (error) {
      setErr(error.message);
      setGoogleBusy(false);
    }
  }

  async function forgotPassword() {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setErr("Enter a valid email above first, then tap Forgot password."); return; }
    setBusy(true); setErr(""); setSuccess("");
    const { error } = await sb.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/reset-password`,
    });
    setBusy(false);
    if (error) setErr(error.message);
    else setSuccess("Password reset link sent. Check your email inbox (and spam folder).");
  }

  async function submit(e) {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) { setErr("Please enter a valid email address."); return; }
    if (mode === "signup") {
      const digits = phone.replace(/\D/g, "");
      const ten = digits.length > 10 ? digits.slice(-10) : digits;
      if (!/^[6-9]\d{9}$/.test(ten)) { setErr("Please enter a valid 10-digit mobile number."); return; }
      if (fullName.trim().length < 2) { setErr("Please enter your full name."); return; }
    }
    setBusy(true);
    setErr("");
    setSuccess("");
    try {
      if (mode === "signup") {
        const digits = phone.replace(/\D/g, "");
        const { error } = await sb.auth.signUp({
          email: cleanEmail,
          password,
          options: { data: { full_name: fullName.trim(), phone: digits.slice(-10), role: "homeowner" } },
        });
        if (error) throw error;
        setBtnSuccess(true);
        await new Promise(r => setTimeout(r, 650));
        router.push(`/verify?email=${encodeURIComponent(cleanEmail)}`);
      } else {
        const { data, error } = await sb.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (error) throw error;
        setBtnSuccess(true);
        await new Promise(r => setTimeout(r, 650));
        const meta = data.user?.user_metadata;
        if (meta?.role === "professional") router.push("/pro-dashboard");
        else router.push(redirect === "/" ? "/dashboard" : redirect);
      }
    } catch (e2) {
      setErr(e2.message || "Something went wrong");
      setBtnSuccess(false);
    } finally {
      setBusy(false);
    }
  }

  const inp = {
    width: "100%",
    padding: "13px 16px",
    border: "1.5px solid #E5E7EB",
    borderRadius: 12,
    fontSize: "16px",
    color: "#111",
    background: "#fff",
    outline: "none",
    fontFamily: "var(--fb)",
    boxSizing: "border-box",
  };
  const lbl = {
    display: "block",
    fontSize: ".8rem",
    fontWeight: 600,
    color: "#374151",
    marginBottom: 6,
  };

  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      {/* Left — Form */}
      <div
        className="auth-form-col"
        style={{
          flex: "1 1 480px", maxWidth: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "48px clamp(20px, 6vw, 48px)",
          background: "#fff",
          overflowY: "auto",
        }}
      >
        <a
          href="/"
          aria-label="Homeizz home"
          style={{
            fontFamily: "var(--fd)",
            fontSize: "1.6rem",
            fontWeight: 700,
            color: "#1A0E06",
            cursor: "pointer",
            marginBottom: 40,
            display: "inline-block",
            textDecoration: "none",
          }}
        >
          Home<span style={{ color: "#C4622D" }}>izz</span>
        </a>
        <h1
          style={{
            fontFamily: "var(--fd)",
            fontSize: "2rem",
            color: "#111",
            marginBottom: 6,
            fontWeight: 600,
          }}
        >
          {mode === "signup" ? "Create account" : "Welcome back"}
        </h1>
        <p style={{ color: "#6B7280", fontSize: ".9rem", marginBottom: 32 }}>
          {mode === "signup"
            ? "Join free as a homeowner"
            : "Sign in to your Homeizz account"}
        </p>

        {/* Google */}
        <button
          onClick={signInWithGoogle}
          disabled={googleBusy}
          title={googleBusy ? "Connecting to Google, please wait" : undefined}
          style={{
            width: "100%",
            padding: "13px",
            border: "1.5px solid #E5E7EB",
            borderRadius: 12,
            background: "#fff",
            color: "#111",
            fontWeight: 600,
            cursor: "pointer",
            fontSize: ".92rem",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 12,
            marginBottom: 20,
          }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            />
          </svg>
          {googleBusy ? <><ButtonSpinner />Connecting...</> : "Continue with Google"}
        </button>

        {/* Divider */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            marginBottom: 20,
          }}
        >
          <div style={{ flex: 1, height: 1, background: "#E5E7EB" }} />
          <span
            style={{ fontSize: ".78rem", color: "#9CA3AF", fontWeight: 500 }}
          >
            or
          </span>
          <div style={{ flex: 1, height: 1, background: "#E5E7EB" }} />
        </div>

        {/* Tabs */}
        <div
          style={{
            display: "flex",
            background: "#F9FAFB",
            borderRadius: 10,
            padding: 3,
            marginBottom: 24,
            border: "1px solid #E5E7EB",
          }}
        >
          {["signin", "signup"].map((m) => (
            <button
              key={m}
              onClick={() => {
                setMode(m);
                setErr("");
                setSuccess("");
              }}
              style={{
                flex: 1,
                padding: "9px",
                border: "none",
                borderRadius: 8,
                background: mode === m ? "#fff" : "transparent",
                color: mode === m ? "var(--t)" : "#6B7280",
                fontWeight: 600,
                cursor: "pointer",
                fontSize: ".85rem",
                transition: "all .2s",
              }}
            >
              {m === "signin" ? "Sign In" : "Sign Up"}
            </button>
          ))}
        </div>

        {err && (
          <div
            style={{
              background: "#FEF2F2",
              border: "1px solid #FECACA",
              color: "#DC2626",
              borderRadius: 10,
              padding: "11px 14px",
              marginBottom: 16,
              fontSize: ".84rem",
            }}
          >
            {err}
          </div>
        )}
        {success && (
          <div
            style={{
              background: "#F0FDF4",
              border: "1px solid #86EFAC",
              color: "#166534",
              borderRadius: 10,
              padding: "11px 14px",
              marginBottom: 16,
              fontSize: ".84rem",
            }}
          >
             {success}
          </div>
        )}

        <form
          onSubmit={submit}
          style={{ display: "flex", flexDirection: "column", gap: 14 }}
        >
          {mode === "signup" && (
            <>
              <div>
                <label htmlFor="auth-name" style={lbl}>Full Name</label>
                <input
                  id="auth-name"
                  autoComplete="name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your name"
                  style={inp}
                />
              </div>
              <div>
                <label htmlFor="auth-phone" style={lbl}>Phone Number</label>
                <input
                  id="auth-phone"
                  autoComplete="tel"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Enter phone number"
                  style={inp}
                />
              </div>
            </>
          )}
          <div>
            <label htmlFor="auth-email" style={lbl}>Email Address</label>
            <input
              id="auth-email"
              autoComplete="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              style={inp}
            />
          </div>
          <div>
            <label htmlFor="auth-password" style={lbl}>Password</label>
            <input
              id="auth-password"
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              type="password"
              minLength={8}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min 8 characters"
              style={inp}
            />
          </div>
          {mode === "signin" && (
            <div style={{ textAlign: "right", marginTop: -6 }}>
              <button type="button" onClick={forgotPassword} disabled={busy}
                style={{ background: "none", border: "none", color: "var(--t)", fontWeight: 600, cursor: "pointer", fontSize: ".85rem", padding: 0 }}>
                Forgot password?
              </button>
            </div>
          )}
          <SubmitButton
            type="submit"
            state={btnSuccess ? "success" : busy ? "busy" : "idle"}
            idleLabel={mode === "signup" ? "Create Free Account" : "Sign In"}
            busyLabel="Please wait..."
            successLabel={mode === "signup" ? "Account created" : "Signed in"}
            style={{
              padding: "14px",
              background: "var(--t)",
              color: "#fff",
              border: "none",
              borderRadius: 12,
              fontWeight: 700,
              cursor: busy ? "not-allowed" : "pointer",
              fontSize: ".95rem",
              marginTop: 4,
              width: "100%",
            }}
          />
        </form>

        <div
          style={{
            textAlign: "center",
            marginTop: 24,
            paddingTop: 20,
            borderTop: "1px solid #F3F4F6",
          }}
        >
          <p style={{ fontSize: ".8rem", color: "#9CA3AF", marginBottom: 10 }}>
            Are you a designer or architect?
          </p>
          <button
            onClick={() => router.push("/pro-signup")}
            style={{
              padding: "10px 20px",
              background: "transparent",
              color: "var(--t)",
              border: "1.5px solid var(--t)",
              borderRadius: 10,
              fontWeight: 600,
              cursor: "pointer",
              fontSize: ".82rem",
            }}
          >
            Join as Professional
          </button>
        </div>
      </div>

      {/* Right — Image (hidden on mobile, see globals.css) */}
      <div className="auth-side" style={{ flex: 1, position: "relative", overflow: "hidden" }}>
        <img
          src="https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=1200&q=75&auto=format&fit=crop"
          alt="Warm modern living room interior"
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(to bottom,rgba(0,0,0,.2),rgba(0,0,0,.5))",
          }}
        />
        <div style={{ position: "absolute", bottom: 40, left: 40, right: 40 }}>
          <div
            style={{
              fontFamily: "var(--fd)",
              fontSize: "1.8rem",
              color: "#fff",
              marginBottom: 8,
              lineHeight: 1.2,
            }}
          >
Find architects and interior designers for your home.
          </div>
          <div style={{ color: "rgba(255,255,255,.7)", fontSize: ".85rem" }}>
            Free for homeowners · No commission
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense
      fallback={
        <div
          style={{
            minHeight: "100vh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "var(--c)",
          }}
        >
          Loading...
        </div>
      }
    >
      <AuthForm />
    </Suspense>
  );
}

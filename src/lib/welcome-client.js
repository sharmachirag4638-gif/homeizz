// Fire-and-forget trigger for the once-per-account welcome email.
// The server decides whether a send is due (flag + account age), so this is
// safe to call after signup verification and on dashboard mounts. Failures
// are swallowed: email must never break signup or login.
export function triggerWelcomeEmail() {
  try {
    fetch('/api/welcome-email', { method: 'POST', keepalive: true }).catch(() => {});
  } catch {}
}

// Structured JSON logging for Vercel log drains / search. No secrets, no PII.
export function logEvent(level, event, fields = {}) {
  const entry = { ts: new Date().toISOString(), level, event, ...fields };
  const line = JSON.stringify(entry);
  if (level === 'error') console.error(line);
  else if (level === 'warn') console.warn(line);
  else console.log(line);
}
export function logError(event, error, fields = {}) {
  logEvent('error', event, { ...fields, error: error?.message || String(error) });
}

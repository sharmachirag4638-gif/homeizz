'use client';
import { useEffect, useRef, useState } from 'react';

// Reusable button micro-interactions (2026-12-18):
//  - SubmitButton: idle -> spinner (busy) -> checkmark pop (success)
//  - CopyButton:   "Copy …" -> "Copied" with check, reverts after 2s
//  - ToggleSwitch: bouncy switch (role="switch")
// All animation lives in globals.css and is disabled under
// prefers-reduced-motion.

export function ButtonSpinner() {
  return <span className="mi-spinner" aria-hidden="true" />;
}

export function ButtonCheck() {
  return (
    <svg className="mi-check" width="18" height="18" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

// state: 'idle' | 'busy' | 'success'
export function SubmitButton({
  state = 'idle',
  idleLabel,
  busyLabel = 'Please wait…',
  successLabel = 'Done',
  disabled = false,
  disabledReason = '',
  className = '',
  style,
  ...props
}) {
  const busy = state === 'busy';
  const success = state === 'success';
  const isDisabled = disabled || busy || success;
  return (
    <button
      {...props}
      disabled={isDisabled}
      aria-live="polite"
      aria-busy={busy || undefined}
      title={disabled && disabledReason ? disabledReason : props.title}
      className={`mi-btn ${success ? 'mi-btn-success' : ''} ${className}`}
      style={style}
    >
      {busy ? <><ButtonSpinner />{busyLabel}</>
        : success ? <><ButtonCheck />{successLabel}</>
        : idleLabel}
    </button>
  );
}

export function CopyButton({ text, label = 'Copy link', copiedLabel = 'Copied', className = '', style }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    const value = typeof text === 'function' ? text() : text;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
      } else {
        const ta = document.createElement('textarea');
        ta.value = value;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked: leave label unchanged rather than fake success.
    }
  }

  return (
    <button type="button" onClick={copy} aria-live="polite"
      className={`mi-btn mi-copy-btn ${copied ? 'mi-btn-success' : ''} ${className}`} style={style}>
      {copied ? <><ButtonCheck />{copiedLabel}</> : label}
    </button>
  );
}

export function ToggleSwitch({ checked, onChange, label, id }) {
  return (
    <button
      type="button"
      id={id}
      role="switch"
      aria-checked={!!checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`mi-switch ${checked ? 'on' : ''}`}
    >
      <span className="mi-switch-knob" aria-hidden="true" />
    </button>
  );
}

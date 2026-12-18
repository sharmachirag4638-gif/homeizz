'use client';
import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase-browser';
import { triggerWelcomeEmail } from '@/lib/welcome-client';
import { SubmitButton } from '@/components/MicroInteractions';

export const dynamic = 'force-dynamic';

function VerifyForm() {
  const sb = createClient();
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get('email') || '';
  const role = searchParams.get('role') || 'homeowner';
  const [otp, setOtp] = useState(['','','','','','']);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [resent, setResent] = useState(false);
  const [resendBusy, setResendBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [shake, setShake] = useState(false);
  const [verified, setVerified] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  function handleOtp(val, idx) {
    const digits = val.replace(/\D/g, '');
    if (digits.length > 1) { fillOtp(digits, idx); return; }
    const next = [...otp];
    next[idx] = digits.slice(-1);
    setOtp(next);
    if (digits && idx < 5) document.getElementById(`otp-${idx+1}`)?.focus();
  }

  function fillOtp(text, startIdx = 0) {
    const digits = text.replace(/\D/g, '').slice(0, 6 - startIdx);
    if (!digits) return;
    const next = [...otp];
    digits.split('').forEach((d, i) => { next[startIdx + i] = d; });
    setOtp(next);
    const focusIdx = Math.min(startIdx + digits.length, 5);
    document.getElementById(`otp-${focusIdx}`)?.focus();
  }

  function handlePaste(e, idx) {
    e.preventDefault();
    fillOtp(e.clipboardData.getData('text'), idx);
  }

  function handleKey(e, idx) {
    if (e.key === 'Backspace' && !otp[idx] && idx > 0) {
      document.getElementById(`otp-${idx-1}`)?.focus();
    }
  }

  function shakeOtp() {
    setShake(false);
    // Restart the animation even on repeated errors.
    requestAnimationFrame(() => setShake(true));
    setTimeout(() => setShake(false), 550);
  }

  async function verify() {
    const token = otp.join('');
    if (token.length < 6) { shakeOtp(); return setErr('Please enter the 6-digit code'); }
    setBusy(true); setErr('');
    try {
      let { error } = await sb.auth.verifyOtp({ email, token, type: 'signup' });
      if (error) {
        const retry = await sb.auth.verifyOtp({ email, token, type: 'email' });
        error = retry.error;
      }
      if (error) throw error;
      setVerified(true);
      triggerWelcomeEmail();
      await new Promise(r => setTimeout(r, 700));
      // Redirect based on role
      if (role === 'professional') {
        router.push('/pro-dashboard');
      } else {
        router.push('/dashboard');
      }
    } catch(e) {
      shakeOtp();
      setErr(e.message || 'Invalid code. Please try again.');
    } finally { setBusy(false); }
  }

  async function resend() {
    if (resendBusy || cooldown > 0) return;
    if (!email) { setErr('Email is missing from this page. Please sign up again.'); return; }
    setResendBusy(true); setErr('');
    try {
      const { error } = await sb.auth.resend({ type: 'signup', email });
      if (error) throw error;
      setResent(true);
      setCooldown(60);
    } catch (e) {
      // Surface send failures instead of failing silently — a rate-limit or
      // SMTP error here is exactly why a code may not have arrived.
      const msg = e.message || 'Could not resend the code.';
      setErr(/rate|limit|too many/i.test(msg)
        ? 'Too many codes requested. Please wait a few minutes, check spam/promotions, then resend.'
        : `Could not send the code: ${msg}`);
    } finally { setResendBusy(false); }
  }

  return (
    <div style={{minHeight:'100vh',background:'var(--c)',display:'flex',alignItems:'center',justifyContent:'center',padding:20}}>
      <div style={{width:'100%',maxWidth:440,textAlign:'center'}}>
        <a href="/" aria-label="Homeizz home" style={{fontFamily:'var(--fd)',fontSize:'1.6rem',fontWeight:700,color:'#1A0E06',cursor:'pointer',marginBottom:40,display:'inline-block',textDecoration:'none'}}>
          Home<span style={{color:'#C4622D'}}>izz</span>
        </a>
        <div style={{background:'#fff',borderRadius:24,padding:'40px 24px',border:'1.5px solid var(--borderl)',boxShadow:'var(--shm)'}}>
          <div aria-hidden="true" style={{width:72,height:72,background:'var(--t)',borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',margin:'0 auto 20px',boxShadow:'0 8px 24px rgba(196,98,45,.35)'}}>
            <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2.5" y="5" width="19" height="14" rx="2.5"/>
              <path d="m3.5 7 8.5 6 8.5-6"/>
            </svg>
          </div>
          <h2 style={{fontFamily:'var(--fd)',color:'var(--b)',marginBottom:8}}>Check your email</h2>
          <p style={{color:'var(--tlt)',fontSize:'.88rem',marginBottom:8}}>We sent a 6-digit code to</p>
          <p style={{color:'var(--t)',fontWeight:700,fontSize:'.95rem',marginBottom:8}}>{email||'your email'}</p>
          <p style={{color:'var(--tlt)',fontSize:'.8rem',marginBottom:32}}>Code usually arrives within a minute. If you do not see it, check spam / promotions.</p>

          <div className={shake ? 'mi-shake' : ''} style={{display:'flex',gap:8,justifyContent:'center',marginBottom:24}}>
            {otp.map((digit,i)=>(
              <input key={i} id={`otp-${i}`} type="text" inputMode="numeric" autoComplete={i===0?'one-time-code':'off'}
                aria-label={`Digit ${i+1} of 6`} value={digit}
                onChange={e=>handleOtp(e.target.value,i)} onKeyDown={e=>handleKey(e,i)} onPaste={e=>handlePaste(e,i)}
                style={{width:'min(48px,13vw)',height:56,textAlign:'center',fontSize:'1.4rem',fontWeight:700,border:`2px solid ${digit?'var(--t)':'var(--borderl)'}`,borderRadius:12,outline:'none',color:'var(--b)',background:digit?'var(--tpp)':'#fff',transition:'all .2s',fontFamily:'var(--fb)',boxSizing:'border-box'}}/>
            ))}
          </div>

          {err&&<div style={{background:'#FEF2F2',border:'1px solid #FECACA',color:'#DC2626',borderRadius:10,padding:'10px 14px',marginBottom:16,fontSize:'.84rem'}}>{err}</div>}

          <SubmitButton
            onClick={verify}
            state={verified ? 'success' : busy ? 'busy' : 'idle'}
            idleLabel="Verify Email"
            busyLabel="Verifying..."
            successLabel="Verified"
            disabled={otp.join('').length < 6}
            disabledReason="Enter all 6 digits of the code first"
            style={{width:'100%',padding:'14px',background:'var(--t)',color:'#fff',border:'none',borderRadius:12,fontWeight:700,cursor:'pointer',fontSize:'.95rem',marginBottom:16,opacity:otp.join('').length < 6 ? .55 : 1}}
          />
          {otp.join('').length < 6 && <p className="mi-hint" style={{marginTop:-6,marginBottom:14}}>Enter all 6 digits to verify.</p>}

          <p style={{fontSize:'.8rem',color:'var(--tlt)'}}>
            Didn&apos;t receive the code?{' '}
            {cooldown > 0
              ?<span style={{color:'var(--sage)',fontWeight:600}}>Code sent — resend available in {cooldown}s</span>
              :<button type="button" onClick={resend} disabled={resendBusy} style={{background:'none',border:'none',color:'var(--t)',fontWeight:600,cursor:resendBusy?'wait':'pointer',fontSize:'.8rem',padding:0}}>{resendBusy?'Sending...':resent?'Resend again':'Resend'}</button>
            }
          </p>
        </div>
      </div>
    </div>
  );
}

export default function VerifyPage() {
  return (
    <Suspense fallback={<div style={{minHeight:'100vh',display:'flex',alignItems:'center',justifyContent:'center'}}>Loading...</div>}>
      <VerifyForm/>
    </Suspense>
  );
}
'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase-browser';
import { PLANS } from '@/lib/plans';
import { trialState, hasLiveSubscription, accessState, effectivePlanId, GRACE_DAYS } from '@/lib/trial';
import { triggerWelcomeEmail } from '@/lib/welcome-client';
import { CopyButton } from '@/components/MicroInteractions';

export const dynamic = 'force-dynamic';

const NAV = [
  {id:'overview',icon:'—',label:'Overview'},
  {id:'listings',icon:'—',label:'My Listings'},
  {id:'enquiries',icon:'—',label:'Enquiries'},
  {id:'profile',icon:'—',label:'My Profile'},
  {id:'subscription',icon:'—',label:'Subscription'},
];

const planDetails = Object.fromEntries(PLANS.map(plan => [
  plan.id,
  {
    name: plan.name,
    listings: plan.listings,
    color: plan.color,
    price: `₹${plan.monthly.toLocaleString('en-IN')}/mo`,
  },
]));

const SUBSCRIPTION_PROFILE_FIELDS = 'id, full_name, phone, user_type, plan, billing_interval, subscription_status, razorpay_subscription_id, razorpay_plan_id, subscription_current_start, subscription_current_end, subscription_cancel_at_cycle_end, subscription_cancelled_at, subscription_pending_plan, subscription_pending_interval, trial_started_at, trial_ends_at, created_at';
const SUBSCRIPTION_PROFILE_FIELDS_FALLBACK = 'id, full_name, phone, user_type, plan, billing_interval, subscription_status, razorpay_subscription_id, razorpay_plan_id, subscription_current_start, subscription_current_end, subscription_cancel_at_cycle_end, subscription_cancelled_at, subscription_pending_plan, subscription_pending_interval, created_at';

async function fetchProfile(sb, userId) {
  const res = await sb.from('profiles').select(SUBSCRIPTION_PROFILE_FIELDS).eq('id', userId).single();
  if (!res.error) return res;
  // trial columns may not exist until migration 06 runs
  return sb.from('profiles').select(SUBSCRIPTION_PROFILE_FIELDS_FALLBACK).eq('id', userId).single();
}
const LIVE_SUBSCRIPTION_STATUSES = ['authenticated', 'active'];

function normalizeBillingInterval(interval) {
  return interval === 'annual' ? 'annual' : 'monthly';
}

function normalizeSubscriptionStatus(status) {
  return String(status || 'inactive').trim().toLowerCase();
}

function hasLiveBilling(subscriptionId, status) {
  return !!String(subscriptionId || '').trim() && LIVE_SUBSCRIPTION_STATUSES.includes(normalizeSubscriptionStatus(status));
}

function formatBillingDate(value) {
  if (!value) return 'Not set';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not set';
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function ProDashboard(){
  const sb = createClient();
  const router = useRouter();
  const [tab,setTab] = useState('overview');
  const [user,setUser] = useState(null);
  const [profile,setProfile] = useState(null);
  const [listings,setListings] = useState([]);
  const [coverBusy,setCoverBusy] = useState('');
  const [coverMsg,setCoverMsg] = useState('');
  const [enquiries,setEnquiries] = useState([]);
  const [loading,setLoading] = useState(true);
  const [billingInterval,setBillingInterval] = useState('monthly');
  const [billingBusy,setBillingBusy] = useState('');
  const [billingMessage,setBillingMessage] = useState('');
  const [billingError,setBillingError] = useState('');
  const [loadError,setLoadError] = useState('');
  const [actionError,setActionError] = useState('');

  useEffect(()=>{
    (async()=>{
      try{
        const {data,error:authError} = await sb.auth.getUser();
        if(authError) throw authError;
        if(!data.user){router.push('/auth');return;}
        if(data.user.user_metadata?.role!=='professional'){router.push('/pro-signup?upgrade=1');return;}
        setUser(data.user);
        triggerWelcomeEmail();
        // Fetch listings, enquiries, and billing profile in parallel.
        const [listingsRes, enquiriesRes, profileRes] = await Promise.all([
          sb.from('listings').select('*').eq('owner_id',data.user.id).order('created_at',{ascending:false}),
          sb.from('enquiries').select('*').eq('professional_id',data.user.id).order('created_at',{ascending:false}),
          fetchProfile(sb, data.user.id),
        ]);
        if(listingsRes.error) throw listingsRes.error;
        if(enquiriesRes.error) throw enquiriesRes.error;
        if(profileRes.error) throw profileRes.error;
        setListings(listingsRes.data||[]);
        setEnquiries(enquiriesRes.data||[]);
        let nextProfile = profileRes.data||null;
        const currentSubscriptionId = nextProfile?.razorpay_subscription_id;
        const currentStatus = nextProfile?.subscription_status;
        if(currentSubscriptionId && !hasLiveBilling(currentSubscriptionId, currentStatus)){
          const syncRes = await fetch('/api/razorpay/sync-subscription', {method:'POST'});
          const syncPayload = await syncRes.json().catch(()=>({}));
          if(syncRes.ok && syncPayload.profile) nextProfile = syncPayload.profile;
        }
        setProfile(nextProfile);
        setBillingInterval(normalizeBillingInterval(nextProfile?.billing_interval));
      }catch(e){
        setLoadError(e.message||'Could not load your dashboard. Please refresh.');
      }finally{
        setLoading(false);
      }
    })();
  },[]);

  async function signOut(){await sb.auth.signOut();router.push('/');}

  async function deleteListing(id){
    if(!confirm('Delete this listing?')) return;
    setActionError('');
    const previous = listings;
    setListings(prev=>prev.filter(l=>l.id!==id));
    try{
      const {error} = await sb.from('listings').delete().eq('id',id);
      if(error) throw error;
    }catch(e){
      setListings(previous);
      setActionError(e.message||'Could not delete that listing. It has been restored.');
    }
  }


  async function setCoverPhoto(listing, photo){
    if(!photo || photo===listing.cover_image || coverBusy) return;
    setActionError(''); setCoverMsg(''); setCoverBusy(listing.id);
    const all=[listing.cover_image,...(Array.isArray(listing.photos)?listing.photos:[])].filter(Boolean);
    const nextPhotos=all.filter(u=>u!==photo);
    const previous=listings;
    setListings(prev=>prev.map(l=>l.id===listing.id?{...l,cover_image:photo,photos:nextPhotos}:l));
    try{
      const {error}=await sb.from('listings').update({cover_image:photo,photos:nextPhotos}).eq('id',listing.id);
      if(error) throw error;
      setCoverMsg('Cover photo updated. It is now the top photo on your listing card.');
    }catch(e){
      setListings(previous);
      setActionError(e.message||'Could not update the cover photo. Please try again.');
    }finally{ setCoverBusy(''); }
  }

  async function markReplied(enqId){
    // Only update if currently 'new' — don't reset already-progressed enquiries
    const enq = enquiries.find(e => e.id === enqId);
    if (!enq || enq.status !== 'new') return;
    setActionError('');
    setEnquiries(prev => prev.map(e => e.id === enqId ? {...e, status: 'replied'} : e));
    try{
      const {error} = await sb.from('enquiries').update({status:'replied'}).eq('id', enqId);
      if(error) throw error;
    }catch(e){
      setEnquiries(prev => prev.map(x => x.id === enqId ? {...x, status: enq.status} : x));
      setActionError(e.message||'Could not mark that enquiry as replied.');
    }
  }

  function loadRazorpayCheckout(){
    return new Promise(resolve=>{
      if(window.Razorpay) return resolve(true);
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = ()=>resolve(true);
      script.onerror = ()=>resolve(false);
      document.body.appendChild(script);
    });
  }

  async function refreshBillingState(){
    const {data:userData} = await sb.auth.getUser();
    if(userData?.user) setUser(userData.user);
    const userId = userData?.user?.id || user?.id;
    if(!userId) return;
    const {data:profileData} = await fetchProfile(sb, userId);
    if(profileData){
      setProfile(profileData);
      setBillingInterval(normalizeBillingInterval(profileData.billing_interval));
    }
  }

  async function startOrChangeSubscription(targetPlanId, opts={}){
    const targetPlan = PLANS.find(p=>p.id===targetPlanId);
    if(!targetPlan) return;

    setBillingBusy(targetPlanId);
    setBillingError('');
    setBillingMessage('');

    try{
      const metadata = user?.user_metadata||{};
      const subscriptionId = profile?.razorpay_subscription_id;
      const status = profile?.subscription_status;
      const canChangeExisting = hasLiveBilling(subscriptionId, status);
      const endpoint = canChangeExisting ? '/api/razorpay/change-subscription' : '/api/razorpay/create-subscription';

      const res = await fetch(endpoint, {
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({planId:targetPlanId,billingInterval,autopay:!!opts.autopay}),
      });
      const payload = await res.json().catch(()=>({}));
      if(!res.ok) throw new Error(payload.error||'Subscription request failed');

      if(canChangeExisting && !payload.requiresCheckout){
        await refreshBillingState();
        setBillingMessage(payload.scheduleChangeAt === 'cycle_end'
          ? `${targetPlan.name} is scheduled for the end of this billing period.`
          : `Your plan is now ${targetPlan.name}.`
        );
        return;
      }

      const ready = await loadRazorpayCheckout();
      if(!ready) throw new Error('Could not load Razorpay Checkout');

      const options = {
        key: payload.keyId,
        subscription_id: payload.subscriptionId,
        name: 'Homeizz',
        description: opts.autopay && targetPlanId==='starter' ? `Autopay setup, ${targetPlan.name} plan, first charge after free trial` : `${targetPlan.name} plan, paid today`,
        prefill: {
          name: displayName,
          email: user?.email || '',
          contact: profile?.phone || metadata.phone || '',
        },
        notes: {
          homeizz_plan: targetPlanId,
          homeizz_billing_interval: billingInterval,
        },
        theme: { color: targetPlan.color },
        modal: {
          ondismiss: ()=>setBillingBusy(''),
        },
        handler: async (response)=>{
          try{
            const verifyRes = await fetch('/api/razorpay/verify-subscription', {
              method:'POST',
              headers:{'Content-Type':'application/json'},
              body:JSON.stringify(response),
            });
            const verifyPayload = await verifyRes.json().catch(()=>({}));
            if(!verifyRes.ok || !verifyPayload.ok) throw new Error(verifyPayload.error||'Subscription verification failed');
            await refreshBillingState();
            setTab('overview');
            setBillingMessage(opts.autopay && targetPlanId==='starter' ? 'Autopay set up. No charge during your Starter trial. First charge after 90 days, cancel anytime.' : `${targetPlan.name} is active. Your higher listing limit applies now.`);
            window.location.assign('/pro-dashboard');
          }catch(e){
            setBillingError(e.message||'Subscription verification failed');
          }finally{
            setBillingBusy('');
          }
        },
      };

      new window.Razorpay(options).open();
    }catch(e){
      setBillingError(e.message||'Something went wrong');
      setBillingBusy('');
    }
  }

  async function cancelSubscription(immediate=false){
    if(!confirm(immediate
      ? 'Cancel autopay now? No charge will be made and your free trial continues until it ends.'
      : 'Cancel this subscription at the end of the current billing period?')) return;
    setBillingBusy('cancel');
    setBillingError('');
    setBillingMessage('');
    try{
      const res = await fetch('/api/razorpay/cancel-subscription', {
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({cancelAtCycleEnd:!immediate}),
      });
      const payload = await res.json().catch(()=>({}));
      if(!res.ok) throw new Error(payload.error||'Could not cancel subscription');
      await refreshBillingState();
      setBillingMessage(immediate ? 'Autopay cancelled. No charge will be made; your trial continues until it ends.' : 'Cancellation scheduled. Your listings stay active until the period ends.');
    }catch(e){
      setBillingError(e.message||'Could not cancel subscription');
    }finally{
      setBillingBusy('');
    }
  }

  function waPhone(phone){
    const digits = String(phone || '').replace(/\D/g, '');
    if (digits.length === 10) return '91' + digits;
    return digits;
  }

  function waLink(enq){
    const firstName = enq.homeowner_name?.split(' ')[0] || 'there';
    const proj = enq.project_type ? `your ${enq.project_type.toLowerCase()} project` : 'your project';
    const msg = `Hi ${firstName}! Thanks for your enquiry on Homeizz about ${proj}. I'd love to discuss this with you. — ${displayName}`;
    return `https://wa.me/${waPhone(enq.homeowner_phone)}?text=${encodeURIComponent(msg)}`;
  }

  function emailLink(enq){
    const firstName = enq.homeowner_name?.split(' ')[0] || 'there';
    const proj = enq.project_type ? `your ${enq.project_type.toLowerCase()}` : 'your project';
    const subject = 'Re: Your enquiry on Homeizz';
    const body = `Hi ${firstName},\n\nThanks for reaching out via Homeizz about ${proj}. I'd love to discuss this further — when's a good time for a call?\n\nBest regards,\n${displayName}\nvia Homeizz`;
    return `mailto:${enq.homeowner_email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  if(loading) return(
    <div style={{minHeight:'100vh',display:'flex',alignItems:'center',justifyContent:'center',background:'#F5F0EB'}}>
      <div style={{textAlign:'center'}}>
        <div style={{fontFamily:'var(--fd)',fontSize:'1.5rem',color:'var(--t)',marginBottom:8}}>Homeizz</div>
        <div style={{color:'var(--tlt)',fontSize:'.9rem'}}>Loading dashboard...</div>
      </div>
    </div>
  );

  if(loadError && !user) return(
    <div style={{minHeight:'100vh',display:'flex',alignItems:'center',justifyContent:'center',background:'#F5F0EB',padding:20}}>
      <div style={{background:'#fff',borderRadius:16,padding:'32px',maxWidth:440,textAlign:'center',border:'1.5px solid var(--borderl)'}}>
        <h1 style={{fontFamily:'var(--fd)',color:'var(--b)',marginBottom:8}}>Something went wrong</h1>
        <p style={{color:'var(--tm)',fontSize:'.9rem',marginBottom:20}}>{loadError}</p>
        <button onClick={()=>window.location.reload()} style={{padding:'12px 28px',background:'var(--t)',color:'#fff',border:'none',borderRadius:50,fontWeight:700,cursor:'pointer'}}>Retry</button>
      </div>
    </div>
  );

  const meta = user?.user_metadata||{};
  const profileMeta = Object.fromEntries(Object.entries(profile||{}).filter(([,value])=>value!==null&&value!==undefined));
  const account = {...meta,...profileMeta};
  // Billing state comes only from the server-written profile row.
  // Trial / deferred autopay = Starter limits until a charge happens.
  account.plan = effectivePlanId(profile);
  account.billing_interval = profile?.billing_interval || 'monthly';
  account.subscription_status = profile?.subscription_status || 'inactive';
  account.razorpay_subscription_id = profile?.razorpay_subscription_id || '';
  const displayName = account.full_name||'Professional';
  const initials = displayName.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase();
  const plan = account.plan||'starter';
  const currentPlan = planDetails[plan]||planDetails.starter;
  const activeBillingInterval = normalizeBillingInterval(account.billing_interval||account.billing);
  const currentSubscriptionId = String(account.razorpay_subscription_id || '').trim();
  const subscriptionStatus = normalizeSubscriptionStatus(account.subscription_status);
  const cancelAtCycleEnd = !!account.subscription_cancel_at_cycle_end;
  const pendingPlan = account.subscription_pending_plan;
  const pendingInterval = normalizeBillingInterval(account.subscription_pending_interval);
  const hasPaidAccess = hasLiveSubscription(profile);
  const trial = trialState(profile, user);
  const access = accessState(profile, user);
  // Grace buffer counts as access: listings stay visible for GRACE_DAYS
  // after a trial/plan ends, with warnings, before they are hidden.
  const hasAccess = access.phase !== 'expired';
  const hasBillingSubscription = hasPaidAccess;
  const pendingPlanDetails = pendingPlan ? planDetails[pendingPlan] : null;
  const newEnquiries = enquiries.filter(e=>e.status==='new').length;

  if(!hasAccess) return(
    <div style={{minHeight:'100vh',background:'#F5F0EB',padding:'40px 20px'}}>
      <div style={{maxWidth:980,margin:'0 auto'}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:16,marginBottom:28}}>
          <a href="/" aria-label="Homeizz home" style={{fontFamily:'var(--fd)',fontSize:'1.6rem',fontWeight:700,color:'#1A0E06',cursor:'pointer',textDecoration:'none',display:'inline-block'}}>
            Home<span style={{color:'#C4622D'}}>izz</span>
          </a>
          <button onClick={signOut} style={{padding:'10px 16px',border:'1.5px solid var(--borderl)',borderRadius:10,background:'#fff',color:'var(--tm)',fontWeight:700,cursor:'pointer',fontSize:'.85rem'}}>
            Sign Out
          </button>
        </div>

        <div style={{background:'#fff',borderRadius:18,padding:'30px',border:'1.5px solid var(--borderl)',boxShadow:'var(--sh)',marginBottom:22}}>
          <div style={{fontSize:'.72rem',fontWeight:800,letterSpacing:'1.2px',textTransform:'uppercase',color:'var(--t)',marginBottom:10}}>{trial.endsAt ? 'Free trial ended' : 'Billing required'}</div>
          <h1 style={{fontFamily:'var(--fd)',color:'var(--b)',fontSize:'2rem',marginBottom:8}}>Complete billing to open your professional dashboard</h1>
          <p style={{color:'var(--tm)',fontSize:'.95rem',lineHeight:1.7,maxWidth:720}}>
            Your professional profile and listings are saved, but hidden from homeowners because your trial/plan and its {GRACE_DAYS}-day grace buffer have ended. Renew any plan to make them visible again instantly. No commission on projects, ever.
          </p>
          {billingError&&<div style={{background:'#FEF2F2',border:'1px solid #FECACA',color:'#DC2626',borderRadius:10,padding:'12px 16px',marginTop:18,fontSize:'.85rem',fontWeight:600}}>{billingError}</div>}
          {billingMessage&&<div style={{background:'#ECFDF5',border:'1px solid #A7F3D0',color:'#065F46',borderRadius:10,padding:'12px 16px',marginTop:18,fontSize:'.85rem',fontWeight:600}}>{billingMessage}</div>}
        </div>

        <div style={{display:'flex',justifyContent:'center',marginBottom:22}}>
          <div style={{display:'inline-flex',background:'#fff',border:'1.5px solid var(--borderl)',borderRadius:50,padding:4,gap:4}}>
            <button onClick={()=>setBillingInterval('monthly')} style={{border:'none',borderRadius:50,padding:'8px 18px',fontWeight:700,cursor:'pointer',background:billingInterval==='monthly'?'var(--t)':'transparent',color:billingInterval==='monthly'?'#fff':'var(--tlt)'}}>Monthly</button>
            <button onClick={()=>setBillingInterval('annual')} style={{border:'none',borderRadius:50,padding:'8px 18px',fontWeight:700,cursor:'pointer',background:billingInterval==='annual'?'var(--t)':'transparent',color:billingInterval==='annual'?'#fff':'var(--tlt)'}}>Annual</button>
          </div>
        </div>

        <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:16}}>
          {PLANS.map(p=>{
            const price = billingInterval==='annual' ? p.annualMonthly : p.monthly;
            const isCurrentPlan = plan===p.id;
            return(
              <div key={p.id} style={{background:'#fff',borderRadius:16,padding:'24px',border:`2px solid ${isCurrentPlan?p.color:'var(--borderl)'}`,position:'relative',boxShadow:'var(--sh)'}}>
                
                <h3 style={{fontFamily:'var(--fd)',color:'var(--b)',marginBottom:4}}>{p.name}</h3>
                <div style={{fontFamily:'var(--fd)',fontSize:'2rem',fontWeight:700,color:p.color}}>₹{Math.round(price).toLocaleString('en-IN')}<span style={{fontSize:'.9rem',fontWeight:400,color:'var(--tlt)'}}>/mo</span></div>
                <div style={{fontSize:'.75rem',color:'var(--sage)',marginBottom:16,fontWeight:600}}>
                  {billingInterval==='annual' ? `₹${p.annual.toLocaleString('en-IN')}/yr - billed yearly` : `₹${p.monthly.toLocaleString('en-IN')}/mo - billed monthly`}
                </div>
                <div style={{display:'flex',flexDirection:'column',gap:7,marginBottom:20,paddingTop:14,borderTop:'1px solid var(--borderl)'}}>
                  {p.features.map((f,i)=>(
                    <div key={i} style={{fontSize:'.78rem',color:'var(--tm)',display:'flex',alignItems:'flex-start',gap:6,lineHeight:1.4}}>
                      <span aria-hidden="true" style={{color:p.color,fontWeight:700,flexShrink:0}}>—</span>
                      <span>{f}</span>
                    </div>
                  ))}
                </div>
                <button onClick={()=>startOrChangeSubscription(p.id)} disabled={!!billingBusy} style={{width:'100%',padding:'11px',border:`2px solid ${p.color}`,borderRadius:10,background:isCurrentPlan?p.color:'transparent',color:isCurrentPlan?'#fff':p.color,fontWeight:700,cursor:billingBusy?'not-allowed':'pointer',fontSize:'.85rem',opacity:billingBusy ? .85 : 1}}>
                  {billingBusy===p.id?'Opening billing...':`Subscribe to ${p.name}`}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );

  return(
    <div style={{display:'flex',minHeight:'100vh',background:'#F5F0EB'}}>
      {(loadError||actionError)&&(
        <div role="alert" style={{position:'fixed',top:16,left:'50%',transform:'translateX(-50%)',zIndex:2000,background:'#FEF2F2',border:'1px solid #FECACA',color:'#DC2626',borderRadius:12,padding:'12px 18px',fontSize:'.88rem',fontWeight:600,boxShadow:'var(--shm)',maxWidth:'calc(100vw - 32px)'}}>
          {actionError||loadError}
          <button onClick={()=>{setActionError('');setLoadError('');}} aria-label="Dismiss" style={{marginLeft:10,background:'none',border:'none',color:'#DC2626',fontWeight:800,cursor:'pointer'}}>×</button>
        </div>
      )}

      {/* Sidebar */}
      <aside style={{width:260,minHeight:'100vh',background:'var(--b)',position:'fixed',left:0,top:0,bottom:0,zIndex:500,display:'flex',flexDirection:'column'}}>
        <div style={{padding:'22px 24px 18px',borderBottom:'1px solid rgba(255,255,255,.07)'}}>
          <a href="/" aria-label="Homeizz home" style={{fontFamily:'var(--fd)',fontSize:'1.5rem',fontWeight:700,color:'#FAF6F0',cursor:'pointer',textDecoration:'none',display:'inline-block'}}>
            Home<span style={{color:'#E8845A'}}>izz</span>
          </a>
          <div style={{fontSize:'.65rem',color:'rgba(255,255,255,.25)',marginTop:2,letterSpacing:'.5px'}}>PROFESSIONAL DASHBOARD</div>
        </div>

        <div style={{padding:'16px 20px',borderBottom:'1px solid rgba(255,255,255,.07)',display:'flex',alignItems:'center',gap:12}}>
          <div style={{width:42,height:42,borderRadius:'50%',background:'linear-gradient(135deg,var(--t),var(--bm))',display:'flex',alignItems:'center',justifyContent:'center',fontWeight:700,color:'#fff',fontSize:'.9rem',flexShrink:0}}>{initials}</div>
          <div style={{overflow:'hidden',flex:1}}>
            <div style={{color:'#fff',fontWeight:600,fontSize:'.85rem',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{displayName}</div>
            <div style={{fontSize:'.68rem',color:'rgba(255,255,255,.35)',marginTop:1}}>{meta.pro_type||'Professional'}</div>
          </div>
        </div>

        <nav style={{padding:'8px 0',flex:1,overflowY:'auto'}}>
          <div style={{fontSize:'.58rem',fontWeight:800,letterSpacing:'1.5px',textTransform:'uppercase',color:'rgba(255,255,255,.18)',padding:'14px 24px 6px'}}>MENU</div>
          {NAV.map(n=>(
            <div key={n.id} onClick={()=>setTab(n.id)} style={{display:'flex',alignItems:'center',gap:12,padding:'11px 24px',cursor:'pointer',color:tab===n.id?'#fff':'rgba(255,255,255,.45)',background:tab===n.id?'rgba(196,98,45,.12)':'transparent',borderLeft:`3px solid ${tab===n.id?'var(--t)':'transparent'}`,fontSize:'.84rem',fontWeight:500,transition:'all .2s',position:'relative'}}>
              <span style={{fontSize:'1rem'}}>{n.icon}</span>
              {n.label}
              {n.id==='enquiries'&&newEnquiries>0&&(
                <span style={{position:'absolute',right:16,background:'var(--t)',color:'#fff',fontSize:'.65rem',fontWeight:700,padding:'2px 7px',borderRadius:50}}>{newEnquiries}</span>
              )}
            </div>
          ))}
        </nav>

        <div style={{padding:'16px 24px',borderTop:'1px solid rgba(255,255,255,.07)',display:'flex',flexDirection:'column',gap:10}}>
          <div onClick={()=>router.push('/')} style={{display:'flex',alignItems:'center',gap:10,color:'rgba(255,255,255,.35)',cursor:'pointer',fontSize:'.82rem'}}>
            <span></span> View Website
          </div>
          <div onClick={signOut} style={{display:'flex',alignItems:'center',gap:10,color:'rgba(255,255,255,.35)',cursor:'pointer',fontSize:'.82rem'}}>
            <span></span> Sign Out
          </div>
        </div>
      </aside>

      {/* Main */}
      <main style={{marginLeft:260,flex:1,padding:'32px 36px',minHeight:'100vh'}}>
        {/* Mobile tab bar (visible only on small screens) */}
        <div className="h-mtab-bar">
          {NAV.map(n=>(
            <div key={n.id} className={`h-mtab${tab===n.id?' on':''}`} onClick={()=>setTab(n.id)}>
              <span>{n.icon}</span>
              {n.label}
              {n.id==='enquiries'&&newEnquiries>0&&(
                <span className="h-mtab-bdg">{newEnquiries}</span>
              )}
            </div>
          ))}
          <div className="h-mtab" onClick={signOut}>
            <span></span> Sign Out
          </div>
        </div>

        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:32}}>
          <div>
            <h1 style={{fontFamily:'var(--fd)',fontSize:'1.8rem',color:'var(--b)',marginBottom:4}}>
              {tab==='overview'&&`Good day, ${displayName.split(' ')[0]}!`}
              {tab==='listings'&&'My Listings'}
              {tab==='enquiries'&&'Enquiries'}
              {tab==='profile'&&'My Profile'}
              {tab==='subscription'&&'Subscription'}
            </h1>
            <p style={{color:'var(--tlt)',fontSize:'.85rem'}}>
              {tab==='overview'&&"Here's your dashboard overview"}
              {tab==='listings'&&`${listings.length} of ${currentPlan.listings} listings used`}
              {tab==='enquiries'&&`${enquiries.length} total · ${newEnquiries} new`}
              {tab==='profile'&&'Manage your professional profile'}
              {tab==='subscription'&&'Manage your plan and billing'}
            </p>
          </div>
          {tab==='listings'&&(
            <button onClick={()=>router.push('/pro-dashboard/add-listing')} style={{padding:'11px 22px',background:'var(--t)',color:'#fff',border:'none',borderRadius:50,fontWeight:700,cursor:'pointer',fontSize:'.88rem',boxShadow:'0 4px 14px rgba(196,98,45,.3)',display:'flex',alignItems:'center',gap:8}}>
              + Add Listing
            </button>
          )}
        </div>

        {trial.active && !hasPaidAccess && (
          <div style={{background:'linear-gradient(135deg,#6B7F5E,#4A6040)',borderRadius:14,padding:'18px 20px',marginBottom:24,display:'flex',justifyContent:'space-between',alignItems:'center',gap:16,flexWrap:'wrap'}}>
            <div style={{maxWidth:560}}>
              <div style={{fontWeight:800,color:'#fff',fontSize:'1rem'}}>Set up autopay — 90 days free, cancel anytime</div>
              <div style={{color:'rgba(255,255,255,.88)',fontSize:'.86rem',marginTop:3,lineHeight:1.55}}>
                Set up UPI or card autopay now — ₹0 during your trial. Your first charge will be on {formatBillingDate(trial.endsAt)} at Starter ₹499/mo. The free trial covers Starter only, up to 3 listings. Growth and Pro are paid immediately if you upgrade for more listings. Cancel anytime before that and pay nothing. We will remind you 7, 3 and 1 days before the first charge. We never store your card details; the mandate is created securely with Razorpay.
              </div>
            </div>
            <button onClick={()=>startOrChangeSubscription('starter',{autopay:true})} disabled={!!billingBusy}
              style={{padding:'12px 22px',background:'#fff',color:'#4A6040',border:'none',borderRadius:50,fontWeight:800,cursor:billingBusy?'wait':'pointer',fontSize:'.88rem',whiteSpace:'nowrap'}}>
              {billingBusy==='starter'?'Opening...':'Set up autopay'}
            </button>
          </div>
        )}

        {trial.active && hasPaidAccess && !cancelAtCycleEnd && (
          <div style={{background:'#ECFDF5',border:'1.5px solid #A7F3D0',borderRadius:14,padding:'16px 20px',marginBottom:24,display:'flex',justifyContent:'space-between',alignItems:'center',gap:16,flexWrap:'wrap'}}>
            <div>
              <div style={{fontWeight:700,color:'#065F46',fontSize:'.95rem'}}>Autopay is on — ₹0 during your trial</div>
              <div style={{color:'#065F46',fontSize:'.85rem',marginTop:2}}>First Starter charge on {formatBillingDate(trial.endsAt)}. Growth and Pro upgrades are paid immediately and do not extend the trial. We will remind you 7, 3 and 1 days before. Cancel anytime before that and pay nothing.</div>
            </div>
            <button onClick={()=>cancelSubscription(true)} disabled={!!billingBusy}
              style={{padding:'10px 18px',background:'#fff',color:'#DC2626',border:'1.5px solid #FECACA',borderRadius:50,fontWeight:700,cursor:billingBusy?'wait':'pointer',fontSize:'.85rem',whiteSpace:'nowrap'}}>
              {billingBusy==='cancel'?'Cancelling...':'Cancel autopay'}
            </button>
          </div>
        )}

        {access.phase==='grace' && (
          <div role="alert" style={{background:'#FEF2F2',border:'1.5px solid #FECACA',borderRadius:14,padding:'16px 20px',marginBottom:24,display:'flex',justifyContent:'space-between',alignItems:'center',gap:16,flexWrap:'wrap'}}>
            <div>
              <div style={{fontWeight:700,color:'#991B1B',fontSize:'.95rem'}}>Your trial/plan has ended — grace period: {access.graceDaysLeft} {access.graceDaysLeft===1?'day':'days'} left</div>
              <div style={{color:'#7F1D1D',fontSize:'.85rem',marginTop:2}}>Your listings are still visible to homeowners until {formatBillingDate(access.graceEndsAt)}. After that they will be hidden until you renew. Your data stays saved either way.</div>
            </div>
            <button onClick={()=>setTab('subscription')} style={{padding:'10px 20px',background:'#DC2626',color:'#fff',border:'none',borderRadius:50,fontWeight:700,cursor:'pointer',fontSize:'.85rem'}}>Renew now</button>
          </div>
        )}

        {!hasPaidAccess && trial.active && trial.daysLeft<=7 && (
          <div role="alert" style={{background:'#FFFBEB',border:'1.5px solid #FDE68A',borderRadius:14,padding:'16px 20px',marginBottom:24,display:'flex',justifyContent:'space-between',alignItems:'center',gap:16,flexWrap:'wrap'}}>
            <div>
              <div style={{fontWeight:700,color:'#92400E',fontSize:'.95rem'}}>Free Starter trial ends in {trial.daysLeft} {trial.daysLeft===1?'day':'days'} ({formatBillingDate(trial.endsAt)})</div>
              <div style={{color:'#78350F',fontSize:'.85rem',marginTop:2}}>Pick a plan to stay visible without a break. Miss the date and you still get a {GRACE_DAYS}-day grace buffer with reminders before listings are hidden.</div>
            </div>
            <button onClick={()=>setTab('subscription')} style={{padding:'10px 20px',background:'#D97706',color:'#fff',border:'none',borderRadius:50,fontWeight:700,cursor:'pointer',fontSize:'.85rem'}}>Choose plan</button>
          </div>
        )}

        {!hasPaidAccess && trial.active && trial.daysLeft>7 && (
          <div style={{background:'var(--tpp)',border:'1.5px solid var(--tp)',borderRadius:14,padding:'16px 20px',marginBottom:24,display:'flex',justifyContent:'space-between',alignItems:'center',gap:16,flexWrap:'wrap'}}>
            <div>
              <div style={{fontWeight:700,color:'var(--b)',fontSize:'.95rem'}}>Free Starter trial — {trial.daysLeft} {trial.daysLeft===1?'day':'days'} left</div>
              <div style={{color:'var(--tm)',fontSize:'.85rem',marginTop:2}}>Starter is free until {formatBillingDate(trial.endsAt)}, up to 3 listings. Need more listings? Growth and Pro are paid immediately, the trial does not apply to higher plans.</div>
            </div>
            <button onClick={()=>setTab('subscription')} style={{padding:'10px 20px',background:'var(--t)',color:'#fff',border:'none',borderRadius:50,fontWeight:700,cursor:'pointer',fontSize:'.85rem'}}>See plans</button>
          </div>
        )}

        {/* OVERVIEW */}
        {tab==='overview'&&(
          <div>
            <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:16,marginBottom:24}}>
              {[
                {label:'Total Listings',value:listings.length,icon:'—',color:'#C4622D',sub:`of ${currentPlan.listings} allowed`},
                {label:'New Enquiries',value:newEnquiries,icon:'—',color:'#6B7F5E',sub:'unread'},
                {label:'Total Enquiries',value:enquiries.length,icon:'—',color:'#B8860B',sub:'all time'},
                {label:'Billing Status',value:hasPaidAccess?subscriptionStatus.replaceAll('_',' '):(trial.active?'free trial':'inactive'),icon:'—',color:'#2D7D6B',sub:hasPaidAccess?activeBillingInterval:(trial.active?`${trial.daysLeft} days left`:'')},
              ].map(stat=>(
                <div key={stat.label} style={{background:'#fff',borderRadius:16,padding:'20px',border:'1.5px solid var(--borderl)',boxShadow:'var(--sh)'}}>
                  <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:14}}>
                    <span style={{fontSize:'1.4rem'}}>{stat.icon}</span>
                    <span style={{fontSize:'.68rem',color:'var(--tlt)',background:'var(--c)',padding:'3px 8px',borderRadius:50}}>{stat.sub}</span>
                  </div>
                  <div style={{fontFamily:'var(--fd)',fontSize:'2.2rem',fontWeight:700,color:stat.color,lineHeight:1}}>{stat.value}</div>
                  <div style={{fontSize:'.75rem',color:'var(--tlt)',marginTop:5}}>{stat.label}</div>
                </div>
              ))}
            </div>

            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:20,marginBottom:24}}>
              <div style={{background:'#fff',borderRadius:16,padding:'24px',border:'1.5px solid var(--borderl)',boxShadow:'var(--sh)'}}>
                <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:16}}>
                  <h3 style={{fontFamily:'var(--fd)',color:'var(--b)'}}>Your Plan</h3>
                  <span style={{background:currentPlan.color,color:'#fff',fontSize:'.7rem',fontWeight:700,padding:'4px 12px',borderRadius:50}}>{currentPlan.name}</span>
                </div>
                <div>
                  <div style={{fontFamily:'var(--fd)',fontSize:'2rem',fontWeight:700,color:currentPlan.color}}>{currentPlan.price}</div>
                  <div style={{color:'var(--tlt)',fontSize:'.82rem',marginTop:4}}>{hasBillingSubscription?'Active subscription':(trial.active?`Free trial until ${formatBillingDate(trial.endsAt)}`:'Billing not connected')}</div>
                </div>
                <button onClick={()=>setTab('subscription')} style={{marginTop:16,width:'100%',padding:'10px',border:`1.5px solid ${currentPlan.color}`,borderRadius:10,background:'transparent',color:currentPlan.color,fontWeight:600,cursor:'pointer',fontSize:'.85rem'}}>
                  Manage Plan
                </button>
              </div>

              <div style={{background:'#fff',borderRadius:16,padding:'24px',border:'1.5px solid var(--borderl)',boxShadow:'var(--sh)'}}>
                <h3 style={{fontFamily:'var(--fd)',color:'var(--b)',marginBottom:16}}>Quick Actions</h3>
                <div style={{marginBottom:10}}>
                  <CopyButton
                    text={() => `${window.location.origin}/designer/${user?.id || ''}`}
                    label="Copy my profile link"
                    style={{width:'100%'}}
                  />
                </div>
                <div style={{display:'flex',flexDirection:'column',gap:10}}>
                  {[
                    {icon:'—',label:'Add a new listing',action:()=>router.push('/pro-dashboard/add-listing')},
                    {icon:'—',label:'View enquiries',action:()=>setTab('enquiries')},
                    {icon:'—',label:'Update profile',action:()=>setTab('profile')},
                    {icon:'—',label:'View website',action:()=>router.push('/')},
                  ].map(a=>(
                    <div key={a.label} onClick={a.action} style={{display:'flex',alignItems:'center',gap:12,padding:'12px 14px',border:'1.5px solid var(--borderl)',borderRadius:10,cursor:'pointer',background:'var(--c)'}}>
                      <span style={{fontSize:'1.1rem'}}>{a.icon}</span>
                      <span style={{fontSize:'.85rem',fontWeight:500,color:'var(--b)'}}>{a.label}</span>
                      <span style={{marginLeft:'auto',color:'var(--tlt)'}}>→</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {enquiries.length>0&&(
              <div style={{background:'#fff',borderRadius:16,padding:'24px',border:'1.5px solid var(--borderl)',boxShadow:'var(--sh)'}}>
                <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:16}}>
                  <h3 style={{fontFamily:'var(--fd)',color:'var(--b)'}}>Recent Enquiries</h3>
                  <button onClick={()=>setTab('enquiries')} style={{background:'none',border:'none',color:'var(--t)',fontWeight:600,cursor:'pointer',fontSize:'.85rem'}}>View all</button>
                </div>
                <div style={{display:'flex',flexDirection:'column',gap:10}}>
                  {enquiries.slice(0,3).map(enq=>(
                    <div key={enq.id} style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'12px 14px',background:'var(--c)',borderRadius:10}}>
                      <div>
                        <div style={{fontWeight:600,color:'var(--b)',fontSize:'.88rem'}}>{enq.homeowner_name}</div>
                        <div style={{fontSize:'.75rem',color:'var(--tlt)'}}>{enq.budget} · {enq.project_type||'Project'}</div>
                      </div>
                      <span style={{background:enq.status==='new'?'#FEF3C7':'#D1FAE5',color:enq.status==='new'?'#92400E':'#065F46',fontSize:'.7rem',fontWeight:700,padding:'4px 10px',borderRadius:50}}>
                        {enq.status==='new'?'New':'Replied'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {listings.length===0&&(
              <div style={{background:'#fff',borderRadius:16,padding:'48px',border:'2px dashed var(--borderl)',textAlign:'center',marginTop:24}}>
                <h3 style={{fontFamily:'var(--fd)',color:'var(--b)',marginBottom:8}}>No listings yet</h3>
                <p style={{color:'var(--tlt)',fontSize:'.88rem',marginBottom:20}}>Add your first listing to start getting enquiries</p>
                <button onClick={()=>router.push('/pro-dashboard/add-listing')} style={{padding:'12px 28px',background:'var(--t)',color:'#fff',border:'none',borderRadius:50,fontWeight:700,cursor:'pointer',fontSize:'.9rem',boxShadow:'0 4px 14px rgba(196,98,45,.3)'}}>
                  + Add Your First Listing
                </button>
              </div>
            )}
          </div>
        )}

        {/* LISTINGS */}
        {tab==='listings'&&(
          <div>
            {coverMsg&&<div style={{background:'#F0FDF4',border:'1.5px solid #86EFAC',color:'#166534',borderRadius:10,padding:'10px 14px',fontSize:'.82rem',fontWeight:600,marginBottom:16}}>{coverMsg}</div>}
            {listings.length===0?(
              <div style={{background:'#fff',borderRadius:16,padding:'60px',border:'2px dashed var(--borderl)',textAlign:'center'}}>
                <h3 style={{fontFamily:'var(--fd)',color:'var(--b)',marginBottom:8}}>No listings yet</h3>
                <p style={{color:'var(--tlt)',fontSize:'.88rem',marginBottom:20}}>You can add up to {currentPlan.listings} listings on your {currentPlan.name} plan</p>
                <button onClick={()=>router.push('/pro-dashboard/add-listing')} style={{padding:'12px 28px',background:'var(--t)',color:'#fff',border:'none',borderRadius:50,fontWeight:700,cursor:'pointer',fontSize:'.9rem'}}>
                  + Add First Listing
                </button>
              </div>
            ):(
              <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(280px,1fr))',gap:20}}>
                {listings.map(listing=>(
                  <div key={listing.id} style={{background:'#fff',borderRadius:16,overflow:'hidden',border:'1.5px solid var(--borderl)',boxShadow:'var(--sh)'}}>
                    <div style={{height:180,background:'linear-gradient(135deg,#F5DDD0,#FBF0E8)',position:'relative',overflow:'hidden'}}>
                      {listing.cover_image
                        ?<img src={listing.cover_image} alt={listing.title} style={{width:'100%',height:'100%',objectFit:'cover'}}/>
                        :<div style={{width:'100%',height:'100%',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'2.5rem'}}></div>
                      }
                      <div style={{position:'absolute',top:10,right:10,background:listing.status==='live'?'#D1FAE5':'#FEF3C7',color:listing.status==='live'?'#065F46':'#92400E',fontSize:'.65rem',fontWeight:700,padding:'3px 8px',borderRadius:50}}>
                        {listing.status==='live'?'● Live':listing.status==='hidden'?'● Hidden — renew to show':'● Draft'}
                      </div>
                    </div>
                    <div style={{padding:'16px'}}>
                      <div style={{fontWeight:700,color:'var(--b)',fontSize:'.9rem',marginBottom:4,display:'-webkit-box',WebkitLineClamp:1,WebkitBoxOrient:'vertical',overflow:'hidden'}}>{listing.title}</div>
                      <div style={{fontSize:'.75rem',color:'var(--tlt)',marginBottom:12}}>{listing.city} · {listing.listing_type}</div>
                      {(()=>{const all=[listing.cover_image,...(Array.isArray(listing.photos)?listing.photos:[])].filter(Boolean); return all.length>1?(
                        <div style={{marginBottom:12}}>
                          <div style={{fontSize:'.72rem',fontWeight:700,color:'var(--b)',marginBottom:6}}>Cover photo — shown first on your listing card</div>
                          <div style={{display:'flex',gap:6,overflowX:'auto',paddingBottom:4}}>
                            {all.map((photo,i)=>(
                              <button key={photo+i} type="button" disabled={coverBusy===listing.id} onClick={()=>setCoverPhoto(listing,photo)} aria-label={photo===listing.cover_image?'Current cover photo':`Set photo ${i+1} as cover photo`} title={photo===listing.cover_image?'Current cover':'Set as cover'} style={{position:'relative',width:64,height:48,flexShrink:0,overflow:'hidden',borderRadius:8,padding:0,cursor:photo===listing.cover_image?'default':'pointer',border:photo===listing.cover_image?'2.5px solid var(--t)':'1.5px solid var(--borderl)',background:'#F5DDD0'}}>
                                <img src={photo} alt="" style={{width:'100%',height:'100%',objectFit:'cover',display:'block'}}/>
                                {photo===listing.cover_image&&<span style={{position:'absolute',left:0,right:0,bottom:0,background:'var(--t)',color:'#fff',fontSize:'.55rem',fontWeight:700,padding:'2px 0'}}>COVER</span>}
                              </button>
                            ))}
                          </div>
                          <div style={{fontSize:'.68rem',color:'var(--tlt)'}}>{coverBusy===listing.id?'Saving cover photo...':'Tap a photo to make it your cover photo.'}</div>
                        </div>
                      ):null;})()}
                      <div style={{display:'flex',gap:8}}>
                        <button onClick={()=>router.push(`/listing/${listing.id}`)} style={{flex:1,padding:'8px',border:'1.5px solid var(--borderl)',borderRadius:8,background:'transparent',color:'var(--tm)',fontSize:'.78rem',fontWeight:600,cursor:'pointer'}}>View</button>
                        <button onClick={()=>deleteListing(listing.id)} style={{flex:1,padding:'8px',border:'1.5px solid #FECACA',borderRadius:8,background:'transparent',color:'#DC2626',fontSize:'.78rem',fontWeight:600,cursor:'pointer'}}>Delete</button>
                      </div>
                    </div>
                  </div>
                ))}
                {listings.length<currentPlan.listings&&(
                  <div onClick={()=>router.push('/pro-dashboard/add-listing')} style={{background:'#fff',borderRadius:16,border:'2px dashed var(--borderl)',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',padding:'40px',cursor:'pointer',minHeight:280}}>
                    <div style={{fontWeight:600,color:'var(--t)',fontSize:'.9rem'}}>Add Listing</div>
                    <div style={{fontSize:'.75rem',color:'var(--tlt)',marginTop:4}}>{currentPlan.listings-listings.length} slots remaining</div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ENQUIRIES */}
        {tab==='enquiries'&&(
          <div>
            {enquiries.length===0?(
              <div style={{background:'#fff',borderRadius:16,padding:'60px',border:'2px dashed var(--borderl)',textAlign:'center'}}>
                <h3 style={{fontFamily:'var(--fd)',color:'var(--b)',marginBottom:8}}>No enquiries yet</h3>
                <p style={{color:'var(--tlt)',fontSize:'.88rem',marginBottom:20}}>Add listings to start receiving enquiries</p>
                <button onClick={()=>setTab('listings')} style={{padding:'12px 28px',background:'var(--t)',color:'#fff',border:'none',borderRadius:50,fontWeight:700,cursor:'pointer',fontSize:'.9rem'}}>
                  Manage Listings
                </button>
              </div>
            ):(
              <div style={{display:'flex',flexDirection:'column',gap:14}}>
                {enquiries.map(enq=>(
                  <div key={enq.id} style={{background:'#fff',borderRadius:14,padding:'20px',border:'1.5px solid var(--borderl)',boxShadow:'var(--sh)'}}>
                    <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:12}}>
                      <div>
                        <div style={{fontWeight:700,color:'var(--b)',fontSize:'.95rem'}}>{enq.homeowner_name}</div>
                        <div style={{fontSize:'.78rem',color:'var(--tlt)',marginTop:2}}>{enq.homeowner_phone} · {enq.homeowner_email}</div>
                      </div>
                      <span style={{background:enq.status==='new'?'#FEF3C7':'#D1FAE5',color:enq.status==='new'?'#92400E':'#065F46',fontSize:'.72rem',fontWeight:700,padding:'4px 12px',borderRadius:50,flexShrink:0}}>
                        {enq.status==='new'?'New':'Replied'}
                      </span>
                    </div>
                    <div style={{display:'flex',gap:10,marginBottom:12,flexWrap:'wrap'}}>
                      {enq.budget&&<span style={{fontSize:'.75rem',background:'var(--c)',color:'var(--tm)',padding:'4px 10px',borderRadius:50,border:'1px solid var(--borderl)'}}> {enq.budget}</span>}
                      {enq.project_type&&<span style={{fontSize:'.75rem',background:'var(--c)',color:'var(--tm)',padding:'4px 10px',borderRadius:50,border:'1px solid var(--borderl)'}}>{enq.project_type}</span>}
                      {enq.timeline&&<span style={{fontSize:'.75rem',background:'var(--c)',color:'var(--tm)',padding:'4px 10px',borderRadius:50,border:'1px solid var(--borderl)'}}> {enq.timeline}</span>}
                    </div>
                    <div style={{background:'var(--c)',padding:'12px 14px',borderRadius:10,fontSize:'.85rem',color:'var(--tm)',lineHeight:1.7,marginBottom:12}}>{enq.message}</div>
                    <div style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap'}}>
                      {enq.homeowner_phone && (
                        <a
                          href={waLink(enq)}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={()=>markReplied(enq.id)}
                          style={{padding:'9px 16px',background:'#25D366',color:'#fff',borderRadius:8,fontSize:'.8rem',fontWeight:600,textDecoration:'none',display:'inline-flex',alignItems:'center',gap:6}}
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                          WhatsApp
                        </a>
                      )}
                      <a
                        href={emailLink(enq)}
                        onClick={()=>markReplied(enq.id)}
                        style={{padding:'9px 16px',background:'var(--t)',color:'#fff',borderRadius:8,fontSize:'.8rem',fontWeight:600,textDecoration:'none',display:'inline-flex',alignItems:'center',gap:6}}
                      >
                         Reply via Email
                      </a>
                      {enq.homeowner_phone && (
                        <a
                          href={`tel:${enq.homeowner_phone}`}
                          onClick={()=>markReplied(enq.id)}
                          style={{padding:'9px 16px',border:'1.5px solid var(--borderl)',color:'var(--tm)',borderRadius:8,fontSize:'.8rem',fontWeight:600,textDecoration:'none',display:'inline-flex',alignItems:'center',gap:6,background:'#fff'}}
                        >
                           Call
                        </a>
                      )}
                      <span style={{fontSize:'.72rem',color:'var(--tlt)',marginLeft:'auto'}}>{new Date(enq.created_at).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* PROFILE */}
        {tab==='profile'&&(
          <div style={{background:'#fff',borderRadius:16,padding:'32px',border:'1.5px solid var(--borderl)',boxShadow:'var(--sh)'}}>
            <div style={{display:'flex',alignItems:'center',gap:20,marginBottom:28,paddingBottom:24,borderBottom:'1px solid var(--borderl)'}}>
              <div style={{width:72,height:72,borderRadius:'50%',background:'linear-gradient(135deg,var(--t),var(--bm))',display:'flex',alignItems:'center',justifyContent:'center',fontWeight:700,color:'#fff',fontSize:'1.5rem'}}>{initials}</div>
              <div>
                <h2 style={{fontFamily:'var(--fd)',color:'var(--b)',marginBottom:4}}>{displayName}</h2>
                <div style={{color:'var(--tlt)',fontSize:'.85rem'}}>{meta.pro_type||'Professional'} · {meta.primary_city||'City not set'}</div>
                <div style={{display:'inline-flex',alignItems:'center',gap:6,background:`${currentPlan.color}20`,color:currentPlan.color,fontSize:'.72rem',fontWeight:700,padding:'3px 10px',borderRadius:50,marginTop:6}}>
                  {currentPlan.name} Plan
                </div>
                <div style={{marginTop:10}}>
                  <CopyButton text={() => `${window.location.origin}/designer/${user?.id || ''}`} label="Copy profile link" />
                </div>
              </div>
            </div>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16}}>
              {[
                {label:'Email',value:user?.email},
                {label:'Phone',value:meta.phone},
                {label:'Profile Type',value:meta.profile_type==='individual'?' Individual':' Firm'},
                {label:'Experience',value:meta.experience},
                {label:'Primary City',value:meta.primary_city},
                {label:'Min Budget',value:meta.min_budget},
                {label:'Instagram',value:meta.instagram||'Not set'},
                {label:'Website',value:meta.website||'Not set'},
              ].map(f=>(
                <div key={f.label} style={{padding:'14px 16px',background:'var(--c)',borderRadius:10}}>
                  <div style={{fontSize:'.7rem',fontWeight:700,color:'var(--tlt)',textTransform:'uppercase',letterSpacing:'.5px',marginBottom:4}}>{f.label}</div>
                  <div style={{fontSize:'.9rem',color:'var(--b)',fontWeight:500}}>{f.value||'Not set'}</div>
                </div>
              ))}
            </div>
            {meta.bio&&(
              <div style={{marginTop:16,padding:'16px',background:'var(--c)',borderRadius:10}}>
                <div style={{fontSize:'.7rem',fontWeight:700,color:'var(--tlt)',textTransform:'uppercase',letterSpacing:'.5px',marginBottom:6}}>Bio</div>
                <div style={{fontSize:'.9rem',color:'var(--tm)',lineHeight:1.75}}>{meta.bio}</div>
              </div>
            )}
            {meta.styles&&meta.styles.length>0&&(
              <div style={{marginTop:16}}>
                <div style={{fontSize:'.7rem',fontWeight:700,color:'var(--tlt)',textTransform:'uppercase',letterSpacing:'.5px',marginBottom:10}}>Design Styles</div>
                <div style={{display:'flex',flexWrap:'wrap',gap:8}}>
                  {meta.styles.map(s=><span key={s} style={{padding:'5px 14px',background:'var(--tpp)',color:'var(--t)',borderRadius:50,fontSize:'.8rem',fontWeight:500}}>{s}</span>)}
                </div>
              </div>
            )}
          </div>
        )}

        {/* SUBSCRIPTION */}
        {tab==='subscription'&&(
          <div>
            <div style={{background:'#fff',borderRadius:16,padding:'22px 24px',border:'1.5px solid var(--borderl)',marginBottom:18,display:'flex',gap:18,alignItems:'center',justifyContent:'space-between',flexWrap:'wrap'}}>
              <div>
                <div style={{fontSize:'.72rem',fontWeight:800,letterSpacing:'.8px',textTransform:'uppercase',color:'var(--tlt)',marginBottom:8}}>Billing status</div>
                <div style={{display:'flex',alignItems:'center',gap:10,flexWrap:'wrap'}}>
                  <span style={{background:currentPlan.color,color:'#fff',fontSize:'.75rem',fontWeight:800,padding:'5px 12px',borderRadius:50}}>{currentPlan.name}</span>
                  <span style={{color:'var(--tm)',fontSize:'.86rem',fontWeight:600,textTransform:'capitalize'}}>{subscriptionStatus.replaceAll('_',' ')}</span>
                  <span style={{color:'var(--tlt)',fontSize:'.82rem'}}>Billing: {activeBillingInterval}</span>
                  {account.subscription_current_end&&<span style={{color:'var(--tlt)',fontSize:'.82rem'}}>Renews: {formatBillingDate(account.subscription_current_end)}</span>}
                </div>
                {pendingPlanDetails&&(
                  <div style={{marginTop:8,color:'#92400E',fontSize:'.82rem',fontWeight:600}}>{access.phase==='trial' ? pendingPlanDetails.id==='starter' ? `Starter (${pendingInterval}) starts after your free trial, at the first charge.` : `${pendingPlanDetails.name} (${pendingInterval}) activates as soon as payment is completed. You are on Starter until then.` : `Pending switch to ${pendingPlanDetails.name} (${pendingInterval}) at cycle end.`}</div>
                )}
                {cancelAtCycleEnd&&(
                  <div style={{marginTop:8,color:'#92400E',fontSize:'.82rem',fontWeight:600}}>Cancellation scheduled. Listings stay active until the current period ends.</div>
                )}
              </div>
              {hasBillingSubscription&&!cancelAtCycleEnd&&(
                <button onClick={cancelSubscription} disabled={!!billingBusy} style={{padding:'10px 16px',border:'1.5px solid #FECACA',borderRadius:10,background:'#fff',color:'#DC2626',fontWeight:700,cursor:billingBusy?'not-allowed':'pointer',fontSize:'.82rem'}}>
                  {billingBusy==='cancel'?'Cancelling...':'Cancel at period end'}
                </button>
              )}
            </div>

            {billingError&&<div style={{background:'#FEF2F2',border:'1px solid #FECACA',color:'#DC2626',borderRadius:10,padding:'12px 16px',marginBottom:18,fontSize:'.85rem',fontWeight:600}}>{billingError}</div>}
            {billingMessage&&<div style={{background:'#ECFDF5',border:'1px solid #A7F3D0',color:'#065F46',borderRadius:10,padding:'12px 16px',marginBottom:18,fontSize:'.85rem',fontWeight:600}}>{billingMessage}</div>}

            <div style={{display:'flex',justifyContent:'center',marginBottom:22}}>
              <div style={{display:'inline-flex',background:'#fff',border:'1.5px solid var(--borderl)',borderRadius:50,padding:4,gap:4}}>
                <button onClick={()=>setBillingInterval('monthly')} style={{border:'none',borderRadius:50,padding:'8px 18px',fontWeight:700,cursor:'pointer',background:billingInterval==='monthly'?'var(--t)':'transparent',color:billingInterval==='monthly'?'#fff':'var(--tlt)'}}>Monthly</button>
                <button onClick={()=>setBillingInterval('annual')} style={{border:'none',borderRadius:50,padding:'8px 18px',fontWeight:700,cursor:'pointer',background:billingInterval==='annual'?'var(--t)':'transparent',color:billingInterval==='annual'?'#fff':'var(--tlt)'}}>Annual</button>
              </div>
            </div>

            <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:16,marginBottom:24}}>
              {PLANS.map(p=>{
                const price = billingInterval==='annual' ? p.annualMonthly : p.monthly;
                const isCurrentBilling = hasBillingSubscription && plan===p.id && activeBillingInterval===billingInterval && !pendingPlan && !cancelAtCycleEnd;
                const isCurrentPlan = plan===p.id;
                const disabled = isCurrentBilling || !!billingBusy;
                const label = billingBusy===p.id
                  ? 'Working...'
                  : isCurrentBilling
                    ? 'Current Plan'
                    : hasBillingSubscription
                      ? `Switch to ${p.name}`
                      : `Subscribe to ${p.name}`;
                return(
                  <div key={p.id} style={{background:'#fff',borderRadius:16,padding:'24px',border:`2px solid ${isCurrentPlan?p.color:'var(--borderl)'}`,position:'relative'}}>
                    
                    {isCurrentPlan&&<div style={{position:'absolute',top:14,right:14,background:p.color,color:'#fff',fontSize:'.65rem',fontWeight:700,padding:'2px 8px',borderRadius:50}}>YOUR PLAN</div>}
                    {pendingPlan===p.id&&<div style={{position:'absolute',top:40,right:14,background:'#FEF3C7',color:'#92400E',fontSize:'.65rem',fontWeight:700,padding:'2px 8px',borderRadius:50}}>PENDING</div>}
                    <h3 style={{fontFamily:'var(--fd)',color:'var(--b)',marginBottom:4}}>{p.name}</h3>
                    <div style={{fontFamily:'var(--fd)',fontSize:'2rem',fontWeight:700,color:p.color}}>₹{Math.round(price).toLocaleString('en-IN')}<span style={{fontSize:'.9rem',fontWeight:400,color:'var(--tlt)'}}>/mo</span></div>
                    <div style={{fontSize:'.75rem',color:'var(--sage)',marginBottom:16,fontWeight:600}}>
                      {billingInterval==='annual' ? `₹${p.annual.toLocaleString('en-IN')}/yr - billed yearly` : `₹${p.monthly.toLocaleString('en-IN')}/mo - billed monthly`}
                    </div>
                    <div style={{display:'flex',flexDirection:'column',gap:7,marginBottom:20,paddingTop:14,borderTop:'1px solid var(--borderl)'}}>
                      {p.features.map((f,i)=>(
                        <div key={i} style={{fontSize:'.78rem',color:'var(--tm)',display:'flex',alignItems:'flex-start',gap:6,lineHeight:1.4}}>
                          <span aria-hidden="true" style={{color:p.color,fontWeight:700,flexShrink:0}}>—</span>
                          <span>{f}</span>
                        </div>
                      ))}
                    </div>
                    <button onClick={()=>startOrChangeSubscription(p.id)} disabled={disabled} title={isCurrentBilling ? 'This is your current plan' : billingBusy ? 'Please wait for the current billing action to finish' : undefined} style={{width:'100%',padding:'11px',border:`2px solid ${p.color}`,borderRadius:10,background:isCurrentBilling?p.color:'transparent',color:isCurrentBilling?'#fff':p.color,fontWeight:700,cursor:disabled?'not-allowed':'pointer',fontSize:'.85rem',opacity:disabled ? .85 : 1}}>
                      {label}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

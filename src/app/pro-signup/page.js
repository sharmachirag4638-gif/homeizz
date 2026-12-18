'use client';
import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { CITIES as CITY_LIST } from '@/lib/cities';
import { PLANS as PLAN_LIST } from '@/lib/plans';
import { createClient } from '@/lib/supabase-browser';
import { triggerWelcomeEmail } from '@/lib/welcome-client';
import { SubmitButton, ToggleSwitch } from '@/components/MicroInteractions';

export const dynamic = 'force-dynamic';

const CITIES = CITY_LIST.map(c => c.name);

const STYLES = [
  'Modern','Minimalist','Traditional','Contemporary','Industrial',
  'Luxury','Budget-friendly','Scandinavian','Bohemian','Art Deco'
];

// Specialities are tailored to who is signing up — architects and interior
// designers do different work, so they pick from different lists.
const ARCHITECT_SPECIALITIES = [
  'Residential architecture','Commercial architecture','Institutional buildings',
  'Landscape architecture','Urban design','Interior architecture','Renovation & retrofitting',
  'Vastu-compliant planning','Sustainable / green building','Heritage conservation',
  'Hospital & healthcare','Educational campuses','Industrial buildings','Mixed-use development',
];
const DESIGNER_SPECIALITIES = [
  'Residential interiors','Modular kitchen','Wardrobes & storage','Living & bedroom design',
  'Office interiors','Retail & showroom design','Hospitality interiors','Turnkey interiors',
  'Space planning','Lighting design','False ceiling & wall panelling','Furniture & decor styling',
  'Kids room design','Home office design',
];
const ARCHITECT_PROJECTS = [
  'Independent house','Villa','Apartment building','Farmhouse','Office building',
  'School / college','Hospital','Hotel','Factory / warehouse','Township',
];
const DESIGNER_PROJECTS = [
  '1BHK','2BHK','3BHK','4BHK+','Penthouse','Villa interiors','Office','Cafe / restaurant','Salon / spa','Clinic',
];

function specialitiesFor(proType){
  if(proType==='Architect') return ARCHITECT_SPECIALITIES;
  if(proType==='Interior Designer') return DESIGNER_SPECIALITIES;
  return [...new Set([...ARCHITECT_SPECIALITIES, ...DESIGNER_SPECIALITIES])];
}
function projectTypesFor(proType){
  if(proType==='Architect') return ARCHITECT_PROJECTS;
  if(proType==='Interior Designer') return DESIGNER_PROJECTS;
  return [...new Set([...ARCHITECT_PROJECTS, ...DESIGNER_PROJECTS])];
}

const PLANS = PLAN_LIST;

const STEPS = [
  {id:1,label:'Account'},{id:2,label:'Profile Type'},{id:3,label:'Details'},
  {id:4,label:'Location'},{id:5,label:'Specialities'},{id:6,label:'Portfolio'},{id:7,label:'Plan'}
];

const labelStyle = {display:'block',fontSize:'.82rem',fontWeight:600,color:'var(--b)',marginBottom:6};
const inputStyle = {width:'100%',padding:'12px 14px',border:'1.5px solid var(--borderl)',borderRadius:10,fontSize:'16px',color:'var(--b)',background:'#fff',outline:'none',fontFamily:'var(--fb)'};

function fieldId(label){return 'f-'+label.toLowerCase().replace(/[^a-z0-9]+/g,'-');}

function Field({label,type='text',value,onChange,placeholder,disabled=false}){
  const id = fieldId(label);
  return(
    <div>
      <label htmlFor={id} style={labelStyle}>{label}</label>
      <input id={id} type={type} value={value} placeholder={placeholder} disabled={disabled} onChange={e=>onChange(e.target.value)} style={{...inputStyle,opacity:disabled ? .75 : 1,cursor:disabled?'not-allowed':'text'}}/>
    </div>
  );
}

// Password fields: copy/paste is blocked on purpose — the confirm password
// must be typed again by hand so a typo can't slip through unnoticed.
function PasswordField({label,value,onChange,placeholder,blockPaste=false}){
  const id = fieldId(label);
  const [show,setShow] = useState(false);
  const [hint,setHint] = useState('');
  const block = (msg) => (e) => { e.preventDefault(); setHint(msg); };
  return(
    <div>
      <label htmlFor={id} style={labelStyle}>{label}</label>
      <div style={{position:'relative'}}>
        <input
          id={id}
          type={show?'text':'password'}
          value={value}
          placeholder={placeholder}
          autoComplete="new-password"
          onChange={e=>{setHint('');onChange(e.target.value);}}
          onPaste={blockPaste ? block('Please type your password again — pasting is turned off here.') : undefined}
          onCopy={block('Copying is turned off for passwords.')}
          onCut={block('Copying is turned off for passwords.')}
          style={{...inputStyle,paddingRight:64}}
        />
        <button type="button" onClick={()=>setShow(v=>!v)} aria-label={show?'Hide password':'Show password'}
          style={{position:'absolute',right:8,top:'50%',transform:'translateY(-50%)',border:'none',background:'transparent',color:'var(--t)',fontWeight:700,fontSize:'.78rem',cursor:'pointer',padding:'6px 8px'}}>
          {show?'Hide':'Show'}
        </button>
      </div>
      {hint&&<div role="alert" style={{marginTop:6,fontSize:'.8rem',color:'#B45309',fontWeight:600}}>{hint}</div>}
    </div>
  );
}

// Selected-tags bar: every chip the user taps pops up here, removable with x.
function SelectedBar({items,onRemove,emptyText}){
  return(
    <div aria-live="polite" style={{minHeight:52,border:'1.5px dashed var(--borderl)',borderRadius:12,padding:'10px 12px',display:'flex',flexWrap:'wrap',gap:8,alignItems:'center',background:'var(--c)'}}>
      {items.length===0
        ? <span style={{fontSize:'.85rem',color:'var(--tlt)'}}>{emptyText}</span>
        : items.map(item=>(
          <span key={item} className="chip-pop" style={{display:'inline-flex',alignItems:'center',gap:6,padding:'6px 8px 6px 12px',borderRadius:50,background:'var(--t)',color:'#fff',fontSize:'.82rem',fontWeight:600}}>
            {item}
            <button type="button" aria-label={`Remove ${item}`} onClick={()=>onRemove(item)}
              style={{border:'none',background:'rgba(255,255,255,.25)',color:'#fff',width:18,height:18,borderRadius:'50%',cursor:'pointer',fontSize:'.7rem',lineHeight:1,display:'flex',alignItems:'center',justifyContent:'center',padding:0}}>×</button>
          </span>
        ))}
    </div>
  );
}

function Chip({label,selected,onClick}){
  return(
    <button type="button" aria-pressed={selected} onClick={onClick}
      style={{padding:'8px 16px',borderRadius:50,border:`1.5px solid ${selected?'var(--t)':'var(--borderl)'}`,background:selected?'var(--tpp)':'#fff',color:selected?'var(--t)':'var(--tm)',fontSize:'.85rem',fontWeight:selected?700:500,cursor:'pointer',fontFamily:'var(--fb)'}}>
      {label}
    </button>
  );
}

function SelectField({label,value,onChange,options,placeholder}){
  const id = fieldId(label);
  return(
    <div>
      <label htmlFor={id} style={labelStyle}>{label}</label>
      <select id={id} value={value} onChange={e=>onChange(e.target.value)} style={{...inputStyle,cursor:'pointer'}}>
        <option value="">{placeholder||'Select an option'}</option>
        {options.map(o=><option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  );
}

function ProSignupForm(){
  const searchParams = useSearchParams();
  const sb = createClient();
  const router = useRouter();
  const [step,setStep] = useState(1);
  const [busy,setBusy] = useState(false);
  const [err,setErr] = useState('');
  const [billing,setBilling] = useState(searchParams.get('billing')==='annual'?'annual':'monthly');
  const [existingUser,setExistingUser] = useState(null);
  const [continueOk,setContinueOk] = useState(false);
  const [finalOk,setFinalOk] = useState(false);

  const [email,setEmail] = useState('');
  const [phone,setPhone] = useState('');
  const [password,setPassword] = useState('');
  const [confirmPassword,setConfirmPassword] = useState('');
  const [profileType,setProfileType] = useState('');
  const [name,setName] = useState('');
  const [companyName,setCompanyName] = useState('');
  const [gst,setGst] = useState('');
  const [contactPerson,setContactPerson] = useState('');
  const [proType,setProType] = useState('');
  const [experience,setExperience] = useState('');
  const [projectsCompleted,setProjectsCompleted] = useState('');
  const [avgCompletionTime,setAvgCompletionTime] = useState('');
  const [minBudget,setMinBudget] = useState('');
  const [primaryCity,setPrimaryCity] = useState('');
  const [otherCities,setOtherCities] = useState([]);
  const [panIndia,setPanIndia] = useState(false);
  const [specialities,setSpecialities] = useState([]);
  const [styles,setStyles] = useState([]);
  const [otherStyle,setOtherStyle] = useState('');
  const [projectTypes,setProjectTypes] = useState([]);
  const [otherProjectType,setOtherProjectType] = useState('');
  const [bio,setBio] = useState('');
  const [instagram,setInstagram] = useState('');
  const [website,setWebsite] = useState('');
  const [googleBusiness,setGoogleBusiness] = useState('');
  // The free trial always starts on Starter; this selection is only the
  // plan they intend to move to after the trial.
  const [selectedPlan,setSelectedPlan] = useState(PLANS.some(p=>p.id===searchParams.get('plan'))?searchParams.get('plan'):'starter');

  useEffect(()=>{
    sb.auth.getUser().then(({data})=>{
      const currentUser = data?.user;
      if(!currentUser) return;
      if(currentUser.user_metadata?.role === 'professional'){
        triggerWelcomeEmail();
      router.push('/pro-dashboard?billing=1');
        return;
      }
      setExistingUser(currentUser);
      const meta = currentUser.user_metadata || {};
      setEmail(currentUser.email || '');
      setPhone(meta.phone || '');
      setName(meta.full_name || '');
    });
  },[]);

  useEffect(()=>{ window.scrollTo({top:0}); },[step]);

  function toggleOtherCity(city){setOtherCities(prev=>prev.includes(city)?prev.filter(c=>c!==city):[...prev,city]);}
  function toggleSpeciality(s){setSpecialities(prev=>prev.includes(s)?prev.filter(x=>x!==s):[...prev,s]);}
  function toggleStyle(s){setStyles(prev=>prev.includes(s)?prev.filter(x=>x!==s):[...prev,s]);}
  function toggleProjectType(t){setProjectTypes(prev=>prev.includes(t)?prev.filter(x=>x!==t):[...prev,t]);}

  function stepError(){
    if(step===1){
      if(!email||!phone||(!existingUser&&(!password||!confirmPassword))) return 'Please fill all fields';
      if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return 'Please enter a valid email address';
      const phoneDigits = phone.replace(/\D/g,'');
      const phoneTen = phoneDigits.length>10 ? phoneDigits.slice(-10) : phoneDigits;
      if(!/^[6-9]\d{9}$/.test(phoneTen)) return 'Please enter a valid 10-digit mobile number';
      if(!existingUser&&password!==confirmPassword) return 'Passwords do not match';
      if(!existingUser&&password.length<8) return 'Password must be at least 8 characters';
    }
    if(step===2){
      if(!profileType) return 'Please select Individual or Firm';
      if(profileType==='individual'&&!name) return 'Please enter your full name';
      if(profileType==='firm'&&(!companyName||!gst||!contactPerson)) return 'Please fill all fields';
    }
    if(step===3){if(!proType||!experience||!minBudget) return 'Please fill all required fields';}
    if(step===4){if(!primaryCity) return 'Please select your primary city';}
    if(step===5){
      if(specialities.length===0&&!otherStyle.trim()) return 'Select at least one speciality';
      if(projectTypes.length===0&&!otherProjectType.trim()) return 'Select at least one project type';
    }
    return '';
  }

  function nextStep(){
    const problem = stepError();
    if(problem) return setErr(problem);
    setErr('');
    // Brief checkmark on Continue, then advance.
    setContinueOk(true);
    setTimeout(()=>{ setContinueOk(false); setStep(s=>s+1); }, 300);
  }

  async function createAccount(){
    const displayName = profileType==='individual'?name:companyName;
    const allSpecialities = otherStyle.trim() ? [...specialities, otherStyle.trim()] : specialities;
    const allStyles = styles;
    const allProjectTypes = otherProjectType.trim() ? [...projectTypes, otherProjectType.trim()] : projectTypes;
    const cleanPhone = phone.replace(/\D/g,'').slice(-10);
    const professionalData = {
      full_name:displayName, phone:cleanPhone, role:'professional',
      profile_type:profileType,
      company_name:profileType==='firm'?companyName:null,
      gst:profileType==='firm'?gst:null,
      contact_person:profileType==='firm'?contactPerson:null,
      pro_type:proType, experience,
      projects_completed:projectsCompleted,
      avg_completion_time:avgCompletionTime,
      min_budget:minBudget, primary_city:primaryCity,
      other_cities:otherCities, pan_india:panIndia,
      specialities:allSpecialities, styles:allStyles, project_types:allProjectTypes,
      bio, instagram, website,
      google_business:googleBusiness,
      plan:'starter', intended_plan:selectedPlan, trial_plan:'starter', billing,
      billing_interval:billing,
    };

    if(existingUser){
      const { error:updateError } = await sb.auth.updateUser({ data: professionalData });
      if(updateError) throw updateError;

      const { error:profileError } = await sb.from('profiles').upsert({
        id: existingUser.id,
        full_name: displayName,
        phone: cleanPhone,
        user_type: 'professional',
      }, { onConflict: 'id' });
      if(profileError) throw profileError;

      setFinalOk(true);
      await new Promise(r=>setTimeout(r,700));
      router.push('/pro-dashboard?billing=1');
      return;
    }

    const {data, error} = await sb.auth.signUp({
      email: email.trim().toLowerCase(), password,
      options:{data:professionalData},
    });
    if(error) throw error;
    if(data?.user?.identities?.length === 0){
      throw new Error('An account with this email already exists. Please sign in instead.');
    }
    setFinalOk(true);
    await new Promise(r=>setTimeout(r,700));
    router.push(`/verify?email=${encodeURIComponent(email.trim().toLowerCase())}&role=professional`);
  }

  async function submit(){
    setBusy(true); setErr('');
    try {
      await createAccount();
    } catch(e){
      setErr(e.message||'Something went wrong');
      setFinalOk(false);
      setBusy(false);
    }
  }

  return(
    <div style={{minHeight:'100vh',background:'var(--c)',paddingTop:64}}>
      <nav className="nav">
        <a href="/" className="nav-logo" aria-label="Homeizz home" style={{textDecoration:'none'}}>Home<span>izz</span></a>
        <div style={{fontSize:'.85rem',color:'var(--tlt)'}}>Professional Signup</div>
      </nav>

      <style>{`
        @keyframes chipPop { 0% { transform: scale(.6); opacity: 0; } 60% { transform: scale(1.08); } 100% { transform: scale(1); opacity: 1; } }
        .chip-pop { animation: chipPop .25s ease-out; }
        @media (max-width: 560px) {
          .signup-card { padding: 24px 18px !important; }
          .signup-step-label { display: none; }
          .signup-plan-features { grid-template-columns: 1fr !important; }
        }
      `}</style>
      <div style={{maxWidth:680,margin:'0 auto',padding:'40px 20px 80px'}}>
        <div style={{marginBottom:40}}>
          <div style={{display:'flex',justifyContent:'space-between',marginBottom:8}}>
            {STEPS.map(s=>(
              <div key={s.id} style={{display:'flex',flexDirection:'column',alignItems:'center',gap:4,flex:1}}>
                <div style={{width:32,height:32,borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',background:step>s.id?'#6B7F5E':step===s.id?'var(--t)':'var(--borderl)',color:step>=s.id?'#fff':'var(--tlt)',fontWeight:700,fontSize:'.8rem'}}>
                  {step>s.id?'✓':s.id}
                </div>
                <span className="signup-step-label" style={{fontSize:'.6rem',color:step===s.id?'var(--t)':'var(--tlt)',fontWeight:step===s.id?700:400,textAlign:'center'}}>{s.label}</span>
              </div>
            ))}
          </div>
          <div style={{height:4,background:'var(--borderl)',borderRadius:2}}>
            <div style={{height:'100%',background:'var(--t)',borderRadius:2,width:`${((step-1)/6)*100}%`,transition:'width .4s'}}/>
          </div>
        </div>

        <div className="signup-card" style={{background:'#fff',borderRadius:20,padding:'36px 40px',border:'1.5px solid var(--borderl)',boxShadow:'var(--sh)'}}>
          {err&&<div style={{background:'#FEF2F2',border:'1px solid #FECACA',color:'#DC2626',borderRadius:10,padding:'12px 16px',marginBottom:20,fontSize:'.875rem'}}>{err}</div>}

          {step===1&&(
            <div>
              <h2 style={{marginBottom:6,fontFamily:'var(--fd)'}}>Create your account</h2>
              <p style={{marginBottom:28,fontSize:'.9rem'}}>{existingUser?'Upgrade this account to a professional profile':'Create your professional profile and choose a plan'}</p>
              {existingUser&&(
                <div style={{background:'var(--tpp)',border:'1.5px solid var(--tp)',borderRadius:12,padding:'12px 14px',marginBottom:18,fontSize:'.84rem',color:'var(--tm)'}}>
                  Signed in as {existingUser.email}. Your professional account starts with a 90-day free Starter trial — no payment at signup. Set up autopay during the trial, cancel anytime.
                </div>
              )}
              <div style={{display:'flex',flexDirection:'column',gap:16}}>
                <Field label="Email address" type="email" value={email} onChange={setEmail} placeholder="you@example.com" disabled={!!existingUser}/>
                <Field label="Phone number" type="tel" value={phone} onChange={setPhone} placeholder="Enter your phone number"/>
                {!existingUser&&(
                  <>
                    <PasswordField label="Password" value={password} onChange={setPassword} placeholder="Min 8 characters"/>
                    <PasswordField label="Confirm Password" value={confirmPassword} onChange={setConfirmPassword} placeholder="Type your password again" blockPaste/>
                    <p style={{fontSize:'.8rem',color:'var(--tlt)',margin:0}}>For your security, pasting is turned off in Confirm Password — please type it again in full.</p>
                    {password&&confirmPassword&&password!==confirmPassword&&<p role="alert" style={{fontSize:'.82rem',color:'#DC2626',fontWeight:600,margin:0}}>Passwords do not match yet.</p>}
                    {password&&confirmPassword&&password===confirmPassword&&password.length>=8&&<p style={{fontSize:'.82rem',color:'#2D7D6B',fontWeight:600,margin:0}}>Passwords match.</p>}
                  </>
                )}
              </div>
            </div>
          )}

          {step===2&&(
            <div>
              <h2 style={{marginBottom:6,fontFamily:'var(--fd)'}}>Individual or Firm?</h2>
              <p style={{marginBottom:28,fontSize:'.9rem'}}>This helps homeowners know who they are working with</p>
              <div style={{display:'flex',gap:14,marginBottom:28}}>
                {[{id:'individual',icon:'—',title:'Individual',sub:'Freelance designer or architect'},{id:'firm',icon:'—',title:'Firm / Company',sub:'Registered business or studio'}].map(opt=>(
                  <div key={opt.id} onClick={()=>setProfileType(opt.id)} style={{flex:1,border:`2px solid ${profileType===opt.id?'var(--t)':'var(--borderl)'}`,borderRadius:14,padding:'20px 16px',cursor:'pointer',textAlign:'center',background:profileType===opt.id?'var(--tpp)':'#fff'}}>
                    <div style={{fontSize:'2rem',marginBottom:8}}>{opt.icon}</div>
                    <div style={{fontWeight:700,color:'var(--b)',marginBottom:4}}>{opt.title}</div>
                    <div style={{fontSize:'.78rem',color:'var(--tlt)'}}>{opt.sub}</div>
                  </div>
                ))}
              </div>
              {profileType==='individual'&&(
                <div style={{display:'flex',flexDirection:'column',gap:16}}>
                  <Field label="Full Name" value={name} onChange={setName} placeholder="Your full name"/>
                </div>
              )}
              {profileType==='firm'&&(
                <div style={{display:'flex',flexDirection:'column',gap:16}}>
                  <Field label="Company Name" value={companyName} onChange={setCompanyName} placeholder="Your firm name"/>
                  <Field label="GST Number" value={gst} onChange={setGst} placeholder="22AAAAA0000A1Z5"/>
                  <Field label="Contact Person Name" value={contactPerson} onChange={setContactPerson} placeholder="Owner or manager name"/>
                </div>
              )}
            </div>
          )}

          {step===3&&(
            <div>
              <h2 style={{marginBottom:6,fontFamily:'var(--fd)'}}>Professional Details</h2>
              <p style={{marginBottom:28,fontSize:'.9rem'}}>Tell homeowners about your expertise</p>
              <div style={{display:'flex',flexDirection:'column',gap:16}}>
                <div>
                  <label style={labelStyle}>I am a *</label>
                  <div style={{display:'flex',gap:10}}>
                    {['Architect','Interior Designer','Both'].map(t=>(
                      <div key={t} onClick={()=>{setProType(t);setSpecialities(prev=>prev.filter(x=>specialitiesFor(t).includes(x)));setProjectTypes(prev=>prev.filter(x=>projectTypesFor(t).includes(x)));}} style={{flex:1,padding:'10px 8px',border:`2px solid ${proType===t?'var(--t)':'var(--borderl)'}`,borderRadius:10,cursor:'pointer',textAlign:'center',fontSize:'.82rem',fontWeight:600,background:proType===t?'var(--tpp)':'#fff',color:proType===t?'var(--t)':'var(--tm)'}}>
                        {t}
                      </div>
                    ))}
                  </div>
                </div>
                <SelectField label="Years of Experience *" value={experience} onChange={setExperience} options={['< 1 year','1-3 years','3-5 years','5-10 years','10-15 years','15+ years']}/>
                <SelectField label="Projects Completed" value={projectsCompleted} onChange={setProjectsCompleted} options={['< 10','10-25','25-50','50-100','100-200','200+']}/>
                <SelectField label="Average Project Duration" value={avgCompletionTime} onChange={setAvgCompletionTime} options={['< 1 month','1-3 months','3-6 months','6-12 months','1-2 years','2+ years']}/>
                <SelectField label="Minimum Project Budget *" value={minBudget} onChange={setMinBudget} options={['₹1-5 Lakhs','₹5-10 Lakhs','₹10-25 Lakhs','₹25-50 Lakhs','₹50 Lakhs+']}/>
              </div>
            </div>
          )}

          {step===4&&(
            <div>
              <h2 style={{marginBottom:6,fontFamily:'var(--fd)'}}>Location & Coverage</h2>
              <p style={{marginBottom:28,fontSize:'.9rem'}}>Where do you take projects?</p>
              <div style={{display:'flex',flexDirection:'column',gap:20}}>
                <SelectField label="Primary City *" value={primaryCity} onChange={setPrimaryCity} options={CITIES} placeholder="Select your main city"/>
                <div>
                  <label style={labelStyle}>Other cities you serve</label>
                  <div style={{display:'flex',flexWrap:'wrap',gap:8,marginTop:8}}>
                    {CITIES.filter(c=>c!==primaryCity).map(city=>(
                      <div key={city} onClick={()=>toggleOtherCity(city)} style={{padding:'6px 14px',borderRadius:50,border:`1.5px solid ${otherCities.includes(city)?'var(--t)':'var(--borderl)'}`,background:otherCities.includes(city)?'var(--tpp)':'#fff',color:otherCities.includes(city)?'var(--t)':'var(--tm)',fontSize:'.8rem',fontWeight:500,cursor:'pointer'}}>
                        {city}
                      </div>
                    ))}
                  </div>
                </div>
                <div style={{display:'flex',alignItems:'center',gap:12,padding:'14px 16px',border:`2px solid ${panIndia?'var(--t)':'var(--borderl)'}`,borderRadius:12,background:panIndia?'var(--tpp)':'#fff'}}>
                  <ToggleSwitch checked={panIndia} onChange={setPanIndia} label="I take Pan-India projects" />
                  <div>
                    <div style={{fontWeight:600,color:'var(--b)',fontSize:'.9rem'}}>I take Pan-India projects</div>
                    <div style={{fontSize:'.78rem',color:'var(--tlt)'}}>Remote consultations across India</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {step===5&&(
            <div>
              <h2 style={{marginBottom:6,fontFamily:'var(--fd)'}}>Your Specialities</h2>
              <p style={{marginBottom:20,fontSize:'.9rem'}}>
                {proType==='Architect'
                  ? 'Architecture specialities homeowners can find you by. Tap to select — your picks appear in the bar below.'
                  : proType==='Interior Designer'
                  ? 'Interior design specialities homeowners can find you by. Tap to select — your picks appear in the bar below.'
                  : 'Tap your specialities — your picks appear in the bar below.'}
              </p>
              <div style={{display:'flex',flexDirection:'column',gap:24}}>
                <div>
                  <label style={labelStyle}>Selected ({specialities.length + styles.length + projectTypes.length})</label>
                  <SelectedBar
                    items={[...specialities, ...styles, ...projectTypes]}
                    onRemove={(item)=>{setSpecialities(prev=>prev.filter(x=>x!==item));setStyles(prev=>prev.filter(x=>x!==item));setProjectTypes(prev=>prev.filter(x=>x!==item));}}
                    emptyText="Nothing selected yet — tap an option below and it will pop up here."
                  />
                </div>
                <div>
                  <label style={labelStyle}>{proType==='Interior Designer' ? 'Interior design specialities *' : proType==='Architect' ? 'Architecture specialities *' : 'Specialities *'}</label>
                  <div style={{display:'flex',flexWrap:'wrap',gap:8,marginTop:8}}>
                    {specialitiesFor(proType).map(s=>(
                      <Chip key={s} label={s} selected={specialities.includes(s)} onClick={()=>toggleSpeciality(s)}/>
                    ))}
                  </div>
                  <div style={{marginTop:12}}>
                    <label style={{...labelStyle,fontWeight:400,color:'var(--tlt)'}}>Other speciality (optional)</label>
                    <input value={otherStyle} onChange={e=>setOtherStyle(e.target.value)} placeholder={proType==='Architect' ? 'e.g. Parametric design, Modular construction...' : 'e.g. Japandi, Wabi-Sabi, Smart-home interiors...'} style={inputStyle}/>
                  </div>
                </div>
                <div>
                  <label style={labelStyle}>Project Types *</label>
                  <div style={{display:'flex',flexWrap:'wrap',gap:8,marginTop:8}}>
                    {projectTypesFor(proType).map(t=>(
                      <Chip key={t} label={t} selected={projectTypes.includes(t)} onClick={()=>toggleProjectType(t)}/>
                    ))}
                  </div>
                  <div style={{marginTop:12}}>
                    <label style={{...labelStyle,fontWeight:400,color:'var(--tlt)'}}>Other project type (optional)</label>
                    <input value={otherProjectType} onChange={e=>setOtherProjectType(e.target.value)} placeholder="e.g. Heritage restoration, Co-working..." style={inputStyle}/>
                  </div>
                </div>
                <div>
                  <label style={labelStyle}>Design Styles (optional)</label>
                  <div style={{display:'flex',flexWrap:'wrap',gap:8,marginTop:8}}>
                    {STYLES.map(s=>(
                      <Chip key={s} label={s} selected={styles.includes(s)} onClick={()=>toggleStyle(s)}/>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {step===6&&(
            <div>
              <h2 style={{marginBottom:6,fontFamily:'var(--fd)'}}>Portfolio & Bio</h2>
              <p style={{marginBottom:28,fontSize:'.9rem'}}>Show homeowners your best work</p>
              <div style={{display:'flex',flexDirection:'column',gap:16}}>
                <div>
                  <label style={labelStyle}>Bio</label>
                  <textarea value={bio} onChange={e=>setBio(e.target.value)} placeholder="Tell homeowners about yourself..." style={{...inputStyle,height:100,resize:'vertical'}}/>
                </div>
                <Field label="Instagram Handle" value={instagram} onChange={setInstagram} placeholder="@yourhandle"/>
                <Field label="Website (optional)" value={website} onChange={setWebsite} placeholder="https://yourwebsite.com"/>
                <Field label="Google Business Link (optional)" value={googleBusiness} onChange={setGoogleBusiness} placeholder="https://g.page/..."/>
              </div>
            </div>
          )}

          {step===7&&(
            <div>
              <h2 style={{marginBottom:6,fontFamily:'var(--fd)'}}>Start Free on Starter</h2>
              <p style={{marginBottom:20,fontSize:'.9rem'}}>Every professional starts with a <strong>90-day free trial on the Starter plan</strong> — no payment at signup. After signup, set up autopay (UPI or card) from your dashboard: ₹0 during the trial, first charge after 90 days at Starter ₹499/mo unless you upgrade, and you can cancel anytime before that to pay nothing. Below, pick the plan you would like after the trial; Growth and Pro are paid upgrades. Your listings stay visible the whole time your trial or plan is active.</p>

              <div style={{background:'linear-gradient(135deg,#6B7F5E,#4A6040)',borderRadius:12,padding:'14px 20px',marginBottom:20,display:'flex',alignItems:'center',gap:12}}>
                <span style={{fontSize:'1.5rem'}}></span>
                <div>
                  <div style={{color:'#fff',fontWeight:700,fontSize:'.9rem'}}>Free trial: Starter plan for 3 months</div>
                  <div style={{color:'rgba(255,255,255,.8)',fontSize:'.78rem'}}>Set up autopay — 90 days free, cancel anytime. We remind you 7, 3 and 1 days before the first charge — no commission on projects you close.</div>
                </div>
              </div>

              {/* Billing toggle */}
              <div style={{display:'flex',justifyContent:'center',marginBottom:18}}>
                <div style={{display:'inline-flex',background:'var(--c)',borderRadius:50,padding:4,border:'1.5px solid var(--borderl)'}}>
                  <div onClick={()=>setBilling('monthly')} style={{padding:'8px 18px',borderRadius:50,cursor:'pointer',fontSize:'.82rem',fontWeight:600,background:billing==='monthly'?'var(--t)':'transparent',color:billing==='monthly'?'#fff':'var(--tlt)',transition:'all .2s'}}>
                    Monthly
                  </div>
                  <div onClick={()=>setBilling('annual')} style={{padding:'8px 18px',borderRadius:50,cursor:'pointer',fontSize:'.82rem',fontWeight:600,background:billing==='annual'?'var(--t)':'transparent',color:billing==='annual'?'#fff':'var(--tlt)',transition:'all .2s',display:'flex',alignItems:'center',gap:6}}>
                    Annual <span style={{fontSize:'.65rem',background:billing==='annual'?'rgba(255,255,255,.22)':'var(--sage)',color:'#fff',padding:'2px 7px',borderRadius:50,fontWeight:700}}>Save 2 months</span>
                  </div>
                </div>
              </div>

              <div style={{display:'flex',flexDirection:'column',gap:12}}>
                {PLANS.map(plan=>{
                  const displayPrice = billing==='annual' ? plan.annualMonthly : plan.monthly;
                  return (
                  <div key={plan.id} onClick={()=>setSelectedPlan(plan.id)} style={{border:`2px solid ${selectedPlan===plan.id?plan.color:'var(--borderl)'}`,borderRadius:16,padding:'18px 20px',cursor:'pointer',background:selectedPlan===plan.id?`${plan.color}10`:'#fff',position:'relative'}}>
                    
                    <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:12}}>
                      <div>
                        <div style={{fontWeight:700,color:'var(--b)',fontSize:'1.05rem',marginBottom:2,display:'flex',alignItems:'center',gap:8,flexWrap:'wrap'}}>
                          {plan.name}
                          <span style={{fontSize:'.62rem',fontWeight:800,letterSpacing:'.5px',textTransform:'uppercase',padding:'3px 8px',borderRadius:50,background:plan.id==='starter'?'#6B7F5E':'var(--c)',color:plan.id==='starter'?'#fff':'var(--tlt)',border:plan.id==='starter'?'none':'1px solid var(--borderl)'}}>
                            {plan.id==='starter'?'Free trial starts here':'Paid upgrade after trial'}
                          </span>
                        </div>
                        <div style={{fontSize:'.78rem',color:'var(--tlt)'}}>{plan.listings} listings · Always visible while active</div>
                      </div>
                      <div style={{textAlign:'right'}}>
                        <div style={{fontWeight:800,color:plan.color,fontSize:'1.4rem',lineHeight:1}}>₹{Math.round(displayPrice).toLocaleString('en-IN')}<span style={{fontSize:'.72rem',fontWeight:500,color:'var(--tlt)'}}>/mo</span></div>
                        {billing==='annual' && <div style={{fontSize:'.66rem',color:'var(--sage)',fontWeight:700,marginTop:3}}>₹{plan.annual.toLocaleString('en-IN')}/yr · billed yearly</div>}
                      </div>
                    </div>
                    <div className="signup-plan-features" style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'5px 12px',paddingTop:10,borderTop:'1px solid var(--borderl)'}}>
                      {plan.features.map((f,i)=>(
                        <div key={i} style={{fontSize:'.74rem',color:'var(--tm)',display:'flex',alignItems:'flex-start',gap:5}}>
                          <span aria-hidden="true" style={{color:plan.color,fontWeight:700,flexShrink:0}}>—</span>
                          <span>{f}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  );
                })}
              </div>
            </div>
          )}

          <div style={{display:'flex',gap:12,marginTop:32}}>
            {step>1&&<button onClick={()=>setStep(s=>s-1)} style={{flex:1,padding:'14px',border:'2px solid var(--borderl)',borderRadius:12,background:'#fff',color:'var(--tm)',fontWeight:600,cursor:'pointer',fontSize:'.9rem'}}>Back</button>}
            {step<7
              ?<SubmitButton
                  onClick={nextStep}
                  state={continueOk?'success':'idle'}
                  idleLabel="Continue"
                  successLabel="Looks good"
                  disabled={!!stepError()}
                  disabledReason={stepError()}
                  style={{flex:2,padding:'14px',border:'none',borderRadius:12,background:'var(--t)',color:'#fff',fontWeight:700,cursor:'pointer',fontSize:'.95rem',boxShadow:'0 6px 20px rgba(196,98,45,.3)',opacity:stepError() ? .55 : 1}}
                />
              :<SubmitButton
                  onClick={submit}
                  state={finalOk?'success':busy?'busy':'idle'}
                  idleLabel={existingUser?'Upgrade Account & Start Free Starter Trial':'Create Account & Start Free Starter Trial'}
                  busyLabel="Setting up..."
                  successLabel="Account ready"
                  style={{flex:2,padding:'14px',border:'none',borderRadius:12,background:'var(--t)',color:'#fff',fontWeight:700,cursor:'pointer',fontSize:'.95rem'}}
                />
            }
          </div>
          {step<7&&stepError()&&<p className="mi-hint">{stepError()} to continue.</p>}
          {step===1&&!existingUser&&<p style={{textAlign:'center',marginTop:20,fontSize:'.82rem',color:'var(--tlt)'}}>Already have an account? <span onClick={()=>router.push('/auth')} style={{color:'var(--t)',fontWeight:600,cursor:'pointer'}}>Sign in</span></p>}
        </div>
      </div>
    </div>
  );
}

export default function ProSignup(){
  return (
    <Suspense fallback={<div style={{minHeight:'100vh',background:'var(--c)'}}/>}>
      <ProSignupForm/>
    </Suspense>
  );
}

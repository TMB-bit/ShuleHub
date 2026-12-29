import AuthShell from './components/auth/AuthShell'
import CampusRegisterWizard from './components/auth/CampusRegisterWizard'
import CampusCompleteForm from './components/auth/CampusCompleteForm'
import { useCallback, useEffect, useMemo, useState } from 'react'
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { FormEvent, ReactNode } from 'react'
import { Activity, ArrowUpRight, BookOpen, Building2, Check, ChevronDown, GraduationCap, LayoutDashboard, LogOut, Menu, Plus, Search, Settings, ShieldCheck, School, Users, UserPlus, X } from 'lucide-react'
import { supabase, isSupabaseConfigured } from './lib/supabase'
import Overview from './Overview'
import SchoolProfile from './SchoolProfile'
import SubjectsManager from './SubjectsManager'
import './App.css'
import './styles/registration.css'
import './styles/auth.css'
import './styles/dashboard.css'

type R = Record<string, any>
type Page = 'dashboard'|'sites'|'branches'|'students'|'teachers'|'classes'|'subjects'|'attendance'|'exams'|'results'|'timetable'|'team'|'settings'
const nav:{id:Page;label:string;icon:ReactNode;group:string}[]=[
{id:'dashboard',label:'Muhtasari',icon:<LayoutDashboard size={18}/>,group:'KUU'},
{id:'sites',label:'Tovuti ya shule',icon:<ArrowUpRight size={18}/>,group:'KUU'},
{id:'branches',label:'Kampasi na matawi',icon:<Building2 size={18}/>,group:'SHULE'},
{id:'subjects',label:'Masomo ya shule',icon:<BookOpen size={18}/>,group:'SHULE'},
{id:'team',label:'Akaunti za Secretary',icon:<UserPlus size={18}/>,group:'MFUMO'},
{id:'settings',label:'Taarifa za shule',icon:<Settings size={18}/>,group:'MFUMO'}]
const title:Record<Page,string>={dashboard:'Muhtasari',sites:'Tovuti ya shule',branches:'Kampasi na matawi',students:'Wanafunzi',teachers:'Walimu',classes:'Madarasa',subjects:'Masomo',attendance:'Mahudhurio',exams:'Mitihani',results:'Matokeo ya mitihani',timetable:'Ratiba ya masomo',team:'Akaunti za Secretary',settings:'Taarifa za shule'}
const slug=(s:string)=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
const baseSlug=(s:string)=>slug(s).replace(/(?:-(?:primary|secondary|advanced|high|school|schools|o-level|a-level|ordinary-level))+$/g,'')||slug(s)
const levelNames:Record<string,string>={primary:'Primary',secondary:'Secondary / O-Level',advanced:'Advanced / A-Level'}
const schoolSiteUrl=(schoolSlug:string)=>`https://${schoolSlug}.shulehub.us.ci`
const date=(s?:string)=>s?new Date(s).toLocaleDateString('sw-TZ',{day:'numeric',month:'short',year:'numeric'}):'—'
const isStrongPassword=(value:string)=>value.length>=8
const passwordRule='Password iwe na angalau herufi 8.'
const secretaryErrorMessage=async(error:unknown)=>{const e=error as {message?:string;context?:Response};try{if(e.context){const response=e.context.clone();const body=await response.json();if(typeof body?.error==='string')return body.error}}catch{/* Keep the native error message as fallback. */}return e.message||'Hitilafu imetokea. Tafadhali jaribu tena.'}

export default function App(){
 const [session,setSession]=useState<any>(null),[loading,setLoading]=useState(true),[profile,setProfile]=useState<R|null>(null)
 const [mfaRequired,setMfaRequired]=useState(false),[mfaFactorId,setMfaFactorId]=useState(''),[mfaCode,setMfaCode]=useState('')
 const [members,setMembers]=useState<R[]>([]),[school,setSchool]=useState<R|null>(null),[branches,setBranches]=useState<R[]>([]),[branchId,setBranchId]=useState('')
 const [page,setPage]=useState<Page>('dashboard'),[mobile,setMobile]=useState(false),[busy,setBusy]=useState(false)
 const [error,setError]=useState(''),[notice,setNotice]=useState(''),[rows,setRows]=useState<R[]>([]),[search,setSearch]=useState('')
 const [modal,setModal]=useState(false),[form,setForm]=useState<R>({}),[register,setRegister]=useState(false),[completeProfile,setCompleteProfile]=useState(false)
 const [passwordRecovery,setPasswordRecovery]=useState(false),[newPassword,setNewPassword]=useState(''),[confirmNewPassword,setConfirmNewPassword]=useState('')
 const [authLinkError,setAuthLinkError]=useState('')
 const [schoolForm,setSchoolForm]=useState({name:'',slug:'',type:'group',ownership:'government',levels:[] as string[],logo:null as File|null,country:'Tanzania',region:'',district:'',address:'',phone:'',email:''})
 const [schoolLevels,setSchoolLevels]=useState<string[]>([])
 const [secretaryForm,setSecretaryForm]=useState({display_name:'',username:'',password:'',branch:'',role:'secretary',teacher_id:''}),[secretaryAccounts,setSecretaryAccounts]=useState<R[]>([]),[editingSecretary,setEditingSecretary]=useState(''),[staffTeachers,setStaffTeachers]=useState<R[]>([])
 const [switchOpen,setSwitchOpen]=useState(false),[schoolList,setSchoolList]=useState<R[]>([])
 const role=members.find(m=>m.school_id===school?.id)?.role??'no_access',canManage=role==='school_owner'||role==='secretary'
 const flash=(s:string)=>{setNotice(s);window.setTimeout(()=>setNotice(''),4000)}
 const load=useCallback(async(uid:string)=>{
  const [p,m]=await Promise.all([supabase.from('profiles').select('*').eq('id',uid).maybeSingle(),supabase.from('memberships').select('*,schools(*)').eq('user_id',uid).eq('status','active')])
  if(m.error)throw m.error
  setProfile(p.data);setMembers(m.data??[])
  const list=Array.from(new Map((m.data??[]).map((x:R)=>[x.school_id,x.schools])).values()).filter(Boolean) as R[]
  setSchoolList(list)
  if(list.length){const preferredId=localStorage.getItem('shulehub_active_school_id');const s=list.find(x=>x.id===preferredId)??list[0];localStorage.setItem('shulehub_active_school_id',s.id);setSchool(s);const b=await supabase.from('branches').select('*').eq('school_id',s.id).order('created_at');if(b.error)throw b.error;setBranches(b.data??[]);const preferredBranch=localStorage.getItem('shulehub_active_branch_id:'+s.id);const selectedBranch=b.data?.find((x:R)=>x.id===preferredBranch)?.id??b.data?.[0]?.id??'';setBranchId(selectedBranch);const levels=await supabase.from('branch_levels').select('level').eq('school_id',s.id);if(levels.error)throw levels.error;const lv=[...new Set((levels.data??[]).map((x:R)=>x.level))];setSchoolLevels(lv);setRegister(false);const needComplete=(lv.includes('primary')&&!s.reg_primary)||(lv.includes('secondary')&&!s.reg_secondary)||(lv.includes('advanced')&&!s.reg_advanced)||!s.contact_phone||!s.postal_address;setCompleteProfile(needComplete)}
  else{localStorage.removeItem('shulehub_active_school_id');setSchool(null);setBranches([]);setBranchId('');setSchoolLevels([]);setRegister(true)}
 },[])
 const authenticateSession=useCallback(async(s:any)=>{const {data,error:e}=await supabase.auth.mfa.getAuthenticatorAssuranceLevel();if(e)throw e;if(data.currentLevel!==data.nextLevel){const {data:factors,error:factorError}=await supabase.auth.mfa.listFactors();if(factorError)throw factorError;const factor=factors.totp.find((item:any)=>item.status==='verified');if(!factor)throw new Error('Akaunti inahitaji MFA lakini hakuna TOTP iliyothibitishwa. Wasiliana na msimamizi.');setMfaFactorId(factor.id);setMfaRequired(true);return}setMfaRequired(false);setMfaFactorId('');await load(s.user.id)},[load])
 const verifyMfa=async(e:FormEvent)=>{e.preventDefault();if(!/^\d{6}$/.test(mfaCode)){setError('Weka namba 6 za uthibitisho kutoka Authenticator.');return}setBusy(true);setError('');try{const {error:e}=await supabase.auth.mfa.challengeAndVerify({factorId:mfaFactorId,code:mfaCode});if(e)throw e;setMfaRequired(false);setMfaCode('');if(session)await load(session.user.id)}catch(e){setError(e instanceof Error?e.message:'MFA imeshindikana. Jaribu tena.')}finally{setBusy(false)}}
 useEffect(()=>{
  let live=true
  if(!isSupabaseConfigured){queueMicrotask(()=>setLoading(false));return}
  const {data:{subscription}}=supabase.auth.onAuthStateChange((event,s)=>{
   if(!live)return
   if(event==='PASSWORD_RECOVERY'&&s){
    setSession(s)
    setPasswordRecovery(true)
    setRegister(false)
    setAuthLinkError('')
    setError('')
    return
   }
   if(s){
    setSession(s)
    window.setTimeout(()=>{void authenticateSession(s).catch(e=>setError(e.message||'Imeshindikana kuthibitisha session.'))},0)
    if(event==='SIGNED_IN'){
     window.setTimeout(()=>{void supabase.functions.invoke('send-welcome-email').then(({error})=>{if(error)console.warn('Welcome email:',error.message)})},0)
    }
   }else{
    setPasswordRecovery(false)
    setMfaRequired(false)
    setMfaFactorId('')
    setSchool(null)
    setBranches([])
    setMembers([])
    setRegister(false)
   }
  })
  const initializeAuth=async()=>{
   try{
    const {data,error:sessionError}=await supabase.auth.getSession()
    if(!live)return
    if(sessionError)throw sessionError
    const path=window.location.pathname.replace(/\/+$/,'')||'/'
    const query=new URLSearchParams(window.location.search)
    const hash=new URLSearchParams(window.location.hash.replace(/^#/,''))
    const authError=query.get('error_description')||hash.get('error_description')
    setSession(data.session)
    if(authError){
     setAuthLinkError(authError)
    }else if(path==='/auth/reset-password'||query.get('type')==='recovery'||hash.get('type')==='recovery'){
     if(data.session){
      setPasswordRecovery(true)
      setRegister(false)
     }else{
      setAuthLinkError('Kiungo cha kuweka password mpya hakijathibitishwa au kimeisha muda. Omba kiungo kipya kisha kifungue tena.')
     }
    }else if(path==='/auth/callback'){
     if(data.session){
      history.replaceState({},'','/')
      await authenticateSession(data.session)
     }else{
      setAuthLinkError('Kiungo cha uthibitisho hakijakamilika. Omba email mpya ya uthibitisho kisha ujaribu tena.')
     }
    }
   }catch(err){
    if(live)setAuthLinkError(err instanceof Error?err.message:'Imeshindikana kuthibitisha kiungo. Tafadhali omba kingine.')
   }finally{
    if(live)setLoading(false)
   }
  }
  void initializeAuth()
  return()=>{live=false;subscription.unsubscribe()}
 },[authenticateSession])
 const refresh=useCallback(async()=>{
  if(page==='subjects'){setRows([]);return}
  if(!school||!branchId||page==='sites'){setRows([]);return}
  const table:Record<Page,string>={dashboard:'students',sites:'school_domains',branches:'branches',students:'students',teachers:'teachers',classes:'classes',subjects:'subjects',attendance:'attendance',exams:'exams',results:'exam_results',timetable:'timetable_entries',team:'memberships',settings:'profiles'}
  if(page==='settings'){setRows(profile?[profile]:[]);return}
  let q=supabase.from(table[page]).select('*')
  if(page==='branches')q=q.eq('school_id',school.id)
  else if(page==='team')q=q.eq('school_id',school.id).eq('role','secretary')
  else q=q.eq('branch_id',branchId)
  q=q.order('created_at',{ascending:false}).limit(200)
  const {data,error:e}=await q;if(e){setError(e.message);return}setRows(data??[])
 },[school,branchId,page,profile])
 useEffect(()=>{if(session&&school&&branchId)queueMicrotask(()=>void refresh())},[session,school,branchId,page,refresh])
 const signIn=async()=>{setBusy(true);setError('');const {error:e}=await supabase.auth.signInWithOAuth({provider:'google',options:{redirectTo:window.location.origin,queryParams:{prompt:'select_account'}}});if(e){setError(e.message);setBusy(false)}}
 const emailAuth=async(email:string,password:string,createAccount:boolean,captchaToken:string)=>{setBusy(true);setError('');try{if(!captchaToken)throw new Error('Thibitisha CAPTCHA kwanza.');if(createAccount&&!isStrongPassword(password))throw new Error(passwordRule);if(createAccount){const {data,error:e}=await supabase.auth.signUp({email,password,options:{emailRedirectTo:(import.meta.env.VITE_SITE_URL||window.location.origin)+'/auth/callback',captchaToken}});if(e){if(/already registered|already exists|user exists/i.test(e.message)){throw new Error('Akaunti hii tayari ipo. Tafadhali ingia kwenye akaunti yako. Kama umesahau password, chagua “Umesahau password?” ili upokee email ya kuweka password mpya.')}throw e}if(data.user&&data.user.identities?.length===0)throw new Error('Akaunti hii tayari ipo. Tafadhali ingia kwenye akaunti yako. Kama umesahau password, chagua “Umesahau password?” ili upokee email ya kuweka password mpya.');if(data.session){await authenticateSession(data.session)}else{setError('Akaunti imetengenezwa. Tafadhali angalia email yako kuthibitisha akaunti, kisha ingia.')}}else{const {data,error:e}=await supabase.auth.signInWithPassword({email,password,options:{captchaToken}});if(e)throw e;if(data.session)await authenticateSession(data.session)}}catch(e){setError(e instanceof Error?e.message:'Imeshindikana. Tafadhali jaribu tena.')}finally{setBusy(false)}}
 const forgotPassword=async(email:string,captchaToken:string)=>{setBusy(true);setError('');try{if(!captchaToken)throw new Error('Thibitisha CAPTCHA kwanza.');const {error:e}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:(import.meta.env.VITE_SITE_URL||window.location.origin)+'/auth/reset-password',captchaToken});if(e)throw e;setError('Tumetuma kiungo cha kuweka password mpya kwenye email yako. Angalia Inbox na Spam.')}catch(e){setError(e instanceof Error?e.message:'Imeshindikana kutuma kiungo.')}finally{setBusy(false)}}

 const signOut=async()=>{await supabase.auth.signOut();setPage('dashboard')}
 const createSchool=async(data:Record<string,any>)=>{setBusy(true);setError('');try{
  const rootSlug=baseSlug(data.slug||data.name);
  if(!rootSlug)throw new Error('Anwani fupi ya shule haijakaa sawa.');
  if(data.logo&&data.logo.size>5*1024*1024)throw new Error('Logo lazima iwe na ukubwa chini ya 5 MB.');
  const campus=await supabase.rpc('create_campus_with_owner',{
    p_name:data.name,
    p_slug:rootSlug,
    p_levels:data.levels,
    p_country:data.country||'Tanzania',
    p_region:data.region||'',
    p_district:data.district||'',
    p_physical_address:data.address||'',
    p_contact_phone:data.phone||'',
    p_contact_email:data.email||'',
    p_logo_path:null,
  });
  if(campus.error)throw campus.error;
  await load(session.user.id);
  setSchoolLevels(data.levels);
  flash('Kampasi na '+data.levels.length+' ngazi za shule zimesajiliwa kikamilifu.')
 }catch(e){const message=(e as any)?.message||'Usajili umeshindikana.';setError(/duplicate key|schools_slug_key|unique constraint/i.test(message)?'Anwani hii tayari imetumika. Tafadhali chagua anwani nyingine.':message)}finally{setBusy(false)}}
 const completeCampus=async(data:any)=>{
  if(!school)return;
  setBusy(true);setError('');
  try{
   const {error:e}=await supabase.from('schools').update(data).eq('id',school.id);
   if(e)throw e;
   await load(session.user.id);
   setCompleteProfile(false);
   flash('Taarifa za shule zimekamilishwa.');
  }catch(e){setError((e as any)?.message||'Imeshindikana kuhifadhi.')}
  finally{setBusy(false)}
 }
 const newForm=()=>{setError('');const defaults:Record<string,R>={branches:{name:''},students:{student_number:'',first_name:'',last_name:'',gender:'unspecified',guardian_name:'',guardian_phone:''},teachers:{first_name:'',last_name:'',email:'',phone:'',employee_number:''},classes:{name:'',level:'secondary'},subjects:{name:'',code:'',level:'secondary'},attendance:{student_id:'',attendance_date:new Date().toISOString().slice(0,10),status:'present'},exams:{name:'',level:'secondary',term_name:'Muhula wa kwanza'},results:{exam_id:'',student_id:'',subject_id:'',marks:'',grade:'',remarks:''},timetable:{class_id:'',subject_id:'',day_of_week:'1',starts_at:'08:00',ends_at:'09:00',room:''}};setForm(defaults[page]??{});setModal(true)}
 const save=async(e:FormEvent)=>{e.preventDefault();if(!school||!branchId)return;setBusy(true);setError('');try{
  const table:Record<string,string>={branches:'branches',students:'students',teachers:'teachers',classes:'classes',subjects:'subjects',attendance:'attendance',exams:'exams',results:'exam_results',timetable:'timetable_entries'}
  let data:R={...form,school_id:school.id,branch_id:branchId}
  if(page==='branches')data={school_id:school.id,name:form.name,slug:slug(form.name),is_headquarters:false}
  if(page==='attendance')data.marked_by=session.user.id
  if(page==='results')data.entered_by=session.user.id
  const r=await supabase.from(table[page]).insert(data);if(r.error)throw r.error
  setModal(false);await refresh();flash('Taarifa imehifadhiwa.')
 }catch(e){setError(e instanceof Error?e.message:'Imeshindikana kuhifadhi.')}finally{setBusy(false)}}
 const remove=async(r:R)=>{if(!window.confirm('Una uhakika unataka kufuta taarifa hii?'))return;const t:Record<string,string>={branches:'branches',students:'students',teachers:'teachers',classes:'classes',subjects:'subjects',attendance:'attendance',exams:'exams',results:'exam_results',timetable:'timetable_entries'};const q=await supabase.from(t[page]).delete().eq('id',r.id);if(q.error)setError(q.error.message);else{await refresh();flash('Taarifa imefutwa.')}}
 const loadSecretaryAccounts=useCallback(async()=>{if(!school)return;const {data,error:e}=await supabase.functions.invoke('staff-auth',{body:{action:'list',school_id:school.id}});if(e)throw e;if(data?.error)throw new Error(data.error);setSecretaryAccounts(data?.accounts??[])},[school])
 useEffect(()=>{if(session&&school&&page==='team')queueMicrotask(()=>{void loadSecretaryAccounts().catch(async e=>setError(await secretaryErrorMessage(e)))})},[session,school,page,loadSecretaryAccounts])
 useEffect(()=>{if(session&&school&&page==='team'){supabase.from('teachers').select('id,first_name,last_name,employee_number').eq('school_id',school.id).eq('branch_id',branchId).eq('status','active').order('first_name').then(({data,error:e})=>{if(e)setError(e.message);else setStaffTeachers(data??[])})}},[session,school,branchId,page])
 const saveSecretary=async(e:FormEvent)=>{e.preventDefault();if(!school)return;setBusy(true);setError('');try{const {data,error:e}=await supabase.functions.invoke('staff-auth',{body:{action:'create',school_id:school.id,branch_id:secretaryForm.branch||branchId,display_name:secretaryForm.display_name,username:secretaryForm.username,password:secretaryForm.password,role:secretaryForm.role,teacher_id:secretaryForm.role==='teacher'?secretaryForm.teacher_id:null}});if(e)throw e;if(data?.error)throw new Error(data.error);setSecretaryForm({display_name:'',username:'',password:'',branch:branchId,role:'secretary',teacher_id:''});await loadSecretaryAccounts();flash('Akaunti ya mtumishi imetengenezwa kwa password.')}catch(e){setError(await secretaryErrorMessage(e))}finally{setBusy(false)}}
 const toggleStaffStatus=async(a:R)=>{if(!school)return;setBusy(true);setError('');const action=a.status==='active'?'disable':'enable';try{const {data,error:e}=await supabase.functions.invoke('staff-auth',{body:{action,school_id:school.id,staff_id:a.id}});if(e)throw e;if(data?.error)throw new Error(data.error);await loadSecretaryAccounts();flash(action==='disable'?'Akaunti ya mtumishi imesimamishwa.':'Akaunti ya mtumishi imewashwa tena.')}catch(e){setError(await secretaryErrorMessage(e))}finally{setBusy(false)}}
 const updateSecretaryPin=async(e:FormEvent)=>{e.preventDefault();if(!school||!editingSecretary)return;setBusy(true);setError('');try{const {data,error:e}=await supabase.functions.invoke('staff-auth',{body:{action:'reset',school_id:school.id,staff_id:editingSecretary,password:secretaryForm.password}});if(e)throw e;if(data?.error)throw new Error(data.error);setEditingSecretary('');setSecretaryForm({display_name:'',username:'',password:'',branch:branchId,role:'secretary',teacher_id:''});await loadSecretaryAccounts();flash('Password ya mtumishi imebadilishwa kikamilifu.')}catch(e){setError(e instanceof Error?e.message:'Imeshindikana kubadilisha password.')}finally{setBusy(false)}}
 const filtered=useMemo(()=>rows.filter(r=>JSON.stringify(r).toLowerCase().includes(search.toLowerCase())),[rows,search])
 const display=profile?.full_name||session?.user?.user_metadata?.full_name||session?.user?.email||'Mtumiaji',initials=display.split(' ').map((s:string)=>s[0]).slice(0,2).join('').toUpperCase()
 const go=(p:Page)=>{if(!(['dashboard','sites','branches','subjects','team','settings'] as Page[]).includes(p))return;setPage(p);setSearch('');setMobile(false);setModal(false)}
 if(loading)return <div className="sh-loading"><Brand/><span>Inapakia mfumo salama…</span></div>
 if(authLinkError)return <AuthShell language='sw' eyebrow='UTHIBITISHO WA AKAUNTI' title='Kiungo hakijakamilika' subtitle='Tunahitaji uthibitisho mpya ili kulinda akaunti yako.'><p className="sh-auth-alert sh-auth-alert--error">{authLinkError}</p><button type="button" className="sh-auth-btn sh-auth-btn--primary" onClick={()=>{setAuthLinkError('');setError('');history.replaceState({},'','/')}}>Rudi kwenye ukurasa wa kuingia</button></AuthShell>
 if(mfaRequired)return <div className="sh-auth-bg sh-core-auth"><form className="sh-register-card" onSubmit={verifyMfa}><Brand/><span className="sh-eyebrow">UTHIBITISHO WA ZIADA</span><h1>Thibitisha kuingia</h1><p>Weka namba 6 kutoka kwenye programu yako ya Authenticator ili kuendelea kwenye ShuleHub.</p><label>Namba ya uthibitisho<input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={mfaCode} onChange={e=>setMfaCode(e.target.value.replace(/\D/g,'').slice(0,6))} placeholder="000000"/></label>{error&&<div className="sh-alert error">{error}</div>}<button className="sh-primary full" disabled={busy||mfaCode.length!==6}>{busy?'Inathibitisha…':'Thibitisha na endelea'}</button><button type="button" className="sh-logout" onClick={signOut}>Ghairi na toka</button></form></div>
if(completeProfile&&school)return <AuthShell language='sw' eyebrow='KUKAMILISHA TAARIFA' title='Kamilisha taarifa za shule' subtitle='Hatua moja tu, kisha unaweza kuingia kwenye Dashboard.' wide><CampusCompleteForm schoolName={school.name} levels={schoolLevels} onSubmit={completeCampus} busy={busy} error={error}/></AuthShell>
 if(passwordRecovery)return <AuthShell language='sw' eyebrow='USALAMA WA AKAUNTI' title='Weka password mpya' subtitle='Tengeneza password mpya ili uendelee kutumia ShuleHub.'><form className="sh-auth-register" onSubmit={async(e)=>{e.preventDefault();setError('');if(newPassword.length<8){setError(passwordRule);return}if(newPassword!==confirmNewPassword){setError('Password hazifanani.');return}setBusy(true);try{const {error:e}=await supabase.auth.updateUser({password:newPassword});if(e)throw e;setPasswordRecovery(false);setRegister(false);setAuthLinkError('');setNewPassword('');setConfirmNewPassword('');history.replaceState({},'','/');flash('Password imebadilishwa kikamilifu. Sasa unaweza kuendelea.');if(session)await authenticateSession(session)}catch(err){setError(err instanceof Error?err.message:'Imeshindikana kubadilisha password.')}finally{setBusy(false)}}}><div className="sh-auth-field"><label htmlFor="new-password">Password mpya</label><input id="new-password" type="password" autoComplete="new-password" minLength={8} required value={newPassword} onChange={e=>setNewPassword(e.target.value)} placeholder="Weka password mpya"/></div><div className="sh-auth-field"><label htmlFor="confirm-new-password">Thibitisha password mpya</label><input id="confirm-new-password" type="password" autoComplete="new-password" minLength={8} required value={confirmNewPassword} onChange={e=>setConfirmNewPassword(e.target.value)} placeholder="Rudia password mpya"/></div>{error&&<div className="sh-auth-alert sh-auth-alert--error">{error}</div>}<button className="sh-auth-btn sh-auth-btn--primary" disabled={busy}>{busy?'Inahifadhi…':'Badilisha password'}</button></form></AuthShell>

 if(register)return <AuthShell language='sw' eyebrow='USAJILI WA KAMPASI' title='Sajili kampasi yako' subtitle='Hatua chache tu, kisha unaweza kuendelea.' wide><CampusRegisterWizard userEmail={session.user.email??''} form={schoolForm} setForm={setSchoolForm} baseSlug={baseSlug} onSubmit={createSchool} onSignOut={signOut} busy={busy} error={error}/></AuthShell>
 if(!session)return <Overview onSignIn={signIn} onEmailAuth={emailAuth} onForgotPassword={forgotPassword} busy={busy} error={error}/>
 if(role==='no_access')return <div className="sh-auth-bg sh-core-auth"><div className="sh-register-card"><Brand/><span className="sh-eyebrow">HAKUNA RUHUSA</span><h1>Akaunti haijaunganishwa na shule</h1><p>Omba mmiliki wa shule akutumie mwaliko au hakikisha membership yako iko active. Mfumo hautoi ruhusa ya mmiliki kwa chaguo-msingi.</p><button type="button" className="sh-logout" onClick={signOut}><LogOut size={15}/> Toka kwenye akaunti</button></div></div>
 if(role!=='school_owner')return <div className="sh-auth-bg sh-core-auth"><div className="sh-register-card"><Brand/><span className="sh-eyebrow">PORTAL SAHIHI</span><h1>{role==='secretary'?'Secretary Portal':'Teacher Portal'}</h1><p>ShuleHub kuu ni sehemu ya mmiliki wa shule. Akaunti yako inatumia portal yake maalumu.</p><a className="sh-primary full" href={role==='secretary'?'https://secretary.shulehub.us.ci':'https://teacher.shulehub.us.ci'}>Fungua portal yako <ArrowUpRight size={17}/></a><button type="button" className="sh-logout" onClick={signOut}><LogOut size={15}/> Toka kwenye akaunti</button></div></div>
 return <div className="sh-app sh-core-dashboard">
  {mobile&&<button className="sh-overlay" onClick={()=>setMobile(false)} aria-label="Funga menyu"/>}
  <aside className={'sh-sidebar '+(mobile?'open':'')}><div className="sh-brand-row"><Brand/><button className="sh-close" onClick={()=>setMobile(false)}><X/></button></div>
   <button className="sh-workspace" onClick={()=>setSwitchOpen(!switchOpen)}><span className="sh-school-icon"><School size={18}/></span><span><small>SHULE INAYOTUMIKA</small><b>{school?.name}</b></span><ChevronDown size={16}/></button>
   {switchOpen&&schoolList.length>0&&<div className="sh-school-switch">{schoolList.map(s=><button key={s.id} disabled={busy} aria-current={school?.id===s.id?'true':undefined} onClick={async()=>{setBusy(true);setError('');try{if(!members.some(m=>m.school_id===s.id&&m.status==='active'))throw new Error('Huna membership hai kwenye shule hii.');localStorage.setItem('shulehub_active_school_id',s.id);setSchool(s);const b=await supabase.from('branches').select('*').eq('school_id',s.id).order('created_at');if(b.error)throw b.error;setBranches(b.data??[]);const preferred=localStorage.getItem('shulehub_active_branch_id:'+s.id);const selected=b.data?.find((x:R)=>x.id===preferred)?.id??b.data?.[0]?.id??'';setBranchId(selected);const levels=await supabase.from('branch_levels').select('level').eq('school_id',s.id);if(levels.error)throw levels.error;setSchoolLevels([...new Set((levels.data??[]).map((x:R)=>x.level))]);setPage('dashboard');setRows([]);setSecretaryAccounts([]);setModal(false);setSwitchOpen(false)}catch(e){setError(e instanceof Error?e.message:'Imeshindikana kubadilisha shule.')}finally{setBusy(false)}}}>{s.name}{school?.id===s.id?' ✓':''}</button>)}</div>}
   <div className="sh-nav-scroll">{['KUU','SHULE','MASOMO','MFUMO'].map(g=><div className="sh-nav-group" key={g}><span>{g}</span>{nav.filter(n=>n.group===g&&(n.id!=='team'||role==='school_owner')).map(n=><button key={n.id} className={'sh-nav-item '+(page===n.id?'active':'')} onClick={()=>go(n.id)}>{n.icon}{n.label}{page===n.id&&<i/>}</button>)}</div>)}</div>
   <div className="sh-sidebar-bottom"><div className="sh-plan"><ShieldCheck size={18}/><div><b>Jaribio la miezi 6</b><small>ShuleHub workspace</small></div></div><div className="sh-user"><span className="sh-avatar">{initials}</span><span><b>{display}</b><small>{role.replace('_',' ')}</small></span><button onClick={signOut}><LogOut size={17}/></button></div></div>
  </aside>
  <main className="sh-main"><header className="sh-topbar"><div className="sh-top-left"><button className="sh-menu" onClick={()=>setMobile(true)}><Menu/></button><div><small>ShuleHub / {school?.name}</small><b>{title[page]}</b></div></div><div className="sh-top-right">{branches.length>1&&<label className="sh-branch-select"><Building2 size={16}/><select value={branchId} onChange={e=>{const id=e.target.value;setBranchId(id);if(school)localStorage.setItem('shulehub_active_branch_id:'+school.id,id);setRows([])}}>{branches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></label>}<span className="sh-top-avatar">{initials}</span></div></header>
   <div className="sh-content"><div className="sh-page-heading"><div><span className="sh-eyebrow">SCHOOL MANAGEMENT WORKSPACE</span><h1>{page==='dashboard'?'Karibu, '+display.split(' ')[0]:title[page]}</h1><p>{page==='dashboard'?'Muhtasari wa shughuli za shule yako.':'Simamia '+title[page].toLowerCase()+' za '+school?.name+'.'}</p></div>{(canManage||role==='teacher'&&['attendance','results'].includes(page))&&!['dashboard','team','settings','subjects'].includes(page)&&<button className="sh-primary" onClick={newForm}><Plus size={18}/> Ongeza taarifa</button>}</div>
   {error&&<div className="sh-alert error">{error}<button onClick={()=>setError('')}><X size={15}/></button></div>}{notice&&<div className="sh-alert success"><Check size={16}/>{notice}</div>}
   {page==='dashboard'?<>{school&&<SchoolSites school={school} levels={schoolLevels}/>}{school&&<Dashboard school={school} branches={branches} branchId={branchId} go={go}/>}</>:page==='subjects'?<SubjectsManager school={school as {id:string;name:string}} branchId={branchId}/>:page==='team'?<section className="sh-panel"><PanelTitle title="Akaunti za Watumishi" subtitle={"School code: "+(school?.slug||"—")+" · Tumia code hii pamoja na username na password kwenye Teacher/Secretary portal."}/><form className="sh-inline-form sh-secretary-form" onSubmit={editingSecretary?updateSecretaryPin:saveSecretary}>
<label>Aina ya mtumishi<select value={secretaryForm.role} disabled={!!editingSecretary} onChange={e=>setSecretaryForm({...secretaryForm,role:e.target.value,teacher_id:''})}><option value="secretary">Secretary</option><option value="teacher">Teacher</option></select></label>
<label>Jina la mtumishi<input required minLength={2} maxLength={120} value={secretaryForm.display_name} disabled={!!editingSecretary} onChange={e=>setSecretaryForm({...secretaryForm,display_name:e.target.value})} placeholder="Mfano: Asha Juma"/></label>
<label>Username ya kuingia<input required minLength={3} maxLength={40} pattern="[a-zA-Z0-9][a-zA-Z0-9._-]{2,39}" autoCapitalize="none" autoCorrect="off" value={secretaryForm.username} disabled={!!editingSecretary} onChange={e=>setSecretaryForm({...secretaryForm,username:e.target.value.toLowerCase()})} placeholder="Mfano: asha.juma"/><small>Username ni ya kipekee ndani ya shule hii.</small></label>
{secretaryForm.role==='teacher'&&!editingSecretary&&<label>Rekodi ya mwalimu<select required value={secretaryForm.teacher_id} onChange={e=>{const t=staffTeachers.find(x=>x.id===e.target.value);setSecretaryForm({...secretaryForm,teacher_id:e.target.value,display_name:t?[t.first_name,t.last_name].filter(Boolean).join(' '):secretaryForm.display_name})}}><option value="">Chagua mwalimu</option>{staffTeachers.map(t=><option key={t.id} value={t.id}>{t.first_name} {t.last_name} · {t.employee_number||'Bila namba'}</option>)}</select><small>Mwalimu lazima awe amesajiliwa kwenye orodha ya Walimu kwanza.</small></label>}
<label>Password mpya<input required pattern="(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).{10,64}" minLength={10} maxLength={64} type="password" autoComplete="new-password" value={secretaryForm.password} onChange={e=>setSecretaryForm({...secretaryForm,password:e.target.value.slice(0,64)})} placeholder="Weka password ya mtumishi"/><small>Herufi kubwa, herufi ndogo, namba na alama maalumu; angalau herufi 10.</small></label>
{!editingSecretary&&<label>Kampasi<select required value={secretaryForm.branch||branchId} onChange={e=>setSecretaryForm({...secretaryForm,branch:e.target.value})}>{branches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></label>}
<button className="sh-primary" disabled={busy||secretaryForm.password.length<10}>{busy?'Inahifadhi…':editingSecretary?'Badilisha password':'Tengeneza akaunti'}</button>
{editingSecretary&&<button type="button" className="sh-logout" onClick={()=>{setEditingSecretary('');setSecretaryForm({display_name:'',username:'',password:'',branch:branchId,role:'secretary',teacher_id:''})}}>Ghairi</button>}
</form>
<p className="sh-pin-note">Password ni ya kipekee kwa kila mtumishi. Mfumo huihifadhi kwa hashing; baada ya majaribio 5 yasiyo sahihi, kuingia hufungwa kwa muda. Mmiliki anaweza kubadilisha password au kusimamisha akaunti.</p>
{error&&<div className="sh-alert error">{error}</div>}
<div className="sh-secretary-list"><div className="sh-list-heading"><PanelTitle title="Watumishi wenye akaunti" subtitle={secretaryAccounts.length+' akaunti'}/></div>
{secretaryAccounts.length===0?<p className="sh-empty">Bado hakuna akaunti za watumishi zilizotengenezwa.</p>:secretaryAccounts.map(a=><article className="sh-secretary-row" key={a.id}><div><b>{a.display_name}</b><small>Username: {a.username||'—'} · {a.role==='teacher'?'Teacher':'Secretary'} · {a.branches?.name||'Kampasi'} · {a.status==='active'?'Akaunti iko hai':'Akaunti imesimamishwa'} · Imetengenezwa {date(a.created_at)}</small></div><div className="sh-row-actions"><button className="sh-delete" onClick={()=>{setEditingSecretary(a.id);setSecretaryForm({display_name:a.display_name,username:a.username||'',password:'',branch:a.branch_id,role:a.role,teacher_id:a.teacher_id||''})}}>Badili password</button><button className="sh-delete" disabled={busy} onClick={()=>void toggleStaffStatus(a)}>{a.status==='active'?'Simamisha':'Washa tena'}</button></div></article>)}</div></section>:page==='settings'?<SchoolProfile school={school!} role={role} branches={branches} refresh={()=>load(session.user.id)}/>:<section className="sh-panel"><div className="sh-list-heading"><PanelTitle title={title[page]} subtitle={filtered.length+' taarifa zimepatikana'}/><label className="sh-search"><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Tafuta taarifa…"/></label></div><DataTable page={page} rows={filtered} canManage={canManage} onDelete={remove}/>{modal&&<Modal title={formTitle(page)} onClose={()=>setModal(false)}><ResourceForm page={page} form={form} setForm={setForm} busy={busy} error={error} onSubmit={save}/></Modal>}</section>}
   <footer className="sh-footer"><span>© {new Date().getFullYear()} ShuleHub</span><span>Taarifa zinalindwa kwa ruhusa za kila shule.</span></footer></div>
  </main>
 </div>
}
function SchoolSites({school,levels}:{school:R|null;levels:string[]}){if(!school)return null;const [row,setRow]=useState<R|null>(null);useEffect(()=>{let live=true;const sync=async()=>{const first=await supabase.from('school_domains').select('hostname,status').eq('school_id',school.id).maybeSingle();if(!live)return;setRow(first.data??null);const latest=await supabase.from('school_domains').select('hostname,status').eq('school_id',school.id).maybeSingle();if(live)setRow(latest.data??null)};void sync();return()=>{live=false}},[school.id]);if(!levels.length)return null;const hostname=schoolSiteUrl(school.slug).replace('https://','');const state=row?.status==='configured'?'ok':'pending';const stateText=row?.status==='configured'?'Tovuti imesanidiwa':'Tovuti inaandaliwa moja kwa moja';return <section className="sh-panel sh-sites-panel"><div className="sh-panel-title"><h2>Website ya kampasi</h2><p>Shule zote za kampasi zinatumia anwani moja.</p></div><a className="sh-site-link" href={schoolSiteUrl(school.slug)} target="_blank" rel="noreferrer"><span><b>{school.name}</b><small>{hostname}</small><em className={'sh-site-state '+state}>{stateText}</em></span><ArrowUpRight size={17}/></a><div className="sh-site-grid">{levels.map(level=><a key={level} className="sh-site-link" href={`${schoolSiteUrl(school.slug)}/${level}`} target="_blank" rel="noreferrer"><span><b>{levelNames[level]||level}</b><small>{hostname}/{level}</small></span><ArrowUpRight size={16}/></a>)}</div></section>}
function Brand(){return <div className="sh-brand"><span><GraduationCap size={23}/></span><b>Shule<span>Hub</span></b></div>}
function PanelTitle({title,subtitle}:{title:string;subtitle:string}){return <div className="sh-panel-title"><h2>{title}</h2><p>{subtitle}</p></div>}
function Dashboard({school,branches,branchId,go}:{school:R;branches:R[];branchId:string;go:(p:Page)=>void}){
 const [stats,setStats]=useState([0,0,0,0]);
 useEffect(()=>{let live=true;const load=async()=>{
  const [levels,subjects,secretaries]=await Promise.all([
   supabase.from('branch_levels').select('id',{count:'exact',head:true}).eq('school_id',school.id),
   supabase.from('subjects').select('id',{count:'exact',head:true}).eq('school_id',school.id).eq('is_offered',true),
   supabase.from('memberships').select('id',{count:'exact',head:true}).eq('school_id',school.id).eq('role','secretary').eq('status','active')
  ]);
  if(live)setStats([branches.length,levels.count??0,subjects.count??0,secretaries.count??0]);
 };void load();return()=>{live=false}},[school.id,branches.length,branchId]);
 const cards=[
  {label:'Kampasi',value:stats[0],icon:<Building2/>,tone:'blue'},
  {label:'Ngazi za elimu',value:stats[1],icon:<GraduationCap/>,tone:'green'},
  {label:'Masomo yaliyochaguliwa',value:stats[2],icon:<BookOpen/>,tone:'purple'},
  {label:'Akaunti za Secretary',value:stats[3],icon:<Users/>,tone:'orange'}
 ];
 return <>
  <div className="sh-stats">{cards.map(x=><div className="sh-stat" key={x.label}><span className={'sh-stat-icon '+x.tone}>{x.icon}</span><small>{x.label}</small><strong>{x.value}</strong><em>Hali ya shule yako</em></div>)}</div>
  <div className="sh-dashboard-grid sh-owner-dashboard-grid">
   <section className="sh-panel"><PanelTitle title="Usimamizi wa shule yako" subtitle="Sehemu kuu za mmiliki wa shule."/>
    <div className="sh-owner-actions">
     <button onClick={()=>go('settings')}><Settings/><span><b>Taarifa za shule</b><small>Jaza dira, dhamira, mawasiliano na historia.</small></span><ArrowUpRight/></button>
     <button onClick={()=>go('subjects')}><BookOpen/><span><b>Masomo ya shule</b><small>Chagua masomo yanayofundishwa kwa kila ngazi.</small></span><ArrowUpRight/></button>
     <button onClick={()=>go('branches')}><Building2/><span><b>Kampasi na ngazi</b><small>Simamia matawi na ngazi za elimu.</small></span><ArrowUpRight/></button>
     <button onClick={()=>go('sites')}><ArrowUpRight/><span><b>Tovuti ya shule</b><small>Angalia anwani na hali ya tovuti yako.</small></span><ArrowUpRight/></button>
     <button onClick={()=>go('team')}><UserPlus/><span><b>Akaunti za Secretary</b><small>Alika na simamia wasaidizi wa shule.</small></span><ArrowUpRight/></button>
    </div>
   </section>
   <div className="sh-side-stack"><section className="sh-trial"><div><ShieldCheck size={20}/> SHULEHUB</div><h3>{school.name}</h3><p>Usimamizi wa shule, taarifa za umma na mipangilio ya mmiliki katika sehemu moja.</p><small>{branches.length} kampasi · {school.status==='trial'?'Jaribio la bure':school.status}</small></section></div>
  </div>
 </>
}
function formTitle(p:Page){const x:Partial<Record<Page,string>>={branches:'Ongeza kampasi',students:'Sajili mwanafunzi',teachers:'Sajili mwalimu',classes:'Ongeza darasa',subjects:'Ongeza somo',attendance:'Rekodi mahudhurio',exams:'Ongeza mtihani',results:'Ingiza matokeo',timetable:'Panga kipindi'};return x[p]??'Ongeza taarifa'}
function DataTable({page,rows,canManage,onDelete}:{page:Page;rows:R[];canManage:boolean;onDelete?:(r:R)=>void}){const cols:Record<string,{k:string;l:string}[]>={branches:[{k:'name',l:'Jina la kampasi'},{k:'slug',l:'Anwani fupi'}],students:[{k:'student_number',l:'Namba'},{k:'first_name',l:'Jina'},{k:'last_name',l:'Jina la mwisho'},{k:'gender',l:'Jinsia'},{k:'guardian_phone',l:'Simu ya mlezi'},{k:'status',l:'Hali'}],teachers:[{k:'employee_number',l:'Namba ya ajira'},{k:'first_name',l:'Jina'},{k:'last_name',l:'Jina la mwisho'},{k:'email',l:'Email'},{k:'phone',l:'Simu'}],classes:[{k:'name',l:'Darasa'},{k:'level',l:'Ngazi'}],subjects:[{k:'name',l:'Somo'},{k:'code',l:'Msimbo'},{k:'level',l:'Ngazi'}],attendance:[{k:'attendance_date',l:'Tarehe'},{k:'student_id',l:'Mwanafunzi ID'},{k:'status',l:'Mahudhurio'}],exams:[{k:'name',l:'Mtihani'},{k:'level',l:'Ngazi'},{k:'term_name',l:'Muhula'},{k:'starts_on',l:'Tarehe'}],results:[{k:'exam_id',l:'Mtihani ID'},{k:'student_id',l:'Mwanafunzi ID'},{k:'subject_id',l:'Somo ID'},{k:'marks',l:'Alama'},{k:'grade',l:'Daraja'}],timetable:[{k:'day_of_week',l:'Siku'},{k:'starts_at',l:'Kuanzia'},{k:'ends_at',l:'Mpaka'},{k:'class_id',l:'Darasa ID'},{k:'subject_id',l:'Somo ID'}],team:[{k:'user_id',l:'User ID'},{k:'role',l:'Jukumu'},{k:'status',l:'Hali'}]};const c=cols[page]??[];if(!rows.length)return <div className="sh-empty compact"><span><Activity size={26}/></span><h3>Bado hakuna taarifa</h3><p>Taarifa utakazoongeza zitaonekana hapa.</p></div>;return <div className="sh-table-wrap"><table><thead><tr>{c.map(x=><th key={x.k}>{x.l}</th>)}{canManage&&<th>Vitendo</th>}</tr></thead><tbody>{rows.map(r=><tr key={r.id}>{c.map(x=><td key={x.k}>{['created_at','attendance_date','starts_on'].includes(x.k)?date(r[x.k]):String(r[x.k]??'—')}</td>)}{canManage&&<td><button className="sh-delete" onClick={()=>onDelete?.(r)}>Futa</button></td>}</tr>)}</tbody></table></div>}
function ResourceForm({page,form,setForm,busy,error,onSubmit}:{page:Page;form:R;setForm:(v:R)=>void;busy:boolean;error:string;onSubmit:(e:FormEvent)=>void}){const f=(k:string,l:string,t='text',opts?:[string,string][])=> <label key={k}>{l}{opts?<select required value={form[k]??''} onChange={e=>setForm({...form,[k]:e.target.value})}><option value="">Chagua…</option>{opts.map(([v,n])=><option key={v} value={v}>{n}</option>)}</select>:<input required={k!=='date_of_birth'&&k!=='middle_name'&&k!=='guardian_name'&&k!=='guardian_phone'&&k!=='phone'&&k!=='email'&&k!=='employee_number'&&k!=='code'&&k!=='room'} type={t} min={t==='number'?0:undefined} max={t==='number'?100:undefined} step={t==='number'?'0.01':undefined} value={form[k]??''} onChange={e=>setForm({...form,[k]:e.target.value})}/>}</label>;let fields:ReactNode[]=[];if(page==='branches')fields=[f('name','Jina la kampasi')];if(page==='students')fields=[f('student_number','Namba ya mwanafunzi'),f('first_name','Jina la kwanza'),f('middle_name','Jina la kati'),f('last_name','Jina la mwisho'),f('gender','Jinsia','text',[['male','Mwanaume'],['female','Mwanamke'],['unspecified','Haijatajwa']]),f('date_of_birth','Tarehe ya kuzaliwa','date'),f('guardian_name','Jina la mlezi'),f('guardian_phone','Simu ya mlezi','tel')];if(page==='teachers')fields=[f('first_name','Jina la kwanza'),f('last_name','Jina la mwisho'),f('employee_number','Namba ya ajira'),f('email','Email','email'),f('phone','Simu','tel')];if(page==='classes')fields=[f('name','Jina la darasa'),f('level','Ngazi','text',[['primary','Primary'],['secondary','Secondary'],['advanced','Advanced']])];if(page==='subjects')fields=[f('name','Jina la somo'),f('code','Msimbo'),f('level','Ngazi','text',[['primary','Primary'],['secondary','Secondary'],['advanced','Advanced']])];if(page==='attendance')fields=[f('student_id','Student ID'),f('class_id','Class ID'),f('attendance_date','Tarehe','date'),f('status','Hali','text',[['present','Yupo'],['absent','Hajafika'],['late','Amechelewa'],['excused','Ana ruhusa']]),f('remarks','Maelezo')];if(page==='results')fields=[f('exam_id','Exam ID'),f('student_id','Student ID'),f('subject_id','Subject ID'),f('marks','Alama','number'),f('grade','Daraja'),f('remarks','Maelezo')];if(page==='exams')fields=[f('name','Jina la mtihani'),f('level','Ngazi','text',[['primary','Primary'],['secondary','Secondary'],['advanced','Advanced']]),f('term_name','Muhula'),f('starts_on','Tarehe','date')];if(page==='timetable')fields=[f('class_id','Darasa ID'),f('subject_id','Somo ID'),f('day_of_week','Siku','text',[['1','Jumatatu'],['2','Jumanne'],['3','Jumatano'],['4','Alhamisi'],['5','Ijumaa'],['6','Jumamosi']]),f('starts_at','Muda wa kuanza','time'),f('ends_at','Muda wa kumaliza','time'),f('room','Chumba')];return <form onSubmit={onSubmit}><div className="sh-form-grid">{fields}</div>{error&&<div className="sh-alert error">{error}</div>}<div className="sh-modal-actions"><button type="button" className="sh-secondary" onClick={()=>setForm({})}>Futa fomu</button><button className="sh-primary" disabled={busy}>{busy?'Inahifadhi…':'Hifadhi taarifa'}</button></div></form>}
function Modal({title,children,onClose}:{title:string;children:ReactNode;onClose:()=>void}){return <div className="sh-modal-backdrop" onMouseDown={onClose}><div className="sh-modal" onMouseDown={e=>e.stopPropagation()}><div className="sh-modal-head"><h2>{title}</h2><button onClick={onClose}><X/></button></div>{children}</div></div>}


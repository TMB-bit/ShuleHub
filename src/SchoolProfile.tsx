import { useEffect, useState } from 'react'
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { FormEvent } from 'react'
import { supabase, schoolLogoUrl } from './lib/supabase'
import './SchoolProfile.css'

type Row = Record<string, any>
type Props = { school: Row; role: string; branches: Row[]; refresh: () => void }
const fields = ['name','motto','vision','mission','about','contact_email','contact_phone','whatsapp_phone','physical_address','postal_address','region','district','registration_number','founded_year','website_url','facebook_url','instagram_url','youtube_url','headteacher_name']
const labels: Record<string,string> = {
 name:'Jina rasmi la shule', motto:'Kaulimbiu / School motto', registration_number:'Namba ya usajili wa shule',
 founded_year:'Mwaka wa kuanzishwa', headteacher_name:'Jina la Mkuu wa shule', about:'Kuhusu shule / Historia fupi',
 vision:'School vision / Dira', mission:'School mission / Dhamira', contact_email:'Email ya shule',
 contact_phone:'Namba ya simu ya shule', whatsapp_phone:'Namba ya WhatsApp', physical_address:'Anuani / eneo la shule',
 postal_address:'Sanduku la posta', region:'Mkoa', district:'Wilaya', website_url:'Tovuti nyingine ya shule',
 facebook_url:'Facebook page', instagram_url:'Instagram', youtube_url:'YouTube channel'
}
const types: Record<string,string> = {contact_email:'email',contact_phone:'tel',whatsapp_phone:'tel',website_url:'url',facebook_url:'url',instagram_url:'url',youtube_url:'url',founded_year:'number'}
export default function SchoolProfile({school,role,branches,refresh}:Props) {
 const [form,setForm] = useState<Row>({})
 const [busy,setBusy] = useState(false)
 const [error,setError] = useState('')
 const [notice,setNotice] = useState('')
 const [logoFile,setLogoFile] = useState<File|null>(null)
 const [logoPreview,setLogoPreview] = useState('')
 useEffect(() => { queueMicrotask(() => { const next:Row={}; fields.forEach(k => next[k]=school?.[k] ?? ''); setForm(next); setLogoFile(null) }) },[school])
 useEffect(() => {
  if(!logoFile){setLogoPreview('');return}
  const url=URL.createObjectURL(logoFile)
  setLogoPreview(url)
  return () => URL.revokeObjectURL(url)
 },[logoFile])
 const set = (key:string,value:string) => setForm((old:Row)=>({...old,[key]:value}))
 const save = async (e:FormEvent) => {
  e.preventDefault(); setBusy(true); setError(''); setNotice('')
  try {
   const payload:Row={...form,founded_year:form.founded_year?Number(form.founded_year):null}
   if(logoFile) {
    if(logoFile.size>2*1024*1024||!['image/jpeg','image/png','image/webp'].includes(logoFile.type)) {
     throw new Error('Logo lazima iwe JPG, PNG au WebP na isiwe kubwa kuliko MB 2.')
    }
    const extension=logoFile.type==='image/png'?'png':logoFile.type==='image/webp'?'webp':'jpg'
    const path=`${school.id}/logo.${extension}`
    const {error:uploadError}=await supabase.storage.from('school-logos').upload(path,logoFile,{
     cacheControl:'3600',upsert:true,contentType:logoFile.type,
    })
    if(uploadError)throw uploadError
    payload.logo_path=path
   }
   const result=await supabase.from('schools').update(payload).eq('id',school.id)
   if(result.error)throw result.error
   setLogoFile(null)
   setNotice('Taarifa na nembo ya shule zimehifadhiwa. Zitatumika kwenye tovuti, Teacher na Secretary Portal.')
   refresh()
  } catch(err) {
   setError(err instanceof Error?err.message:'Imeshindikana kuhifadhi taarifa za shule.')
  } finally { setBusy(false) }
 }
 const input=(key:string)=><label key={key}>{labels[key]}<input type={types[key]||'text'} value={form[key]??''} onChange={e=>set(key,e.target.value)} placeholder={key==='motto'?'Mfano: Elimu ni ufunguo wa maisha':key==='contact_email'?'info@shule.ac.tz':key==='founded_year'?'Mfano: 1998':''} disabled={role!=='school_owner'}/></label>
 const area=(key:string)=><label className="sh-wide-field" key={key}>{labels[key]}<textarea rows={4} value={form[key]??''} onChange={e=>set(key,e.target.value)} placeholder={key==='about'?'Eleza historia, mazingira, mafanikio na upekee wa shule.':key==='vision'?'Andika dira au maono ya shule.':'Andika dhamira na namna shule inavyotekeleza dira yake.'} disabled={role!=='school_owner'}/></label>
 const section=(title:string,description:string)=><div className="sh-profile-section sh-wide-field"><b>{title}</b><span>{description}</span></div>
 return <section className="sh-panel">
  <div className="sh-panel-title"><h2>Taarifa za shule</h2><p>Jaza taarifa zitakazoonekana kwenye ukurasa wa About School wa tovuti yako.</p></div>
  <form className="sh-settings-form sh-school-profile-form" onSubmit={save}>
   {section('Utambulisho wa shule','Jina na maelezo yanayotambulisha shule.')}
   <div className="sh-profile-section sh-wide-field">
    <b>Nembo ya shule</b>
    <span>Nembo hii itaonekana kwenye tovuti na portal za shule husika. JPG, PNG au WebP; hadi MB 2.</span>
    <div style={{display:'flex',alignItems:'center',gap:16,flexWrap:'wrap',marginTop:12}}>
     <img src={logoPreview||schoolLogoUrl(school?.logo_path)} alt={`Nembo ya ${school?.name||'shule'}`} style={{width:88,height:88,objectFit:'contain',borderRadius:14,border:'1px solid #e2e8f0',background:'#fff',padding:8}} />
     {role==='school_owner'&&<label style={{display:'grid',gap:6}}>
      <span>Chagua nembo mpya</span>
      <input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>setLogoFile(e.target.files?.[0]||null)} />
     </label>}
    </div>
   </div>
   {['name','motto','registration_number','founded_year','headteacher_name'].map(input)}
   {area('about')}
   {section('Dira na dhamira','Maono na malengo ya shule.')}
   {area('vision')}{area('mission')}
   {section('Mawasiliano na mahali ilipo','Taarifa ambazo wazazi na wageni wanaweza kutumia kuwasiliana na shule.')}
   {['contact_email','contact_phone','whatsapp_phone','physical_address','postal_address','region','district'].map(input)}
   {section('Tovuti na mitandao ya kijamii','Weka link rasmi za shule ikiwa zipo.')}
   {['website_url','facebook_url','instagram_url','youtube_url'].map(input)}
   {error&&<div className="sh-alert error sh-wide-field">{error}</div>}
   {notice&&<div className="sh-alert success sh-wide-field">{notice}</div>}
   {role==='school_owner'&&<div className="sh-profile-save sh-wide-field"><span>Taarifa hizi zitaunganishwa na tovuti rasmi ya shule.</span><button className="sh-primary" disabled={busy}>{busy?'Inahifadhi…':'Hifadhi taarifa za shule'}</button></div>}
  </form>
  <div className="sh-profile-meta"><span>Aina ya usajili: <b>{school.registration_type==='group'?'Kikundi cha shule':'Shule moja'}</b></span><span>Kampasi: <b>{branches.length}</b></span></div>
 </section>
}

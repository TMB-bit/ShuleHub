import { createClient } from '@supabase/supabase-js'
const url=import.meta.env.VITE_SUPABASE_URL?.trim()||'https://fboeeftlgrtqtpowudro.supabase.co'
const key=import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()||'sb_publishable_lnocKh4taouMeZ8bgx9XXg_VI6pk5pB'
export const isSupabaseConfigured=Boolean(url&&key)
export const supabase=createClient(url||'https://placeholder.supabase.co',key||'placeholder-publishable-key',{auth:{autoRefreshToken:true,persistSession:true,detectSessionInUrl:true,flowType:'pkce'}})

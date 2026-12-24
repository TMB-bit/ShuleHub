import { createClient } from '@supabase/supabase-js'

// Browser publishable keys are public by design. Bind this app to its own project
// so empty or stale CI variables cannot make auth use an unconfigured placeholder.
const PROJECT_URL = 'https://fboeeftlgrtqtpowudro.supabase.co'
const PROJECT_PUBLISHABLE_KEY = 'sb_publishable_lnocKh4taouMeZ8bgx9XXg_VI6pk5pB'

const url = import.meta.env.VITE_SUPABASE_URL?.trim() === PROJECT_URL ? PROJECT_URL : PROJECT_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() === PROJECT_PUBLISHABLE_KEY ? PROJECT_PUBLISHABLE_KEY : PROJECT_PUBLISHABLE_KEY

export const isSupabaseConfigured = Boolean(url && key)
export const supabase = createClient(url, key, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
    flowType: 'pkce',
  },
})

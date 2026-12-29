import { createClient } from '@supabase/supabase-js'

// Browser publishable keys are public by design. Bind this app to its own project
// so an empty or stale CI variable can never send auth requests with a placeholder key.
const url = 'https://fboeeftlgrtqtpowudro.supabase.co'
const key = 'sb_publishable_lnocKh4taouMeZ8bgx9XXg_VI6pk5pB'

export const isSupabaseConfigured = Boolean(url && key)
export const supabase = createClient(url, key, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
    flowType: 'implicit',
  },
})

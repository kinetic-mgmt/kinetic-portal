import { createClient } from '@supabase/supabase-js'

// Same Supabase project the current Portal uses. The anon key is a public,
// RLS-gated client key (identical to the one shipping in the live app config).
const SUPABASE_URL = 'https://anmatvjnskcbgsosxwol.supabase.co'
const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFubWF0dmpuc2tjYmdzb3N4d29sIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzg2MjU2NDYsImV4cCI6MjA5NDIwMTY0Nn0.WSDnKrBTFrxFgqoS_1kgOMCqgogskxMqCJsn2F7_7yc'

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    flowType: 'pkce',
    storage: window.localStorage,
  },
  global: { headers: { 'x-client-info': 'kinetic-portal-v2/1.0' } },
})

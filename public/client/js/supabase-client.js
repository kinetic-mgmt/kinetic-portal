(function () {
  const { supabaseUrl, supabaseAnonKey } = window.KINETIC_CONFIG;
  if (!window.supabase || !window.supabase.createClient) {
    console.error('[Kinetic] supabase UMD bundle did not load. Check js/lib/supabase.min.js.');
    return;
  }
  window.sb = window.supabase.createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
      storage: window.localStorage
    },
    global: {
      headers: { 'x-client-info': 'kinetic-management-ios/0.1.0' }
    }
  });
})();

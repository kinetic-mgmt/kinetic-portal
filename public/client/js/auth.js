window.KineticAuth = (function () {
  const ROUTES = window.KINETIC_CONFIG.routes;

  async function getSession() {
    const { data, error } = await sb.auth.getSession();
    if (error) throw error;
    return data.session;
  }

  async function getProfile() {
    const session = await getSession();
    if (!session) return null;
    const { data, error } = await sb
      .from('profiles')
      .select('id, email, name, role, team, avatar_url, client_id')
      .eq('id', session.user.id)
      .maybeSingle();
    if (error) {
      console.error('[KineticAuth] failed to load profile', error);
      return null;
    }
    return data;
  }

  async function signIn(email, password) {
    const { data, error } = await sb.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password
    });
    if (error) throw error;
    return data;
  }

  async function signUp(email, password, name) {
    const { data, error } = await sb.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: { data: { name: (name || '').trim() } }
    });
    if (error) throw error;
    return data;
  }

  async function signOut() {
    await sb.auth.signOut();
    window.location.replace(window.KINETIC_CONFIG.loginUrl || 'index.html');
  }

  // Sales reps (staff on the sales team) get the sales app, not the ops admin.
  function routeFor(role, team) {
    if (role === 'staff' && team === 'sales') return ROUTES.sales || 'sales.html';
    return ROUTES[role] || ROUTES.client;
  }

  async function routeToHome() {
    const profile = await getProfile();
    if (!profile) {
      window.location.replace(window.KINETIC_CONFIG.loginUrl || 'index.html');
      return null;
    }
    const target = routeFor(profile.role, profile.team);
    const here = window.location.pathname.split('/').pop() || 'index.html';
    if (here !== target) window.location.replace(target);
    return profile;
  }

  async function requireRole(...allowed) {
    const session = await getSession();
    if (!session) {
      window.location.replace(window.KINETIC_CONFIG.loginUrl || 'index.html');
      return null;
    }
    const profile = await getProfile();
    if (!profile || !allowed.includes(profile.role)) {
      window.location.replace(window.KINETIC_CONFIG.loginUrl || 'index.html');
      return null;
    }
    return profile;
  }

  function onAuthChange(callback) {
    return sb.auth.onAuthStateChange((event, session) => callback(event, session));
  }

  return { getSession, getProfile, signIn, signUp, signOut, routeFor, routeToHome, requireRole, onAuthChange };
})();

// Push notification registration via Capacitor.
// No-op in browser; full APNs flow on iOS.
// Saves the device token to Supabase (device_tokens table) once signed in.

window.KineticPush = (function () {
  function log(...args) { console.log('[push]', ...args); }

  async function init() {
    if (!window.Capacitor || !window.Capacitor.isNativePlatform?.()) {
      log('not native, skipping');
      return;
    }
    const PushNotifications = window.Capacitor.Plugins?.PushNotifications;
    if (!PushNotifications) {
      console.error('[push] PushNotifications plugin not available — ensure plugin is installed and project rebuilt');
      return;
    }

    try {
      const current = await PushNotifications.checkPermissions();
      log('permission state:', current.receive);

      let perm = current;
      if (current.receive === 'prompt' || current.receive === 'prompt-with-rationale') {
        perm = await PushNotifications.requestPermissions();
        log('after request:', perm.receive);
      }

      if (perm.receive !== 'granted') {
        log('permission not granted');
        return;
      }

      await PushNotifications.register();
      log('registered with APNs');

      await PushNotifications.addListener('registration', async (token) => {
        log('token received');
        try {
          await KineticAPI.saveDeviceToken(token.value, 'ios');
          log('token saved to Supabase ✓');
        } catch (err) {
          console.error('[push] failed to save token:', err);
        }
      });

      await PushNotifications.addListener('registrationError', (err) => {
        console.error('[push] APNs registration error:', err);
      });

      await PushNotifications.addListener('pushNotificationReceived', (n) => {
        log('foreground notification:', n);
      });

      await PushNotifications.addListener('pushNotificationActionPerformed', (action) => {
        log('user tapped notification:', action);
        handleDeepLink(action.notification?.data || {});
      });
    } catch (err) {
      console.error('[push] setup failed:', err);
    }
  }

  // Resolve `data.target` to a tab/action via the global window.KineticRouter hook
  // that admin.js / client.js install. Falls back to switching tabs by name.
  function handleDeepLink(data) {
    if (!data || !data.target) return;
    const router = window.KineticRouter;
    if (router && typeof router.goTo === 'function') {
      try { router.goTo(data); return; } catch (e) { console.warn('[push] router.goTo failed:', e); }
    }
    // Generic fallback: tab name lookup
    const tabMap = {
      tasks: 'tasks',
      finances: 'finances',
      project: 'projects',
      projects: 'projects',
      invoices: 'invoices',
      contracts: 'contracts',
      messages: 'messages',
      followups: 'followups',
      workflows: 'workflows',
      home: 'home',
    };
    const tab = tabMap[data.target];
    if (tab && window.KineticTabs?.switchTab) {
      window.KineticTabs.switchTab(tab);
    }
  }

  return { init };
})();

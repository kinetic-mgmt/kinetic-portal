window.KINETIC_CONFIG = {
  supabaseUrl: 'https://anmatvjnskcbgsosxwol.supabase.co',
  supabaseAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFubWF0dmpuc2tjYmdzb3N4d29sIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzg2MjU2NDYsImV4cCI6MjA5NDIwMTY0Nn0.WSDnKrBTFrxFgqoS_1kgOMCqgogskxMqCJsn2F7_7yc',
  // On the web the client portal lives inside the Kinetic Portal site (/kinetic-portal/client/),
  // which owns sign in. In the app it is this folder's own index.html.
  loginUrl: location.pathname.indexOf('/kinetic-portal/client/') !== -1 ? '../#/login' : 'index.html',
  routes: {
    admin: 'admin.html',
    client: 'client.html',
    staff: 'admin.html',
    sales: 'sales.html'
  }
};

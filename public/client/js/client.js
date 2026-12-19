// Client Portal SPA controller
// Routes between Overview / Projects / Invoices / Messages / Contracts
// Reuses api.js helpers; RLS scopes everything to the current client.

(async function () {
  const E = (id) => document.getElementById(id);
  const $$ = (sel, parent = document) => parent.querySelectorAll(sel);

  // ---- Auth gate -----------------------------------------------------
  const signedIn = await KineticAuth.requireRole('client', 'admin');
  if (!signedIn) return;

  // Craig can see the portal exactly as a host sees it, read only: ?as=brooke or ?as=robin.
  const VIEW_AS = signedIn.role === 'admin' ? (new URLSearchParams(location.search).get('as') || '') : '';
  if (signedIn.role === 'admin' && !['brooke', 'robin'].includes(VIEW_AS)) {
    document.getElementById('loading').style.display = 'none';
    document.body.insertAdjacentHTML('beforeend', `
      <div class="viewas-pick">
        <h1>See the client portal as</h1>
        <a class="auth-btn" href="?as=brooke">Brooke</a>
        <a class="auth-btn" href="?as=robin">Robin</a>
        <p>Read only. Nothing you tap here is saved.</p>
      </div>`);
    return;
  }
  const profile = VIEW_AS
    ? { ...signedIn, name: VIEW_AS === 'brooke' ? 'Brooke Gagliardi-Young' : 'Robin Turney', viewAs: VIEW_AS }
    : signedIn;
  if (VIEW_AS) {
    await KineticAPI.useViewAs(VIEW_AS);
    window.KINETIC_VIEW_AS = VIEW_AS;
    const other = VIEW_AS === 'brooke' ? 'robin' : 'brooke';
    document.getElementById('app-shell').insertAdjacentHTML('afterbegin',
      `<div class="viewas-bar">Viewing as ${VIEW_AS === 'brooke' ? 'Brooke' : 'Robin'}, read only<a href="?as=${other}">See ${other === 'brooke' ? 'Brooke' : 'Robin'}</a></div>`);
  }

  // ---- Helpers (shared with admin.js, duplicated here for isolation)
  const today = () => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  };
  function parseLocalDate(d) {
    if (!d) return null;
    if (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)) {
      const [y, mo, day] = d.split('-').map(Number);
      return new Date(y, mo - 1, day);
    }
    const date = new Date(d);
    return isNaN(date) ? null : date;
  }
  function fmtDate(d) {
    const date = parseLocalDate(d);
    if (!date) return '';
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  }
  function fmtShortDate(d) {
    const date = parseLocalDate(d);
    if (!date) return '';
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }
  function fmtCurrency(n) {
    return Number(n || 0).toLocaleString(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  }
  function statusBadge(s) {
    if (!s) return '';
    return `<span class="badge ${s.toLowerCase().replace(/\s+/g, '-')}">${s}</span>`;
  }
  function escapeHtml(s) {
    if (s === null || s === undefined) return '';
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  // ---- Accounts ------------------------------------------------------
  // One login can hold more than one account (Brooke: Bank on Brooke and Off Script).
  const accounts = await KineticAPI.getMyAccounts().catch(() => []);
  const active = await KineticAPI.getMyClient().catch(() => null);
  const isShow = !!active?.isShow;
  const firstName = (profile.name || profile.email || '').split(' ')[0];
  document.body.classList.toggle('is-show', isShow);
  if (accounts.length > 1) {
    const sw = E('acct-switch');
    sw.innerHTML = accounts.map((a) => `<button class="acct ${a.id === active?.id ? 'on' : ''}" data-acct="${a.id}">${escapeHtml(a.label)}</button>`).join('');
    sw.hidden = false;
    sw.querySelectorAll('[data-acct]').forEach((b) =>
      b.addEventListener('click', () => {
        if (b.dataset.acct === active?.id) return;
        KineticAPI.setActiveClient(b.dataset.acct);
        location.reload();
      })
    );
  }

  // ---- Tab routing ---------------------------------------------------
  const views = {
    overview: { title: isShow ? 'Off Script' : 'Welcome', render: renderOverview },
    approvals: { title: 'Approvals', render: renderApprovals },
    projects: { title: 'Projects', render: renderProjects },
    invoices: { title: 'Invoices', render: renderInvoices },
    billing: { title: 'Billing', render: renderBilling },
    messages: { title: 'Messages', render: renderMessages },
    contracts: { title: 'Contracts', render: renderContracts },
  };
  // The show gets approvals and one Billing tab (invoices and contracts); other accounts keep their tabs.
  // Billing only appears once there is an invoice or a contract on the account.
  const showDash = isShow ? await KineticAPI.getMyDashboard().catch(() => null) : null;
  const hasBilling = !!(showDash && (showDash.invoices.length || showDash.contracts.length));
  const TABS = isShow
    // The hosts prefer email, so the show has no Messages tab; Home has an Email Craig card instead.
    ? ['overview', 'approvals', 'projects', ...(hasBilling ? ['billing'] : [])]
    : ['overview', 'projects', 'invoices', 'messages', 'contracts'];
  document.querySelector('.app-tabs').style.gridTemplateColumns = `repeat(${TABS.length}, 1fr)`;
  $$('.app-tab').forEach((b) => (b.hidden = !TABS.includes(b.dataset.tab)));

  let currentTab = 'overview';

  async function switchTab(tab) {
    if (!views[tab]) return;
    currentTab = tab;
    $$('.app-tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    $$('.view').forEach((v) => v.classList.toggle('active', v.dataset.view === tab));
    E('app-title').textContent = views[tab].title;
    // Hide message compose bar unless we're on messages
    const compose = document.querySelector('.msg-compose');
    if (compose) compose.style.display = tab === 'messages' ? 'flex' : 'none';
    await views[tab].render();
  }

  $$('.app-tab').forEach((b) => b.addEventListener('click', () => switchTab(b.dataset.tab)));
  E('signout').addEventListener('click', () => KineticAuth.signOut());

  // Expose tab/router hooks for push deep-linking (consumed by push.js)
  window.KineticTabs = { switchTab };
  window.KineticRouter = {
    goTo: async (data) => {
      const t = data?.target;
      const tabMap = {
        messages: 'messages', invoices: 'invoices', contracts: 'contracts',
        projects: 'projects', project: 'projects', home: 'overview',
      };
      const tab = tabMap[t] || t;
      if (tab && views[tab]) await switchTab(tab);
    },
  };

  // Detail-panel helpers (z-index stacking same as admin)
  let panelZBase = 100, panelZ = panelZBase;
  const panelStack = [];
  function openPanel(id) {
    const el = E(id);
    if (panelStack[panelStack.length - 1] === id) {
      el.classList.add('open');
      return;
    }
    const idx = panelStack.indexOf(id);
    if (idx >= 0) panelStack.splice(idx, 1);
    panelStack.push(id);
    el.style.zIndex = ++panelZ;
    el.classList.add('open');
  }
  function closePanel(id) {
    E(id).classList.remove('open');
    const idx = panelStack.indexOf(id);
    if (idx >= 0) panelStack.splice(idx, 1);
    if (panelStack.length === 0) panelZ = panelZBase;
  }
  $$('[data-close-panel]').forEach((b) =>
    b.addEventListener('click', () => closePanel(b.dataset.closePanel))
  );

  // Generic modal (used for signing contracts)
  function openModal({ title, body, onSave }) {
    E('modal-title').textContent = title;
    const form = E('modal-form');
    form.innerHTML = body;
    E('modal-backdrop').classList.add('open');
    E('modal-sheet').classList.add('open');
    E('modal-save').style.display = '';
    E('modal-save').disabled = false;
    E('modal-save').textContent = 'Save';
    form.onsubmit = async (e) => {
      e.preventDefault();
      E('modal-save').disabled = true;
      E('modal-save').textContent = 'Saving…';
      try {
        await onSave(new FormData(form));
        closeModal();
      } catch (err) {
        console.error(err);
        E('modal-save').disabled = false;
        E('modal-save').textContent = 'Save';
        alert(err.message || 'Save failed');
      }
    };
  }
  function closeModal() {
    E('modal-backdrop').classList.remove('open');
    E('modal-sheet').classList.remove('open');
  }
  E('modal-cancel').addEventListener('click', closeModal);
  E('modal-backdrop').addEventListener('click', closeModal);

  // ===================================================================
  // OVERVIEW
  // ===================================================================
  async function renderOverview() {
    const el = E('view-overview');
    el.innerHTML = `<div class="view-spinner">Loading your dashboard…</div>`;
    try {
      const data = await KineticAPI.getMyDashboard();
      if (!data) {
        el.innerHTML = `
          <div class="portal-hero">
            <div class="greet-sub">Kinetic Management</div>
            <h1>Welcome, <span class="grad">${escapeHtml((profile.name || profile.email).split(' ')[0])}</span></h1>
            <div class="greet-tag" style="margin-top:14px">Your account isn't linked to a client profile yet. Craig will get this set up shortly.</div>
          </div>
        `;
        return;
      }

      if (isShow) return renderShowOverview(el, data);
      const firstName = (data.client.name || profile.name || profile.email).split(' ')[0];
      const activeProject = data.projects.find(p => p.status !== 'Complete' && p.status !== 'On Hold');
      const unpaidInvoice = data.invoices.find(i => i.status === 'unpaid');
      const pendingContract = data.contracts.find(k => k.status === 'Sent' || k.status === 'Craig Signed' || (k.status !== 'Fully Signed' && k.status !== 'Client Signed'));
      const greeting = (() => {
        const h = new Date().getHours();
        if (h < 12) return 'Good morning';
        if (h < 18) return 'Good afternoon';
        return 'Good evening';
      })();

      const attentionCards = [];
      if (data.unreadCount > 0) {
        attentionCards.push({
          icon: 'message', bg: 'linear-gradient(135deg,var(--cy),var(--pk))',
          title: `${data.unreadCount} new message${data.unreadCount === 1 ? '' : 's'} from Craig`,
          sub: 'Tap to read',
          go: 'messages',
        });
      }
      if (unpaidInvoice) {
        attentionCards.push({
          icon: 'dollar', bg: 'linear-gradient(135deg,var(--am),var(--or))',
          title: `Invoice due: ${fmtCurrency(unpaidInvoice.amount)}`,
          sub: unpaidInvoice.due_date ? `Due ${fmtDate(unpaidInvoice.due_date)}` : 'Awaiting payment',
          go: 'invoices',
        });
      }
      if (pendingContract) {
        attentionCards.push({
          icon: 'signature', bg: 'linear-gradient(135deg,var(--pk),var(--or))',
          title: 'Contract needs your signature',
          sub: pendingContract.title || 'View and sign',
          go: 'contracts',
        });
      }

      el.innerHTML = `
        <div class="portal-hero">
          <div class="greet-sub">${greeting}</div>
          <h1><span class="grad">${escapeHtml(firstName)}</span></h1>
          <div class="greet-tag">Here's where things stand on your work with Kinetic.</div>
        </div>

        <div style="padding: 0 16px">

          ${attentionCards.length ? `
            <div style="font-size:11px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:var(--mu);margin:0 4px 10px">Needs your attention</div>
            ${attentionCards.map(c => `
              <div class="attention-card" data-go="${c.go}">
                <div class="ac-icon" style="background:${c.bg}">${iconFor(c.icon)}</div>
                <div class="ac-body">
                  <div class="ac-title">${escapeHtml(c.title)}</div>
                  <div class="ac-sub">${escapeHtml(c.sub)}</div>
                </div>
                <span class="ac-chev">›</span>
              </div>
            `).join('')}
          ` : ''}

          ${activeProject ? `
            <div style="font-size:11px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:var(--mu);margin:22px 4px 10px">Active project</div>
            <div class="project-snapshot" data-open-project="${activeProject.id}">
              <div class="ps-label">${escapeHtml(activeProject.status)}</div>
              <div class="ps-name">${escapeHtml(activeProject.name || '(untitled)')}</div>
              <div class="progress"><span style="width:${Math.max(0, Math.min(100, activeProject.progress || 0))}%"></span></div>
              <div class="ps-meta">
                <span><b>${activeProject.progress || 0}%</b> complete</span>
                <span>${activeProject.deadline ? `Due ${fmtShortDate(activeProject.deadline)}` : 'No deadline set'}</span>
              </div>
            </div>
          ` : ''}

          ${!attentionCards.length && !activeProject ? `
            <div class="view-empty" style="margin-top:20px">
              <div class="ic">${Icons.checkCircle()}</div>
              Everything's looking calm right now.
            </div>
          ` : ''}

          <div style="display:grid; grid-template-columns: 1fr 1fr 1fr; gap:10px; margin-top:22px; margin-bottom:24px">
            <div class="stat" style="padding:14px 12px"><div class="label">Projects</div><div class="val" style="font-size:20px">${data.projects.length}</div></div>
            <div class="stat" style="padding:14px 12px"><div class="label">Invoices</div><div class="val" style="font-size:20px">${data.invoices.filter(i => i.status === 'unpaid').length}<span style="font-size:11px;color:var(--mu);font-weight:500;margin-left:4px">unpaid</span></div></div>
            <div class="stat" style="padding:14px 12px"><div class="label">Contracts</div><div class="val" style="font-size:20px">${data.contracts.length}</div></div>
          </div>
        </div>
      `;

      $$('[data-go]', el).forEach(c =>
        c.addEventListener('click', () => switchTab(c.dataset.go))
      );
      $$('[data-open-project]', el).forEach(c =>
        c.addEventListener('click', () => openProjectPanel(c.dataset.openProject))
      );
      updateUnreadBadge(data.unreadCount);
    } catch (err) {
      console.error(err);
      el.innerHTML = `<div class="view-empty"><div class="ic">${Icons.alertTriangle()}</div>${escapeHtml(err.message)}</div>`;
    }
  }

  // ===================================================================
  // OFF SCRIPT: home, approvals, billing
  // ===================================================================
  function greetingNow() {
    const h = new Date().getHours();
    return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  }

  async function renderShowOverview(el, data) {
    let show = null;
    try { show = await KineticShow.load(); } catch (e) { console.warn(e); }
    const c = show ? KineticShow.counts() : null;
    const unpaid = data.invoices.filter((i) => i.status === 'unpaid');
    const unsigned = data.contracts.find((k) => k.status !== 'Fully Signed');
    const cards = [];
    if (c && c.mine) cards.push({ icon: 'check', bg: 'linear-gradient(135deg,#C0275F,var(--or))', title: `${c.mine} piece${c.mine === 1 ? '' : 's'} waiting on your approval`, sub: 'Reels, covers and brand pieces', go: 'approvals' });
    if (unpaid[0]) cards.push({ icon: 'dollar', bg: 'linear-gradient(135deg,var(--am),var(--or))', title: `Invoice due: ${fmtCurrency(unpaid[0].amount)}`, sub: unpaid[0].due_date ? `Due ${fmtDate(unpaid[0].due_date)}` : 'Awaiting payment', go: 'billing' });
    if (unsigned) cards.push({ icon: 'signature', bg: 'linear-gradient(135deg,var(--pk),var(--or))', title: 'Contract ready to review', sub: unsigned.title || 'Open in Billing', go: 'billing' });
    const open = data.projects.filter((p) => p.status !== 'Complete');

    el.innerHTML = `
      <div class="portal-hero">
        <div class="greet-sub">${greetingNow()}</div>
        <h1><span class="grad">${escapeHtml(firstName)}</span></h1>
        <div class="greet-tag">Here is where everything stands on Off Script.</div>
      </div>
      <div style="padding:0 16px 24px">
        ${cards.length ? `<div class="sec-label" style="margin-top:0">Needs your attention</div>${cards.map((x) => `
          <div class="attention-card" data-go="${x.go}"><div class="ac-icon" style="background:${x.bg}">${iconFor(x.icon)}</div>
          <div class="ac-body"><div class="ac-title">${escapeHtml(x.title)}</div><div class="ac-sub">${escapeHtml(x.sub)}</div></div><span class="ac-chev">›</span></div>`).join('')}` : ''}
        ${open.length ? `<div class="sec-label">Where Craig is</div>${open.map((p) => `
          <div class="project-snapshot" data-open-project="${p.id}" style="margin-bottom:10px">
            <div class="ps-label">${escapeHtml(p.status)}</div>
            <div class="ps-name">${escapeHtml(p.name)}</div>
            <div class="progress"><span style="width:${Math.max(0, Math.min(100, p.progress || 0))}%"></span></div>
            <div class="ps-meta"><span><b>${p.progress || 0}%</b> complete</span><span>${p.deadline ? `Due ${fmtShortDate(p.deadline)}` : ''}</span></div>
          </div>`).join('')}` : ''}
        ${show ? KineticShow.homeBlocks() : ''}
        <div class="sec-label">Questions</div>
        <a class="attention-card os-email" href="mailto:craig@kinetic-mgmt.com?subject=Off%20Script"><div class="ac-icon" style="background:linear-gradient(135deg,#0E4F55,#C0275F)">${iconFor('message')}</div>
          <div class="ac-body"><div class="ac-title">Email Craig</div><div class="ac-sub">craig@kinetic-mgmt.com</div></div><span class="ac-chev">›</span></a>
      </div>`;
    $$('[data-go]', el).forEach((x) => x.addEventListener('click', () => switchTab(x.dataset.go)));
    $$('[data-open-project]', el).forEach((x) => x.addEventListener('click', () => openProjectPanel(x.dataset.openProject)));
    updateApprovalBadge(c ? c.mine : 0);
  }

  function updateApprovalBadge(n) {
    const b = E('approval-badge');
    if (!b) return;
    b.textContent = n > 99 ? '99+' : String(n);
    b.style.display = n > 0 ? '' : 'none';
  }

  async function renderApprovals() {
    const el = E('view-approvals');
    el.innerHTML = `<div class="view-spinner">Loading your review list…</div>`;
    try {
      await KineticShow.load();
      KineticShow.renderApprovals(el, openItemPanel);
      updateApprovalBadge(KineticShow.counts().mine);
    } catch (err) {
      console.error(err);
      el.innerHTML = `<div class="view-empty"><div class="ic">${Icons.alertTriangle()}</div>${escapeHtml(err.message)}</div>`;
    }
  }

  function openItemPanel(id) {
    openPanel('panel-item');
    E('panel-item-title').textContent = 'Review';
    KineticShow.renderItem(E('panel-item-body'), id, () => {
      updateApprovalBadge(KineticShow.counts().mine);
      if (currentTab === 'approvals') KineticShow.renderApprovals(E('view-approvals'), openItemPanel);
    });
  }

  async function renderBilling() {
    const el = E('view-billing');
    el.innerHTML = `<div class="view-spinner">Loading billing…</div>`;
    try {
      const data = await KineticAPI.getMyDashboard();
      const inv = data?.invoices || [];
      const unpaid = inv.filter((i) => i.status === 'unpaid');
      const paid = inv.filter((i) => i.status === 'paid');
      const owed = unpaid.reduce((s, i) => s + Number(i.amount || 0), 0);
      const paidTotal = paid.reduce((s, i) => s + Number(i.amount || 0), 0);
      const row = (i) => `
        <div class="project-snapshot" style="margin-bottom:12px;padding:18px">
          <div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px;margin-bottom:6px">
            <div style="font-family:'Cormorant Garamond',serif;font-size:21px;font-weight:600">${escapeHtml(i.title || 'Invoice')}</div>
            ${statusBadge(i.status === 'paid' ? 'Paid' : i.due_date && parseLocalDate(i.due_date) < new Date() ? 'Overdue' : 'Unpaid')}
          </div>
          <div style="font-size:28px;font-weight:800;color:${i.status === 'paid' ? 'var(--gr)' : 'var(--cy)'};letter-spacing:-0.5px">${fmtCurrency(i.amount)}</div>
          <div style="font-size:12px;color:var(--mu);margin:2px 0 ${Array.isArray(i.lines) && i.lines.length ? 10 : 0}px">
            ${i.number ? `Invoice ${escapeHtml(i.number)} · ` : ''}${i.status === 'paid' ? `Paid ${fmtDate(i.paid_date || i.due_date)}` : i.due_date ? `Due ${fmtDate(i.due_date)}` : ''}
          </div>
          ${Array.isArray(i.lines) && i.lines.length ? `<div class="kv os-lines">${i.lines.map((l) => kvRow(l.label || l.description || '', fmtCurrency(l.amount))).join('')}</div>` : ''}
          ${i.status === 'unpaid' && i.pay_link ? `<a class="auth-btn" style="display:block;text-align:center;margin-top:14px" href="${escapeHtml(i.pay_link)}" target="_blank" rel="noopener">Pay with Novo</a>` : ''}
        </div>`;
      el.innerHTML = `
        <div style="padding:6px 16px 22px">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:16px">
            <div class="balance-card" style="margin:0"><div class="label">You owe</div><div class="amount" style="color:var(--am)">${fmtCurrency(owed)}</div><div class="sub">${unpaid.length} open</div></div>
            <div class="balance-card" style="margin:0"><div class="label">You have paid</div><div class="amount" style="color:var(--gr)">${fmtCurrency(paidTotal)}</div><div class="sub">${paid.length} invoice${paid.length === 1 ? '' : 's'}</div></div>
          </div>
          <div class="os-mu" style="margin:0 4px 14px;line-height:1.5">Each host is billed her own half, so you only see your own invoices here.</div>
          ${inv.length ? `<div class="sec-label" style="margin-top:0">Invoices</div>${unpaid.map(row).join('')}${paid.map(row).join('')}` : `<div class="view-empty"><div class="ic">${Icons.receipt()}</div>No invoices yet.</div>`}
          <div class="sec-label">Contracts</div>
          ${data?.contracts?.length ? data.contracts.map((k) => `
            <div class="project-snapshot" style="padding:18px;margin-bottom:12px;cursor:pointer" data-contract-id="${k.id}">
              <div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px">
                <div style="font-family:'Cormorant Garamond',serif;font-size:21px;font-weight:600">${escapeHtml(k.title || 'Contract')}</div>${statusBadge(k.status)}
              </div>
              <div style="font-size:12px;color:var(--mu);margin-top:6px">Tap to open the agreement</div>
            </div>`).join('') : `<div class="view-empty" style="padding:20px"><div class="ic">${Icons.fileSignature()}</div>No contracts on file.</div>`}
        </div>`;
      $$('[data-contract-id]', el).forEach((r) => r.addEventListener('click', () => openContractPanel(r.dataset.contractId)));
    } catch (err) {
      console.error(err);
      el.innerHTML = `<div class="view-empty"><div class="ic">${Icons.alertTriangle()}</div>${escapeHtml(err.message)}</div>`;
    }
  }

  function iconFor(kind) {
    if (kind === 'check') return Icons.checkCircle();
    if (kind === 'message') return Icons.inbox();
    if (kind === 'dollar') return Icons.dollarSign();
    if (kind === 'signature') return Icons.fileSignature();
    return Icons.alertCircle();
  }

  function updateUnreadBadge(count) {
    const b = E('unread-badge');
    if (!b) return;
    if (count > 0) {
      b.textContent = count > 99 ? '99+' : String(count);
      b.style.display = '';
    } else {
      b.style.display = 'none';
    }
  }

  // ===================================================================
  // PROJECTS
  // ===================================================================
  async function renderProjects() {
    const el = E('view-projects');
    el.innerHTML = `<div class="view-spinner">Loading your projects…</div>`;
    try {
      const data = await KineticAPI.getMyDashboard();
      if (!data || !data.projects.length) {
        el.innerHTML = `<div class="view-empty"><div class="ic">${Icons.folder()}</div>No active projects yet.</div>`;
        return;
      }
      el.innerHTML = `
        <div style="padding:6px 16px 22px">
          <div class="list-card">
            ${data.projects.map(p => `
              <div class="list-row" data-open-project="${p.id}" style="flex-direction:column; align-items:stretch; gap:0; padding:18px 18px;">
                <div style="display:flex; justify-content:space-between; align-items:baseline; margin-bottom:8px">
                  <div style="font-family:'Cormorant Garamond', serif; font-size:20px; font-weight:600">${escapeHtml(p.name || '(untitled)')}</div>
                  <div style="font-size:13px; font-weight:700; color:var(--cy)">${p.progress || 0}%</div>
                </div>
                <div style="font-size:11px; color:var(--mu); margin-bottom:10px; display:flex; gap:8px; flex-wrap:wrap; align-items:center">
                  ${statusBadge(p.status)}
                  ${p.deadline ? `<span>Due ${fmtShortDate(p.deadline)}</span>` : ''}
                </div>
                <div class="progress"><span style="width:${Math.max(0, Math.min(100, p.progress || 0))}%"></span></div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
      $$('[data-open-project]', el).forEach(r =>
        r.addEventListener('click', () => openProjectPanel(r.dataset.openProject))
      );
    } catch (err) {
      console.error(err);
      el.innerHTML = `<div class="view-empty"><div class="ic">${Icons.alertTriangle()}</div>${escapeHtml(err.message)}</div>`;
    }
  }

  async function openProjectPanel(projectId) {
    openPanel('panel-project');
    E('panel-project-title').textContent = 'Loading…';
    E('panel-project-body').innerHTML = `<div class="view-spinner">Loading…</div>`;
    try {
      const { data: project, error } = await sb
        .from('projects')
        .select('*')
        .eq('id', projectId)
        .maybeSingle();
      if (error) throw error;
      if (!project) {
        E('panel-project-body').innerHTML = `<div class="view-empty">Project not found.</div>`;
        return;
      }
      E('panel-project-title').textContent = project.name || 'Project';

      // Get project messages for milestone history
      const { data: messages } = await sb
        .from('messages')
        .select('text, created_at, sender')
        .eq('project_id', projectId)
        .eq('sender', 'admin')
        .order('created_at', { ascending: false })
        .limit(10);

      E('panel-project-body').innerHTML = `
        <div style="text-align:center; padding:20px 0 24px">
          <div style="font-family:'Cormorant Garamond', serif; font-size:32px; font-weight:600; margin-bottom:6px">${escapeHtml(project.name || '')}</div>
          <div style="display:inline-block; margin-bottom:18px">${statusBadge(project.status)}</div>
          <div style="font-size:48px; font-weight:800; background:linear-gradient(90deg,var(--pk),var(--or),var(--cy)); -webkit-background-clip:text; -webkit-text-fill-color:transparent; background-clip:text; letter-spacing:-1px; line-height:1">${project.progress || 0}%</div>
          <div style="font-size:11px; color:var(--mu); margin-top:6px; letter-spacing:1px; text-transform:uppercase">Complete</div>
          <div class="progress" style="margin:18px 0; max-width:280px; margin-left:auto; margin-right:auto"><span style="width:${Math.max(0, Math.min(100, project.progress || 0))}%"></span></div>
        </div>

        <div class="kv" style="margin-bottom:18px">
          ${project.category ? kvRow('Category', escapeHtml(project.category)) : ''}
          ${project.priority ? kvRow('Priority', statusBadge(project.priority)) : ''}
          ${project.deadline ? kvRow('Deadline', fmtDate(project.deadline)) : ''}
        </div>

        ${project.description ? `<div class="section">
          <div class="section-head"><h2>About this project</h2></div>
          <div class="kv" style="padding:16px"><div style="font-size:14px; line-height:1.6; color:var(--tx); white-space:pre-wrap">${escapeHtml(project.description)}</div></div>
        </div>` : ''}

        ${messages && messages.length ? `<div class="section">
          <div class="section-head"><h2>Recent updates from Craig</h2></div>
          <div class="list-card">
            ${messages.map(m => `
              <div class="msg-row">
                <div class="msg-text">${escapeHtml(m.text)}</div>
                <div class="msg-date">${fmtDate(m.created_at)}</div>
              </div>
            `).join('')}
          </div>
        </div>` : ''}
      `;
    } catch (err) {
      console.error(err);
      E('panel-project-body').innerHTML = `<div class="view-empty"><div class="ic">${Icons.alertTriangle()}</div>${escapeHtml(err.message)}</div>`;
    }
  }

  function kvRow(k, v) {
    return `<div class="kv-row"><span class="k">${escapeHtml(k)}</span><span class="v">${v}</span></div>`;
  }

  // ===================================================================
  // INVOICES
  // ===================================================================
  let cachedSettings = null;
  async function getPaymentHandles() {
    if (cachedSettings) return cachedSettings;
    const { data } = await sb.from('app_settings').select('paypal_handle, cashapp_handle, venmo_handle').eq('id', 1).maybeSingle();
    cachedSettings = data || {};
    return cachedSettings;
  }

  function buildPaypalLink(handle, amount) {
    if (!handle) return null;
    const h = String(handle).trim();
    if (/^https?:\/\//i.test(h)) return h;
    if (h.includes('@')) {
      const params = new URLSearchParams({ cmd: '_xclick', business: h, currency_code: 'USD', amount: String(amount || '') });
      return `https://www.paypal.com/cgi-bin/webscr?${params.toString()}`;
    }
    const clean = h.replace(/^@/, '').replace(/^\$/, '');
    return `https://paypal.me/${clean}/${amount || ''}`;
  }

  async function renderInvoices() {
    const el = E('view-invoices');
    el.innerHTML = `<div class="view-spinner">Loading invoices…</div>`;
    try {
      const data = await KineticAPI.getMyDashboard();
      const handles = await getPaymentHandles();
      if (!data || !data.invoices.length) {
        el.innerHTML = `<div class="view-empty"><div class="ic">${Icons.receipt()}</div>No invoices yet.</div>`;
        return;
      }
      const unpaidTotal = data.invoices.filter(i => i.status === 'unpaid').reduce((s, i) => s + Number(i.amount || 0), 0);
      el.innerHTML = `
        <div style="padding:6px 16px 22px">
          <div class="balance-card" style="background:linear-gradient(135deg,rgba(255,176,32,0.10),rgba(255,107,0,0.10))">
            <div class="label">Outstanding</div>
            <div class="amount" style="background:linear-gradient(90deg,var(--am),var(--or)); -webkit-background-clip:text; -webkit-text-fill-color:transparent; background-clip:text">${fmtCurrency(unpaidTotal)}</div>
            <div class="sub">${data.invoices.length} invoice${data.invoices.length === 1 ? '' : 's'} on file</div>
          </div>

          ${data.invoices.map(inv => invoiceCardHtml(inv, handles)).join('')}
        </div>
      `;
    } catch (err) {
      console.error(err);
      el.innerHTML = `<div class="view-empty"><div class="ic">${Icons.alertTriangle()}</div>${escapeHtml(err.message)}</div>`;
    }
  }

  function invoiceCardHtml(inv, handles) {
    const paypalLink = buildPaypalLink(handles.paypal_handle, inv.amount);
    const cashLink = handles.cashapp_handle ? `https://cash.app/${handles.cashapp_handle.replace(/^\$/, '$')}/${inv.amount}` : null;
    const venmoLink = handles.venmo_handle ? `https://venmo.com/${handles.venmo_handle.replace(/^@/, '')}?txn=pay&amount=${inv.amount}` : null;
    return `
      <div class="project-snapshot" style="margin-bottom:14px; padding:18px">
        <div style="display:flex; justify-content:space-between; align-items:baseline; margin-bottom:6px">
          <div style="font-family:'Cormorant Garamond', serif; font-size:22px; font-weight:600">${escapeHtml(inv.title || 'Invoice')}</div>
          ${statusBadge(inv.status === 'paid' ? 'Paid' : inv.due_date && parseLocalDate(inv.due_date) < new Date() ? 'Overdue' : 'Unpaid')}
        </div>
        <div style="font-size:32px; font-weight:800; color:var(--cy); margin-bottom:4px; letter-spacing:-0.5px">${fmtCurrency(inv.amount)}</div>
        ${inv.due_date ? `<div style="font-size:12px; color:var(--mu); margin-bottom:14px">Due ${fmtDate(inv.due_date)}</div>` : ''}
        ${inv.status === 'unpaid' ? `
          <div class="pay-buttons">
            ${paypalLink ? `<a class="pay-btn" href="${paypalLink}" target="_blank" rel="noopener">PayPal</a>` : ''}
            ${cashLink ? `<a class="pay-btn" href="${cashLink}" target="_blank" rel="noopener">Cash App</a>` : ''}
            ${venmoLink ? `<a class="pay-btn" href="${venmoLink}" target="_blank" rel="noopener">Venmo</a>` : ''}
          </div>
        ` : ''}
      </div>
    `;
  }

  // ===================================================================
  // MESSAGES
  // ===================================================================
  let messagesPollInterval = null;
  let lastMessageCount = 0;

  async function renderMessages() {
    const el = E('view-messages');
    el.innerHTML = `<div class="view-spinner">Loading messages…</div>`;
    try {
      const msgs = await KineticAPI.getMyMessages();
      lastMessageCount = msgs.length;
      el.innerHTML = `
        ${isShow ? '<div class="os-mu" style="padding:14px 20px 0;text-align:center">Brooke, Robin and Craig all see this thread.</div>' : ''}
        <div id="msg-list" style="padding:16px 16px 80px"></div>
      `;
      // Override the global view padding so messages don't hide behind the compose bar
      el.style.paddingBottom = '60px';
      renderMessagesList(msgs);

      // Mark unread admin messages as read
      await KineticAPI.markMessagesRead();
      updateUnreadBadge(0);

      // Ensure compose bar exists
      ensureComposeBar();

      // Light polling for new messages every 8s while on this tab
      if (messagesPollInterval) clearInterval(messagesPollInterval);
      messagesPollInterval = setInterval(async () => {
        if (currentTab !== 'messages') return;
        try {
          const fresh = await KineticAPI.getMyMessages();
          if (fresh.length !== lastMessageCount) {
            lastMessageCount = fresh.length;
            renderMessagesList(fresh);
            await KineticAPI.markMessagesRead();
            updateUnreadBadge(0);
          }
        } catch { /* ignore */ }
      }, 8000);
    } catch (err) {
      console.error(err);
      el.innerHTML = `<div class="view-empty"><div class="ic">${Icons.alertTriangle()}</div>${escapeHtml(err.message)}</div>`;
    }
  }

  function renderMessagesList(msgs) {
    const container = E('msg-list');
    if (!container) return;
    if (!msgs.length) {
      container.innerHTML = `<div class="view-empty" style="margin-top:40px"><div class="ic">${Icons.inbox()}</div>No messages yet. Say hi below.</div>`;
      return;
    }
    container.innerHTML = msgs.map(m => `
      <div class="msg-bubble-wrap from-${m.sender}">
        <div class="msg-bubble">${isShow && m.sender === 'client' && m.author_name ? `<div class="bubble-who">${escapeHtml(m.author_name.split(' ')[0])}</div>` : ''}<div>${escapeHtml(m.text)}</div><div class="bubble-date">${fmtShortDate(m.created_at)}${m.projects?.name ? ` · ${escapeHtml(m.projects.name)}` : ''}</div></div>
      </div>
    `).join('');
    // Scroll to bottom
    requestAnimationFrame(() => {
      const main = document.querySelector('.app-main');
      if (main) main.scrollTop = main.scrollHeight;
    });
  }

  function ensureComposeBar() {
    let bar = document.querySelector('.msg-compose');
    if (bar) {
      bar.style.display = 'flex';
      return;
    }
    bar = document.createElement('div');
    bar.className = 'msg-compose';
    bar.innerHTML = `
      <input type="text" id="msg-input" placeholder="Message Craig…" autocomplete="off">
      <button type="button" class="send-btn" id="msg-send-btn">Send</button>
    `;
    document.body.appendChild(bar);
    E('msg-send-btn').addEventListener('click', sendMsg);
    E('msg-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); sendMsg(); }
    });
  }
  async function sendMsg() {
    const input = E('msg-input');
    const text = (input?.value || '').trim();
    if (!text) return;
    const btn = E('msg-send-btn');
    btn.disabled = true;
    try {
      await KineticAPI.sendMyMessage(text);
      input.value = '';
      const fresh = await KineticAPI.getMyMessages();
      lastMessageCount = fresh.length;
      renderMessagesList(fresh);
    } catch (err) {
      console.error(err);
      alert('Failed to send: ' + err.message);
    } finally {
      btn.disabled = false;
    }
  }

  // ===================================================================
  // CONTRACTS
  // ===================================================================
  async function renderContracts() {
    const el = E('view-contracts');
    el.innerHTML = `<div class="view-spinner">Loading contracts…</div>`;
    try {
      const data = await KineticAPI.getMyDashboard();
      if (!data || !data.contracts.length) {
        el.innerHTML = `<div class="view-empty"><div class="ic">${Icons.fileSignature()}</div>No contracts on file.</div>`;
        return;
      }
      el.innerHTML = `
        <div style="padding:6px 16px 22px">
          ${data.contracts.map(k => `
            <div class="project-snapshot" style="padding:18px; margin-bottom:12px; cursor:pointer" data-contract-id="${k.id}">
              <div style="display:flex; justify-content:space-between; align-items:baseline; margin-bottom:6px">
                <div style="font-family:'Cormorant Garamond', serif; font-size:22px; font-weight:600">${escapeHtml(k.title || 'Contract')}</div>
                ${statusBadge(k.status)}
              </div>
              <div style="font-size:12px; color:var(--mu); margin-top:6px">
                ${k.craig_signed_at ? `Craig signed ${fmtShortDate(k.craig_signed_at)}` : "Awaiting Craig's signature"}
                ·
                ${k.client_signed_at ? `You signed ${fmtShortDate(k.client_signed_at)}` : 'Your signature pending'}
              </div>
            </div>
          `).join('')}
        </div>
      `;
      $$('[data-contract-id]', el).forEach(r =>
        r.addEventListener('click', () => openContractPanel(r.dataset.contractId))
      );
    } catch (err) {
      console.error(err);
      el.innerHTML = `<div class="view-empty"><div class="ic">${Icons.alertTriangle()}</div>${escapeHtml(err.message)}</div>`;
    }
  }

  async function openContractPanel(contractId) {
    openPanel('panel-contract');
    E('panel-contract-title').textContent = 'Loading…';
    E('panel-contract-body').innerHTML = `<div class="view-spinner">Loading…</div>`;
    try {
      const { data: k, error } = await sb.from('contracts').select('*').eq('id', contractId).maybeSingle();
      if (error) throw error;
      if (!k) {
        E('panel-contract-body').innerHTML = `<div class="view-empty">Contract not found.</div>`;
        return;
      }
      E('panel-contract-title').textContent = k.title || 'Contract';

      const clientSigned = !!k.client_sig;

      E('panel-contract-body').innerHTML = `
        <div style="text-align:center; padding:20px 0 24px">
          <div style="font-family:'Cormorant Garamond', serif; font-size:32px; font-weight:600; margin-bottom:10px">${escapeHtml(k.title || 'Contract')}</div>
          <div>${statusBadge(k.status)}</div>
        </div>

        <div class="kv" style="margin-bottom:18px">
          ${kvRow('Status', escapeHtml(k.status))}
          ${k.url ? kvRow('Document', `<a href="${escapeHtml(k.url)}" target="_blank" rel="noopener" style="color:var(--cy)">Open document</a>`) : ''}
        </div>

        <div class="section">
          <div class="section-head"><h2>Craig's signature</h2></div>
          ${k.craig_sig
            ? `<div class="sig-preview"><img src="${k.craig_sig}" alt="Craig's signature"><div style="font-size:11px; color:var(--mu); margin-top:6px">Signed ${k.craig_signed_at ? fmtDate(k.craig_signed_at) : ''}</div></div>`
            : `<div class="sig-preview"><div class="empty">Waiting for Craig to sign first</div></div>`}
        </div>

        <div class="section">
          <div class="section-head"><h2>Your signature</h2></div>
          ${clientSigned
            ? `<div class="sig-preview"><img src="${k.client_sig}" alt="Your signature"><div style="font-size:11px; color:var(--mu); margin-top:6px">${escapeHtml(k.client_name || '')} · Signed ${k.client_signed_at ? fmtDate(k.client_signed_at) : ''}</div></div>`
            : `<button type="button" class="auth-btn" id="open-sign-modal">Sign this contract</button>`
          }
        </div>
      `;

      if (!clientSigned) {
        E('open-sign-modal').addEventListener('click', () => openSignContractModal(k));
      }
    } catch (err) {
      console.error(err);
      E('panel-contract-body').innerHTML = `<div class="view-empty"><div class="ic">${Icons.alertTriangle()}</div>${escapeHtml(err.message)}</div>`;
    }
  }

  function openSignContractModal(contract) {
    openModal({
      title: 'Sign contract',
      body: `
        <div style="font-size:13px; color:var(--mu); margin-bottom:14px; line-height:1.5">By signing below you are agreeing to the terms of <b style="color:var(--tx)">${escapeHtml(contract.title || 'this contract')}</b>.</div>
        <div class="form-grp">
          <label>Your full name</label>
          <input class="inp" name="full_name" value="${escapeHtml(profile.name || '')}" required>
        </div>
        <div class="form-grp">
          <label>Sign below</label>
          <div id="sig-area"></div>
        </div>
        <div class="form-err"></div>
      `,
      onSave: async (fd) => {
        const name = (fd.get('full_name') || '').trim();
        if (!name) throw new Error('Please enter your full name.');
        const sigData = window.__lastSignature;
        if (!sigData) throw new Error('Please sign in the box above.');
        await KineticAPI.clientSignContract(contract.id, sigData, name);
        await openContractPanel(contract.id);
      },
    });
    // Mount the signature canvas
    mountSignatureCanvas(E('sig-area'));
  }

  function mountSignatureCanvas(parent) {
    parent.innerHTML = `
      <div class="sig-wrap"><canvas class="sig-canvas" id="sig-canvas"></canvas></div>
      <div class="sig-actions">
        <button type="button" class="sig-clear" id="sig-clear">Clear</button>
      </div>
    `;
    const canvas = E('sig-canvas');
    const ctx = canvas.getContext('2d');
    function resize() {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.scale(dpr, dpr);
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#F0F1F5';
    }
    resize();
    let drawing = false;
    window.__lastSignature = null;
    const pos = (e) => {
      const r = canvas.getBoundingClientRect();
      const point = e.touches ? e.touches[0] : e;
      return { x: point.clientX - r.left, y: point.clientY - r.top };
    };
    const start = (e) => { drawing = true; const p = pos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); e.preventDefault(); };
    const move = (e) => { if (!drawing) return; const p = pos(e); ctx.lineTo(p.x, p.y); ctx.stroke(); window.__lastSignature = canvas.toDataURL('image/png'); e.preventDefault(); };
    const end = () => { drawing = false; };
    canvas.addEventListener('mousedown', start); canvas.addEventListener('mousemove', move);
    window.addEventListener('mouseup', end);
    canvas.addEventListener('touchstart', start, { passive: false });
    canvas.addEventListener('touchmove', move, { passive: false });
    canvas.addEventListener('touchend', end);
    E('sig-clear').addEventListener('click', () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      window.__lastSignature = null;
    });
  }

  // ---- Boot ----------------------------------------------------------
  E('loading').style.display = 'none';
  E('app-shell').style.display = 'flex';
  await switchTab('overview');

  // Best-effort: register for push notifications (no-op in browser)
  if (window.KineticPush) KineticPush.init().catch(() => {});

  // Pull-to-refresh on the main scroll area
  if (window.KineticPullToRefresh) {
    window.KineticPullToRefresh.attach(
      document.querySelector('.app-main'),
      async () => { await switchTab(currentTab); }
    );
  }
})();

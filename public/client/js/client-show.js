// Off Script inside the Kinetic client portal: approvals (osr_load_me / osr_decide_me), the show
// status, files, schedule and socials. Every decision lands in osr.events, the same history the
// token review page and Craig's admin view read.
window.KineticShow = (function () {
  const HOSTS = [
    { key: 'brooke', name: 'Brooke', color: '#C0275F', soft: '#f6e1e8' },
    { key: 'robin', name: 'Robin', color: '#1F8A92', soft: '#e3eeee' },
  ];
  const STEPS = [
    ['recorded', 'Recorded'],
    ['in_edit', 'In edit'],
    ['in_review', 'Waiting on approval'],
    ['approved', 'Approved'],
    ['published', 'Published'],
  ];
  const LISTEN = [
    ['Spotify', 'https://open.spotify.com/show/18CwBfzeWdiajxZ4DJAagT'],
    ['Apple Podcasts', 'https://podcasts.apple.com/us/podcast/off-script/id6848297131'],
    ['Amazon Music', 'https://music.amazon.com/podcasts/d0362d73-e788-4d57-9e8a-f033f3fe129a'],
    ['Website', 'https://offscriptpodco.com'],
  ];
  const SOCIALS = [
    ['Instagram', '@offscriptpodco', 'https://www.instagram.com/offscriptpodco'],
    ['TikTok', '@off.script.podcas29', 'https://www.tiktok.com/@off.script.podcas29'],
    ['YouTube', '@offscriptpodco', 'https://www.youtube.com/@offscriptpodco'],
    // Facebook is left out until the page's name is changed from its placeholder.
    ['Threads', '@offscriptpodco', 'https://www.threads.net/@offscriptpodco'],
    ['Linktree', 'linktr.ee/offscriptpodco', 'https://linktr.ee/offscriptpodco'],
  ];
  const KIND = { reel: 'Reel', cover: 'Cover', graphic: 'Graphic', episode: 'Episode' };
  const ACT = { upload: 'shared', approve: 'approved', revise: 'asked for revisions', reject: 'rejected', archive: 'archived' };

  let state = null; // last osr_load_me result
  let filter = 'mine';

  const esc = (s) =>
    s === null || s === undefined ? '' : String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const when = (d) => new Date(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

  async function load(force = false) {
    if (state && !force) return state;
    const { data, error } = await sb.rpc('osr_load_me', window.KINETIC_VIEW_AS ? { p_as: window.KINETIC_VIEW_AS } : {});
    if (error) throw error;
    state = data;
    return state;
  }

  const me = () => state?.me?.role;
  const other = () => HOSTS.find((h) => h.key !== me());
  const waitingOnMe = (it) => it.status !== 'approved' && !it[me()];
  const waitingOnOther = (it) => it.status !== 'approved' && it[me()] && !it[other().key];

  function counts() {
    const items = state?.items || [];
    return {
      mine: items.filter(waitingOnMe).length,
      theirs: items.filter(waitingOnOther).length,
      changes: items.filter((i) => i.status === 'changes').length,
      approved: items.filter((i) => i.status === 'approved').length,
      all: items.length,
    };
  }

  function statusPill(it) {
    if (it.status === 'approved') return '<span class="badge complete">Approved</span>';
    if (it.status === 'changes') return '<span class="badge in-progress">Revisions requested</span>';
    if (waitingOnMe(it)) return '<span class="badge in-review">Needs your review</span>';
    return `<span class="badge sent">Waiting on ${esc(other().name)}</span>`;
  }

  function decisionLabel(d) {
    if (d === 'approve') return '<b class="os-ok">Approved</b>';
    if (d === 'revise') return '<b class="os-warn">Asked for revisions</b>';
    if (d === 'reject') return '<b class="os-bad">Rejected</b>';
    return '<span class="os-mu">Not reviewed yet</span>';
  }

  // ---- Home: the show at a glance ------------------------------------------
  function stepBar(value) {
    const at = STEPS.findIndex(([k]) => k === value);
    return `<div class="os-steps">${STEPS.map(
      ([, label], i) => `<div class="os-step ${i < at ? 'done' : i === at ? 'now' : ''}"><i></i><span>${label}</span></div>`
    ).join('')}</div>`;
  }

  function nextEvent() {
    const now = Date.now();
    return (state?.show?.schedule || [])
      .filter((e) => new Date(e.starts_at).getTime() > now - 3600e3)
      .sort((a, b) => new Date(a.starts_at) - new Date(b.starts_at));
  }

  function homeBlocks() {
    const s = state.show || {};
    const events = nextEvent();
    const ev = (e) => {
      const d = new Date(e.starts_at);
      return `<div class="os-ev"><div class="os-ev-day">${d.toLocaleDateString(undefined, { weekday: 'short' })}<b>${d.getDate()}</b></div>
        <div><div class="os-ev-t">${esc(e.title)}</div><div class="os-mu">${d.toLocaleDateString(undefined, { month: 'long', day: 'numeric' })}, ${d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', timeZoneName: 'short' })}${e.where ? `, ${esc(e.where)}` : ''}</div></div></div>`;
    };
    return `
      <div class="sec-label">Your show</div>
      <div class="project-snapshot os-card">
        <div class="os-row"><div class="ps-name">Episode 1</div><span class="os-mu">${esc(STEPS.find(([k]) => k === s.ep1_status)?.[1] || '')}</span></div>
        ${stepBar(s.ep1_status)}
        <div class="os-row" style="margin-top:16px"><div class="ps-name">Trailer</div><span class="os-mu">${esc(STEPS.find(([k]) => k === s.trailer_status)?.[1] || '')}</span></div>
        ${stepBar(s.trailer_status)}
        <div class="os-chips">${LISTEN.map(([n, u]) => `<a class="os-chip" href="${u}" target="_blank" rel="noopener">${n}</a>`).join('')}</div>
      </div>

      <div class="sec-label">Coming up</div>
      <div class="project-snapshot os-card">${events.length ? events.slice(0, 3).map(ev).join('') : '<div class="os-mu">Nothing on the calendar yet.</div>'}</div>

      <div class="sec-label">Files</div>
      <div class="list-card">${(s.files || []).map((f) => `
        <a class="list-row os-link" href="${esc(f.url)}" target="_blank" rel="noopener">
          <div><div class="os-link-t">${esc(f.name)}</div><div class="os-mu">${esc(f.note || '')}</div></div><span class="ac-chev">›</span>
        </a>`).join('')}</div>

      <div class="sec-label">Socials</div>
      <div class="os-grid">${SOCIALS.map(([n, h, u]) => `
        <a class="os-tile" href="${u}" target="_blank" rel="noopener"><div class="os-link-t">${n}</div><div class="os-mu">${esc(h)}</div></a>`).join('')}</div>
    `;
  }

  // ---- Approvals list ------------------------------------------------------
  function renderApprovals(el, openItem) {
    const c = counts();
    const pills = [
      ['mine', 'Needs your review', c.mine],
      ['theirs', `Waiting on ${other().name}`, c.theirs],
      ['changes', 'Revisions requested', c.changes],
      ['approved', 'Approved', c.approved],
      ['all', 'All', c.all],
    ];
    const pass = {
      mine: waitingOnMe,
      theirs: waitingOnOther,
      changes: (i) => i.status === 'changes',
      approved: (i) => i.status === 'approved',
      all: () => true,
    }[filter];
    const items = state.items.filter(pass);
    el.innerHTML = `
      <div style="padding:6px 16px 22px">
        <div class="os-intro">You and ${esc(other().name)} each approve on your own, and nothing goes out until you both say yes.
          Each piece includes ${state.revision_limit} rounds of revisions; each round after that is $${state.extra_round_fee}.</div>
        <div class="os-pills">${pills.map(([k, l, n]) => `<button class="os-pill ${k === filter ? 'on' : ''}" data-f="${k}">${esc(l)} <b>${n}</b></button>`).join('')}</div>
        ${items.length ? `<div class="list-card">${items.map((it) => `
          <div class="list-row os-item" data-item="${it.id}">
            <div class="os-thumb os-k-${esc(it.kind)}">${esc(KIND[it.kind] || it.kind)}</div>
            <div style="flex:1;min-width:0">
              <div class="os-item-t">${esc(it.title)}</div>
              <div class="os-item-m">${statusPill(it)}<span>Version ${it.current.version_no}</span><span>Revisions ${it.rounds_used} of ${it.rounds_limit}</span></div>
              <div class="os-dots">${HOSTS.map((h) => `<span><i style="background:${h.color}"></i>${h.name}: ${decisionLabel(it[h.key])}</span>`).join('')}</div>
            </div>
            <span class="ac-chev">›</span>
          </div>`).join('')}</div>`
          : `<div class="view-empty"><div class="ic">${Icons.checkCircle()}</div>Nothing here right now.</div>`}
      </div>`;
    el.querySelectorAll('[data-f]').forEach((b) =>
      b.addEventListener('click', () => {
        filter = b.dataset.f;
        renderApprovals(el, openItem);
      })
    );
    el.querySelectorAll('[data-item]').forEach((r) => r.addEventListener('click', () => openItem(Number(r.dataset.item))));
  }

  // ---- One piece: preview, both hosts, decide, history ----------------------
  function previewSrc(url) {
    const m = String(url || '').match(/\/file\/d\/([^/]+)/);
    return m ? `https://drive.google.com/file/d/${m[1]}/preview` : null;
  }

  function renderItem(body, itemId, onChanged) {
    const it = state.items.find((i) => i.id === itemId);
    if (!it) {
      body.innerHTML = '<div class="view-empty">This piece is no longer on your list.</div>';
      return;
    }
    const src = previewSrc(it.current.preview_url);
    const locked = it.status === 'approved';
    const mine = it[me()];
    const nextRound = it.rounds_used + 1;
    const hint = it.current_has_changes
      ? 'This joins the revision round already open on this version.'
      : nextRound > it.rounds_limit
        ? `This starts revision round ${nextRound}, past the ${it.rounds_limit} included, at $${state.extra_round_fee}.`
        : `This uses revision round ${nextRound} of ${it.rounds_limit}.`;
    body.innerHTML = `
      <div class="os-item-head">
        <div class="os-item-big">${esc(it.title)}</div>
        <div class="os-item-m" style="justify-content:center">${statusPill(it)}<span>${esc(KIND[it.kind] || it.kind)}</span><span>Version ${it.current.version_no}</span></div>
        <div class="os-mu" style="margin-top:6px">Revisions used: <b style="color:var(--tx)">${it.rounds_used} of ${it.rounds_limit}</b>${it.extra_fee ? `, extra rounds $${it.extra_fee}` : ''}</div>
      </div>
      ${it.description ? `<div class="os-desc">${esc(it.description)}</div>` : ''}
      ${it.current.note ? `<div class="os-note"><b>From Kinetic:</b> ${esc(it.current.note)}</div>` : ''}
      ${src ? `<div class="os-frame ${it.kind === 'reel' ? 'tall' : ''}"><iframe src="${src}" allow="autoplay" allowfullscreen loading="lazy"></iframe></div>` : ''}
      <a class="os-open" href="${esc(it.current.preview_url)}" target="_blank" rel="noopener">Open version ${it.current.version_no} in a new tab</a>

      <div class="os-hosts">${HOSTS.map((h) => `
        <div class="os-host ${h.key === me() ? 'me' : ''}" style="--hc:${h.color}">
          <div class="os-host-n">${h.name}${h.key === me() ? ' (you)' : ''}</div>
          <div>${decisionLabel(it[h.key])}</div>
          ${h.key === me() && !locked && !state.me.previewing ? `
            <div class="os-acts">
              <button class="os-btn ok" data-act="approve"${mine === 'approve' ? ' disabled' : ''}>${mine === 'approve' ? 'Approved' : 'Approve'}</button>
              <button class="os-btn warn" data-act="revise">Request revisions</button>
              <button class="os-btn bad" data-act="reject">Reject</button>
            </div>
            <div class="os-form" hidden>
              <textarea class="inp" rows="3" placeholder="What should change?"></textarea>
              <div class="os-mu" style="margin:6px 0 10px">${hint}</div>
              <button class="os-btn ok" data-send>Send</button> <button class="os-btn ghost" data-cancel>Cancel</button>
            </div>` : ''}
        </div>`).join('')}</div>
      ${locked ? '<div class="os-mu" style="text-align:center;margin:12px 0">You both approved this version, so it is locked.</div>' : ''}

      <div class="section" style="margin-top:22px"><div class="section-head"><h2>History</h2></div>
        <div class="list-card">${[...it.events].reverse().map((e) => `
          <div class="msg-row"><div class="msg-text"><b>${esc(e.actor_name)}</b> ${ACT[e.action] || esc(e.action)}${e.version_no ? ` version ${e.version_no}` : ''}${e.note ? `: “${esc(e.note)}”` : ''}</div>
          <div class="msg-date">${when(e.created_at)}</div></div>`).join('')}</div>
      </div>`;

    const form = body.querySelector('.os-form');
    let pending = null;
    async function send(action, note) {
      body.querySelectorAll('button').forEach((b) => (b.disabled = true));
      try {
        const { data, error } = await sb.rpc('osr_decide_me', { p_item: it.id, p_version: it.current.id, p_action: action, p_note: note || '' });
        if (error) throw error;
        state.items = state.items.map((x) => (x.id === it.id ? data : x));
        renderItem(body, itemId, onChanged);
        onChanged && onChanged();
      } catch (err) {
        alert(err.message || 'That did not save. Try again.');
        body.querySelectorAll('button').forEach((b) => (b.disabled = false));
      }
    }
    body.querySelectorAll('[data-act]').forEach((b) =>
      b.addEventListener('click', () => {
        if (b.dataset.act === 'approve') return send('approve');
        pending = b.dataset.act;
        form.hidden = false;
        form.querySelector('textarea').placeholder = pending === 'reject' ? 'Why are you rejecting this?' : 'What should change?';
        form.querySelector('textarea').focus();
      })
    );
    form?.querySelector('[data-cancel]').addEventListener('click', () => (form.hidden = true));
    form?.querySelector('[data-send]').addEventListener('click', () => {
      const note = form.querySelector('textarea').value.trim();
      if (!note) return alert('Add a short note so Kinetic knows what to change.');
      send(pending, note);
    });
  }

  return { load, counts, homeBlocks, renderApprovals, renderItem, me: () => state?.me };
})();

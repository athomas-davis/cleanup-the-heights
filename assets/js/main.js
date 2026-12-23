/* Clean Up the Heights — page content, links and navigation. */
(function () {
  const C = window.COHI_CONFIG, D = window.COHI_DATA, P = window.COHI_PROGRESS || {};
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const I = window.ICON;
  window.COHI_UTIL = { esc };

  // links from config
  const hrefs = {
    '.js-dashboard': C.dashboardUrl, '.js-311-portal': D.LINKS.portal311, '.js-311-app': D.LINKS.app311,
    '.js-311-about': D.LINKS.about311, '.js-adopt': D.LINKS.adoptABlock, '.js-helping': D.LINKS.helpingHand,
    '.js-resolution': D.LINKS.resolution, '.js-report': D.LINKS.report, '.js-anc': C.commissionUrl, '.js-cleanuplog': D.LINKS.cleanupLog,
    '.js-contact': 'mailto:' + C.contactEmail + '?subject=' + encodeURIComponent('Clean Up the Heights')
  };
  Object.keys(hrefs).forEach(sel => $$(sel).forEach(a => { a.href = hrefs[sel]; }));

  // mobile nav
  const btn = $('#menuBtn'), nav = $('#nav');
  if (btn && nav) {
    btn.addEventListener('click', () => { const o = nav.classList.toggle('open'); btn.setAttribute('aria-expanded', o ? 'true' : 'false'); });
    $$('a', nav).forEach(a => a.addEventListener('click', () => { nav.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); }));
  }

  // floating nav: solidify on scroll
  const cap = $('.capsule');
  if (cap) {
    let lastY = window.scrollY;
    const wrap = cap.parentElement;
    const f = () => {
      const y = window.scrollY;
      cap.classList.toggle('scrolled', y > 40);
      // tuck the bar away while scrolling down, bring it back on the way up
      if (!(nav && nav.classList.contains('open'))) wrap.classList.toggle('hide', y > 320 && y > lastY + 2);
      if (y < lastY - 2 || y < 320) wrap.classList.remove('hide');
      lastY = y;
    };
    f(); window.addEventListener('scroll', f, { passive: true });
  }

  // live ticker — duplicated once so the loop is seamless
  const tk = $('#ticker');
  window.setTicker = function (items) {
    if (!tk) return;
    const html = items.map(x => '<span><b>' + esc(x[0]) + '</b>' + esc(x[1]) + '</span>').join('');
    tk.innerHTML = html + html.replace(/<span>/g, '<span aria-hidden="true">');
  };
  if (tk) tk.innerHTML = tk.innerHTML + tk.innerHTML.replace(/<span>/g, '<span aria-hidden="true">');

  // hero tiles (swap in photos via config.heroPhotos)
  const col = $('#collage');
  if (col) {
    const photos = C.heroPhotos || [];
    const tiles = [
      { cap: 'Tree box care', icon: 'tree', g: 'g-coral' },
      { cap: 'Alley cleanups, block by block', icon: 'broom', g: 'g-sun' },
      { cap: 'Neighbors on the Civic Plaza', icon: 'users', g: 'g-sky' },
      { cap: 'Murals and public art', icon: 'art', g: 'g-plum' }
    ];
    col.innerHTML = tiles.map(t => '<div class="tile-photo ' + t.g + '">' + I(t.icon) + '<span>' + esc(t.cap) + '</span></div>').join('');
    Array.from(col.children).forEach((el, i) => {
      if (!photos[i]) return;
      const img = new Image();
      img.onload = () => { el.style.backgroundImage = 'url("' + photos[i] + '")'; el.classList.add('has-photo'); };
      img.src = photos[i];
    });
  }

  // agencies & partners: list + tiles
  const tones = { forest: 't-coral', brick: 't-rasp', mustard: 't-sun', sky: 't-sky' };
  const al = $('#agencyList'), at = $('#agencyTiles');
  if (al) al.innerHTML = D.AGENCIES.map(a =>
    '<li><span class="ag-dot ' + tones[a.tone] + '">' + I(a.icon) + '</span><div><h3>' + esc(a.name) + (a.name.toUpperCase().indexOf(a.abbr) === -1 && a.abbr.length <= 9 ? ' <span>(' + esc(a.abbr.replace(' · ', '/')) + ')</span>' : '') + '</h3><p>' + esc(a.line) + '</p></div></li>').join('');
  if (at) at.innerHTML = D.AGENCIES.map(a =>
    '<div class="ag-tile"><span class="ag-circle ' + tones[a.tone] + '">' + I(a.icon) + '</span><h4>' + esc(a.abbr) + '</h4><ul>' + a.tile.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></div>').join('');

  // partnership band
  window.renderLockups($('#logoRow'), D.LOCKUPS);

  // plan program targets
  const tg = $('#programs');
  if (tg) tg.innerHTML = D.PROGRAMS.map(p => '<div class="pstat"><b>' + esc(p.target) + '</b><span>' + esc(p.t) + '</span></div>').join('');

  // Commission-posted cleanups
  const el = $('#eventList');
  if (el) {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const up = (P.cleanups || []).filter(e => { const d = new Date(e.date + 'T12:00:00'); return !isNaN(d) && d >= today; })
      .sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3);
    el.innerHTML = up.length
      ? up.map(e => {
          const d = new Date(e.date + 'T12:00:00');
          return '<li><b>' + esc(d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) + (e.start ? ' · ' + e.start : '')) + '</b> — ' + esc(e.title) +
            (e.meet ? ' · ' + esc(e.meet) : '') + (e.rsvp ? ' · <a href="' + esc(e.rsvp) + '">RSVP</a>' : '') + '</li>';
        }).join('')
      : '<li>Nothing posted right now — sign up and you’ll hear about the next one.</li>';
  }

  // ---------------------------------------------------------- project at a glance
  const fmtD = (iso) => { const d = new Date(iso + 'T12:00:00'); return isNaN(d) ? iso : d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }); };
  const cur = Math.min(Math.max(+P.currentPhase || 1, 1), D.PHASES.length);
  const stateOf = (ph) => ph.ongoing ? (cur >= 2 ? 'ongoing' : 'upcoming') : ph.n < cur ? 'done' : ph.n === cur ? 'now' : ph.n === cur + 1 ? 'next' : 'upcoming';
  const stateLabel = { done: 'Complete', now: 'In progress', next: 'Up next', upcoming: 'Upcoming', ongoing: 'Ongoing' };
  const nowPh = D.PHASES.find(p => p.n === cur), nextPh = D.PHASES.find(p => !p.ongoing && p.n === cur + 1);
  if ($('#gsN')) {
    $('#gsN').textContent = cur;
    if ($('#contactLink')) $('#contactLink').textContent = C.contactEmail;
    $('#gsT').textContent = nowPh.t;
    $('#gsD').textContent = nowPh.d;
    $('#gsNext').textContent = nextPh ? nextPh.t + ' · ' + nextPh.when : 'Quarterly reporting';
    if (P.lastReport) $('#gsPill').insertAdjacentHTML('afterend', '<p class="gs-rep">Last quarterly report: ' + esc(fmtD(P.lastReport)) + '</p>');
  }
  const ph = $('#phases');
  if (ph) {
    ph.style.setProperty('--fill', Math.max(0, (cur - 1) / (D.PHASES.length - 1)) * 100 + '%');
    ph.innerHTML = D.PHASES.map(p => {
      const st = stateOf(p);
      return '<li class="ph ph-' + st + '"><span class="ph-dot">' + (st === 'done' ? I('check') : I(p.icon)) + '</span>' +
        '<p class="ph-st">' + esc(stateLabel[st]) + '</p><h3><span>' + p.n + '</span>' + esc(p.t) + '</h3><p class="ph-when">' + esc(p.when) + '</p><p class="ph-d">' + esc(p.d) + '</p></li>';
    }).join('');
  }
  const up = $('#updates');
  if (up) up.innerHTML = (P.updates || []).slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4).map(u =>
    '<li><time datetime="' + esc(u.date) + '">' + esc(fmtD(u.date)) + '</time><b>' + (u.link ? '<a href="' + esc(u.link) + '" target="_blank" rel="noopener">' + esc(u.title) + '</a>' : esc(u.title)) + '</b><p>' + esc(u.body) + '</p></li>').join('') || '<li><p>Updates will post here.</p></li>';

  // ---------------------------------------------------------- rotation board
  const br = $('#boardRows');
  if (br) {
    const sch = P.schedule || {};
    const chip = (st) => { const k = String(st || 'Planning').toLowerCase(); return k.indexOf('pilot') > -1 ? 'st-pilot' : k.indexOf('active') > -1 || k.indexOf('rotation') > -1 ? 'st-active' : k.indexOf('pause') > -1 ? 'st-pause' : 'st-plan'; };
    br.innerHTML = D.SUBAREAS.map(z => {
      const x = sch[z.id] || {};
      const nx = x.next ? new Date(x.next + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'TBD';
      return '<button type="button" class="board-row" role="row" data-sub="' + z.id + '" style="--z:' + z.color + '">' +
        '<span role="cell" class="bz"><i>' + z.id + '</i></span>' +
        '<span role="cell" class="bn"><b>' + esc(z.short || z.name) + '</b><small>' + esc(z.focus) + '</small></span>' +
        '<span role="cell" class="bd" data-k="Districts">' + z.smds.map(m => m.replace('1A', '')).join(' · ') + '</span>' +
        '<span role="cell" class="bs" data-k="Status"><em class="' + chip(x.status) + '">' + esc(x.status || 'Planning') + '</em></span>' +
        '<span role="cell" class="br" data-k="Rotation">' + esc(x.rotation || 'To be set') + '</span>' +
        '<span role="cell" class="bx" data-k="Next"><span class="flap">' + esc(nx).split('').map(c => '<span>' + (c === ' ' ? '&nbsp;' : c) + '</span>').join('') + '</span></span></button>';
    }).join('');
    if (P.lastReport) $('#boardUpd').textContent = 'Updated with the ' + fmtD(P.lastReport) + ' quarterly report';
    br.addEventListener('click', e => {
      const b = e.target.closest('.board-row'); if (!b) return;
      if (window.COHI_SELECT) window.COHI_SELECT(b.dataset.sub);
      const m = $('.map-stage'); if (m) m.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }

  // ---------------------------------------------------------- toolkit & FAQ
  const kit = $('#kit');
  if (kit) kit.innerHTML = D.TOOLKIT.map(k => {
    const href = k.href || D.LINKS[k.key] || '#', ext = /^https?:/.test(href) || /\.pdf$/.test(href);
    return '<a class="kit-card" href="' + esc(href) + '"' + (ext ? ' target="_blank" rel="noopener"' : '') + '><span class="kit-ico ' + k.tone + '">' + I(k.icon) + '</span>' +
      '<span class="kit-kind">' + esc(k.kind) + '</span><h3>' + esc(k.t) + '</h3><p>' + esc(k.d) + '</p><span class="kit-go">' + (k.kind === 'PDF' ? 'Download' : k.kind === 'Print' ? 'Open & print' : 'Open') + I(k.kind === 'PDF' ? 'download' : 'arrow') + '</span></a>';
  }).join('');
  const fq = $('#faqList');
  if (fq) fq.innerHTML = D.FAQ.map((f, i) => '<details class="qa"' + (i === 0 ? ' open' : '') + '><summary><span>' + esc(f.q) + '</span><i class="qa-x" aria-hidden="true"></i></summary><p>' + esc(f.a) + '</p></details>').join('');

  // ---------------------------------------------------------- hero block check
  const bc = $('#blockCheck');
  if (bc) bc.addEventListener('submit', e => {
    e.preventDefault();
    const v = $('#bcAddr').value.trim();
    const m = $('#block'); if (m) m.scrollIntoView({ behavior: 'smooth' });
    if (v.length >= 3 && window.COHI_LOOKUP) setTimeout(() => window.COHI_LOOKUP(v), 450);
    else setTimeout(() => { const a = $('#addr'); if (a) a.focus({ preventScroll: true }); }, 600);
  });

  window.paintIcons();
})();

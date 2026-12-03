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
    '.js-resolution': D.LINKS.resolution, '.js-report': D.LINKS.report, '.js-anc': C.commissionUrl,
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

  window.paintIcons();
})();

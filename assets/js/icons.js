/* Clean Up the Heights — a small set of line icons (24×24, stroke = currentColor). */
(function () {
  const P = {
    hands: '<path d="M7 11V7a2 2 0 0 1 4 0v4"/><path d="M11 9V5a2 2 0 0 1 4 0v6"/><path d="M15 8a2 2 0 0 1 4 0v5a7 7 0 0 1-7 7h-1a6 6 0 0 1-5-2.7L3.4 13a2 2 0 0 1 3.2-2.4L8 12"/>',
    chart: '<path d="M21 12A9 9 0 1 1 12 3v9z"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15z"/>',
    hand: '<path d="M18 11V6a2 2 0 0 0-4 0v1"/><path d="M14 10V4a2 2 0 0 0-4 0v2"/><path d="M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.9-6-2.4l-3.6-3.6a2 2 0 0 1 2.8-2.8L7 15"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    broom: '<path d="m13 11 8-8"/><path d="M9.5 9.5 14.5 14.5"/><path d="M4 15c2-1 4-3.5 5.5-5.5l5 5C12.5 16 10 18 9 20c-1.5-.5-4.5-3.5-5-5z"/><path d="m6 17-2 2"/>',
    truck: '<path d="M3 6h11v10H3z"/><path d="M14 9h4l3 3v4h-7z"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
    trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M6 6l1 14h10l1-14"/><path d="M10 10v6M14 10v6"/>',
    spray: '<rect x="5" y="9" width="8" height="12" rx="1.5"/><path d="M7 9V6h4v3"/><path d="M11 4h2"/><path d="M16 4h.01M19 4h.01M16 7h.01M19 7h.01M19 10h.01"/>',
    leaf: '<path d="M11 20A7 7 0 0 1 4 13c0-6 5-9 16-10-1 11-4 17-9 17z"/><path d="M4 21c3-5 6-8 10-10"/>',
    road: '<path d="M6 21 9 3"/><path d="M18 21 15 3"/><path d="M12 5v2M12 11v2M12 17v2"/>',
    rat: '<path d="M3 15c0-3.5 3-6 7-6 3.5 0 6 2 7 4l3 1-2 2H7"/><path d="M7 16c-2 0-4 1-4 3"/><circle cx="15" cy="12.5" r=".6"/><path d="M12 9.5 11 7"/>',
    lamp: '<path d="M12 22V9"/><path d="M8 22h8"/><path d="M7 9h10l-2-5H9z"/><path d="M10 12h4"/>',
    tree: '<path d="M12 22v-6"/><path d="M12 2 6 10h3l-4 6h14l-4-6h3z"/>',
    art: '<circle cx="12" cy="12" r="9"/><circle cx="8" cy="10" r="1.2"/><circle cx="12" cy="7.5" r="1.2"/><circle cx="16" cy="10" r="1.2"/><path d="M13 21a2 2 0 0 1 0-4 2 2 0 0 0 0-4h-1"/>',
    building: '<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M9 7h1M14 7h1M9 11h1M14 11h1M9 15h1M14 15h1"/><path d="M10 21v-3h4v3"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7"/><path d="M18 14a6 6 0 0 1 3.5 6"/>',
    pin: '<path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
    sprout: '<path d="M12 21v-9"/><path d="M12 12c0-4-3-7-8-7 0 4 3 7 8 7z"/><path d="M12 14c0-4 3-7 8-7 0 4-3 7-8 7z"/>',
    bag: '<path d="M6 8h12l-1 13H7z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
    block: '<path d="M3 7h18M3 17h18"/><path d="M7 3v18M17 3v18"/>',
    shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
    map: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/>',
    store: '<path d="M4 10v10h16V10"/><path d="M3 4h18l-1 6H4z"/><path d="M10 20v-5h4v5"/>',
    doc: '<path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4"/><path d="M9 12h6M9 16h6"/>',
    print: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 14h12v7H6z"/>',
    phone: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
    arrow: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
    check: '<path d="m5 12 5 5 9-10"/>',
    loop: '<path d="M4 12a8 8 0 0 1 14-5.3L20 9"/><path d="M20 4v5h-5"/><path d="M20 12a8 8 0 0 1-14 5.3L4 15"/><path d="M4 20v-5h5"/>',
    flag: '<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>',
    megaphone: '<path d="M3 10v4h3l7 5V5L6 10z"/><path d="M17 8a5 5 0 0 1 0 8"/>',
    download: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M4 21h16"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'
  };
  window.ICON = function (name, cls) {
    return '<svg class="ico' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[name] || '') + '</svg>';
  };
  // "In coordination with" band: grayscale monogram lockups (no agency artwork).
  window.renderLockups = function (el, list) {
    if (!el) return;
    const esc = (v) => String(v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    // ANC 1A shows its logo alone; the logo already carries the name.
    el.innerHTML = list.map(l => l.mark === 'anc' ? '<li class="lockup has-logo"><img class="lk-logo lk-anc" src="assets/img/anc1a-logo-240.png" alt="' + esc(l.top + ' ' + l.main) + '"></li>' : '<li class="lockup">' +
      '<span class="lk-mark">' + esc(l.mark) + '</span>' +
      '<span class="lk-text"><small>' + esc(l.top) + '</small><b>' + esc(l.main) + '</b></span></li>').join('');
    // Real agency logos: if assets/img/partners/<file> exists, it replaces the text badge.
    Array.from(el.children).forEach((li, i) => {
      const l = list[i]; if (!l || !l.logo) return;
      const img = new Image();
      img.onload = () => {
        if (l.logoText) { const mk = li.querySelector('.lk-mark'); li.classList.add('with-logo'); mk.className = 'lk-mark lk-img lk-logo-mark'; mk.innerHTML = '<img src="' + esc(l.logo) + '" alt="">'; return; }
        li.classList.add('has-logo'); li.innerHTML = '<img class="lk-logo" src="' + esc(l.logo) + '" alt="' + esc((l.top + ' ' + l.main).trim()) + '">';
      };
      img.src = l.logo;
    });
  };
  window.paintIcons = function (root) {
    (root || document).querySelectorAll('i[data-icon]').forEach(el => { el.outerHTML = window.ICON(el.dataset.icon, el.className); });
  };
})();

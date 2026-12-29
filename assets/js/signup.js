/* Clean Up the Heights — volunteer sign-up. */
(function () {
  const C = window.COHI_CONFIG, D = window.COHI_DATA, I = window.ICON;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const params = new URLSearchParams(location.search);

  // links
  $$('.js-anc').forEach(a => { a.href = C.commissionUrl; });
  $$('.js-311-portal').forEach(a => { a.href = D.LINKS.portal311; });
  $$('.js-contact').forEach(a => { a.href = 'mailto:' + C.contactEmail + '?subject=' + encodeURIComponent('Clean Up the Heights volunteering'); });

  // ---- build choices ----
  const smdSel = $('#smd');
  smdSel.insertAdjacentHTML('beforeend', Object.keys(D.ROSTER).map(id => '<option value="' + id + '">' + id + '</option>').join('') + '<option value="unsure">Not sure</option>');

  $('#zones').innerHTML = D.SUBAREAS.map(s =>
    '<label class="zone" style="--z:' + s.color + '"><input type="radio" name="zone" value="' + s.id + '" required><span class="zone-in"><i>' + s.id + '</i><b>' + esc(s.name) + '</b><small>' + esc(s.focus) + '</small></span></label>').join('') +
    '<label class="zone" style="--z:#5f7385"><input type="radio" name="zone" value="Anywhere"><span class="zone-in"><i>FLEXIBLE</i><b>Anywhere it’s needed</b><small>Match me wherever volunteers are short.</small></span></label>';

  $('#interests').innerHTML = D.INTERESTS.map(x =>
    '<label class="ichip"><input type="checkbox" name="interests" value="' + esc(x.v) + '"><span>' + I(x.icon) + esc(x.v) + '</span></label>').join('');
  $('#avail').innerHTML = D.AVAILABILITY.map(a => '<label><input type="checkbox" name="availability" value="' + esc(a) + '"><span>' + esc(a) + '</span></label>').join('');
  window.renderLockups($('#logoRow'), D.LOCKUPS);
  window.paintIcons();

  // ---- SMD ↔ zone hints ----
  function onSmd() {
    const id = smdSel.value, r = D.ROSTER[id];
    $('#comName').value = r ? r.name + ' · ' + id + '@anc.dc.gov' : '';
    const subs = D.SUBAREAS.filter(s => s.smds.indexOf(id) !== -1);
    $$('.zone').forEach(z => z.classList.toggle('suggested', subs.some(s => s.id === z.querySelector('input').value)));
    $('#zoneHint').textContent = subs.length
      ? 'SMD ' + id + ' is part of subarea' + (subs.length > 1 ? 's ' : ' ') + subs.map(s => s.id).join(', ') + ' — highlighted below. You can pick any zone.'
      : 'Choose the subarea you’d most like to work in.';
    if (subs.length === 1 && !$('input[name="zone"]:checked')) subs[0] && ($('input[name="zone"][value="' + subs[0].id + '"]').checked = true);
  }
  smdSel.addEventListener('change', onSmd);
  $('#groupSel').addEventListener('change', e => $('#groupSizeWrap').classList.toggle('hidden', !e.target.value));

  // prefill from links on the main site (?zone=B&smd=1A06)
  if (D.ROSTER[params.get('smd')]) { smdSel.value = params.get('smd'); onSmd(); }
  const pz = params.get('zone');
  if (pz) { const r = $('input[name="zone"][value="' + pz + '"]'); if (r) r.checked = true; }
  if (params.get('pledge') === '1') { $('#pledge').checked = true; const cap = $('input[name="interests"][value="Being a block captain"]'); if (cap) cap.checked = true; }

  // ---- address lookup (DC Master Address Repository) — only block + SMD are kept ----
  const ABBR = { ST: 'STREET', STR: 'STREET', AVE: 'AVENUE', AV: 'AVENUE', RD: 'ROAD', PL: 'PLACE', DR: 'DRIVE', CT: 'COURT', TER: 'TERRACE', LN: 'LANE', CIR: 'CIRCLE', SQ: 'SQUARE' };
  let sugg = [], tmr, block = '';
  async function lookup(text) {
    const tokens = text.toUpperCase().replace(/[.,#]/g, ' ').split(/\s+/).filter(Boolean).map(w => ABBR[w] || w);
    const u = new URL(C.gis.base + '/Location_WebMercator/MapServer/0/query');
    Object.entries({ where: tokens.map(t => "UPPER(ADDRESS) LIKE UPPER('%" + t.replace(/'/g, "''") + "%')").join(' AND ') || '1=0',
      outFields: 'ADDRESS,SMD,ANC', returnGeometry: 'false', orderByFields: 'ADDRESS', resultRecordCount: 6, f: 'json' }).forEach(([k, v]) => u.searchParams.set(k, v));
    const res = await fetch(u.toString());
    const j = await res.json();
    return (j.features || []).map(f => ({ label: f.attributes.ADDRESS, smd: String(f.attributes.SMD || '').replace(/^SMD\s*/i, '').trim().toUpperCase(), anc: String(f.attributes.ANC || '').replace(/^ANC\s*/i, '') }));
  }
  const title = (s) => s.toLowerCase().replace(/\b([a-z])/g, m => m.toUpperCase()).replace(/\b(Nw|Ne|Sw|Se)\b/g, m => m.toUpperCase());
  function toBlock(label) {
    const m = String(label).match(/^(\d+)\s+(.+)$/);
    return m ? (Math.floor(+m[1] / 100) * 100) + ' block of ' + title(m[2]) : title(label);
  }
  const inp = $('#addr'), list = $('#addrList');
  function show() {
    if (!sugg.length) { list.hidden = true; return; }
    list.innerHTML = sugg.map((s, i) => '<li data-i="' + i + '"><span>' + esc(s.label) + '</span><span class="smd">' + esc(s.smd) + '</span></li>').join('');
    list.hidden = false;
  }
  inp.addEventListener('input', () => {
    clearTimeout(tmr);
    const v = inp.value.trim();
    if (v.length < 3) { sugg = []; show(); return; }
    tmr = setTimeout(async () => { try { sugg = await lookup(v); } catch (e) { sugg = []; } show(); }, 260);
  });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (sugg[0]) pick(sugg[0]); } });
  list.addEventListener('click', e => { const li = e.target.closest('li'); if (li) pick(sugg[+li.dataset.i]); });
  document.addEventListener('click', e => { if (!e.target.closest('.su-search')) list.hidden = true; });
  function pick(a) {
    list.hidden = true;
    block = toBlock(a.label);
    inp.value = a.label;
    const f = $('#addrFound');
    f.hidden = false;
    if (D.ROSTER[a.smd]) {
      smdSel.value = a.smd; onSmd();
      f.innerHTML = '✓ <b>' + esc(block) + '</b> is in <b>SMD ' + esc(a.smd) + '</b>. We’ll save the block, not the address.';
    } else {
      f.innerHTML = 'That address is in ANC ' + esc(a.anc || '—') + ', outside ANC 1A. You’re still welcome — choose “Not sure” for district and pick a zone.';
      smdSel.value = 'unsure'; onSmd();
    }
  }

  // ---- submit ----
  const form = $('#form'), msg = $('#msg');
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    msg.className = 'form-msg'; msg.textContent = '';
    const fd = new FormData(form);
    if (fd.get('website')) return;
    const rec = {
      firstName: (fd.get('firstName') || '').trim(), lastName: (fd.get('lastName') || '').trim(),
      email: (fd.get('email') || '').trim(), phone: (fd.get('phone') || '').trim(),
      language: fd.get('language') || 'English', group: fd.get('group') || '', groupSize: (fd.get('groupSize') || '').trim(),
      block, smd: fd.get('smd') || '', zone: fd.get('zone') || '',
      interests: fd.getAll('interests'), availability: fd.getAll('availability'),
      notes: (fd.get('notes') || '').trim(), consent: !!fd.get('consent'), pledge: !!fd.get('pledge'),
      source: 'Clean Up the Heights sign-up' + (params.get('zone') ? ' (from map)' : params.get('pledge') === '1' ? ' (Block Pledge)' : ''), submitted: new Date().toISOString()
    };
    const miss = [];
    if (!rec.firstName || !rec.lastName) miss.push('your name');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(rec.email)) miss.push('a valid email');
    if (rec.phone.replace(/\D/g, '').length < 10) miss.push('a mobile number');
    if (!rec.smd) miss.push('your district');
    if (!rec.zone) miss.push('a preferred zone');
    if (!rec.consent) miss.push('the OK to contact you');
    if (miss.length) { msg.className = 'form-msg err'; msg.textContent = 'Please add ' + miss.join(', ') + '.'; return; }

    const btn = $('#submitBtn');
    btn.disabled = true;
    if (C.intakeUrl) {
      try {
        // text/plain keeps this a simple request (no CORS preflight to Apps Script)
        await fetch(C.intakeUrl, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(rec) });
        done(rec, true);
      } catch (e) {
        msg.className = 'form-msg err'; msg.textContent = 'That didn’t go through. Please try again, or email ' + C.contactEmail + '.';
      }
      btn.disabled = false;
      return;
    }
    // No intake configured: open a pre-filled email to contactEmail (and the district commissioner if ccCommissioner is on).
    const zone = D.SUBAREAS.find(s => s.id === rec.zone);
    const body = ['New Clean Up the Heights volunteer', '',
      'Name: ' + rec.firstName + ' ' + rec.lastName, 'Email: ' + rec.email, 'Phone: ' + rec.phone, 'Language: ' + rec.language,
      'Block: ' + (rec.block || '—'), 'SMD: ' + rec.smd, 'Preferred zone: ' + (zone ? 'Subarea ' + zone.id + ' — ' + zone.name : rec.zone),
      'Block Pledge: ' + (rec.pledge ? 'Yes' : 'No'), 'Interests: ' + (rec.interests.join('; ') || '—'), 'Availability: ' + (rec.availability.join('; ') || '—'),
      rec.group ? 'Group: ' + rec.group + (rec.groupSize ? ' — ' + rec.groupSize : '') : '', '', rec.notes].filter(x => x !== '').join('\n');
    const cc = C.ccCommissioner && D.ROSTER[rec.smd] && (rec.smd + '@anc.dc.gov').toLowerCase() !== C.contactEmail.toLowerCase() ? '&cc=' + rec.smd + '@anc.dc.gov' : '';
    window.location.href = 'mailto:' + C.contactEmail + '?subject=' + encodeURIComponent('Volunteer sign-up: ' + rec.firstName + ' ' + rec.lastName + ' (' + rec.smd + ')') + cc + '&body=' + encodeURIComponent(body);
    done(rec, false);
    btn.disabled = false;
  });

  function done(rec, sent) {
    const zone = D.SUBAREAS.find(s => s.id === rec.zone);
    const com = D.ROSTER[rec.smd];
    $('#doneName').textContent = rec.firstName;
    $('#doneText').innerHTML = (sent ? 'Your sign-up is in.' : 'Your email app should have opened with your sign-up — just hit send.') + ' ' +
      (zone ? 'You’ll be matched with cleanups in <b>Subarea ' + zone.id + ', ' + esc(zone.name) + '</b>' : 'You’ll be matched wherever volunteers are needed') +
      (com ? ', and Commissioner ' + esc(com.name) + ' (SMD ' + esc(rec.smd) + ') will be in touch.' : '.') +
      (rec.pledge ? ' Thanks for taking the Block Pledge — your block just got a steward.' : '');
    form.hidden = true;
    const d = $('#done'); d.hidden = false; d.focus();
    d.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  $('#again').addEventListener('click', () => {
    form.reset(); block = ''; $('#addrFound').hidden = true; onSmd();
    $('#done').hidden = true; form.hidden = false; form.scrollIntoView({ behavior: 'smooth' });
  });
})();

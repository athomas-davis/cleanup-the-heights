/*
 * Clean Up the Heights — Live Progress and Find Your Subarea.
 * Reads the same Open Data DC / DC GIS layers as the Clean & Green dashboard,
 * directly from the browser (the services are CORS-open).
 */
(function () {
  const C = window.COHI_CONFIG, D = window.COHI_DATA, P = window.COHI_PROGRESS || {};
  const esc = window.COHI_UTIL.esc;
  const $ = (s) => document.querySelector(s);
  const DAY = 864e5;
  const NOW = Date.now();
  const WINDOW = (C.windowDays || 90) * DAY;
  const EVENT_FLOOR = new Date('2025-01-01T00:00:00').getTime();
  const CORR_M = 60;               // an item this close to a corridor counts as on it
  const NEAR_M = (C.nearbyFeet || 800) * 0.3048;
  const BASE = C.gis.base;
  const URL_ = {
    bounds: BASE + '/Administrative_Other_Boundaries_WebMercator/MapServer',
    reqs: BASE + '/ServiceRequests/MapServer/13/query',
    adopted: BASE + '/Public_Service_WebMercator/MapServer/63/query',
    eventsMirror: BASE + '/Public_Service_WebMercator/MapServer/68/query',
    roads: BASE + '/Transportation_WebMercator/MapServer/163/query',
    addr: BASE + '/Location_WebMercator/MapServer/0/query'
  };

  const S = {
    smds: [], ancFeats: [], env: null, reqs: [], adopted: [], events: [],
    corridors: null, scope: 'all', selSub: null, match: null, ready: false
  };

  // ------------------------------------------------------------------ fetch
  async function q(url, params, tries) {
    const u = new URL(url);
    Object.entries(params).forEach(([k, v]) => u.searchParams.set(k, v));
    let last;
    for (let n = 0; n < (tries || 3); n++) {
      try {
        const res = await fetch(u.toString());
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const j = await res.json();
        if (j.error) throw new Error(j.error.message || 'ArcGIS query error');
        return j;
      } catch (e) { last = e; await new Promise(r => setTimeout(r, 350 * (n + 1))); }
    }
    throw last;
  }
  function spatial() {
    const e = S.env || { xmin: -77.045, ymin: 38.917, xmax: -77.016, ymax: 38.945 };
    return { geometryType: 'esriGeometryEnvelope', geometry: JSON.stringify(Object.assign({ spatialReference: { wkid: 4326 } }, e)), inSR: '4326', spatialRel: 'esriSpatialRelIntersects' };
  }
  async function pageQuery(url, where, fields, maxPages) {
    const all = []; let offset = 0; const page = 1000;
    for (let i = 0; i < (maxPages || 4); i++) {
      let j;
      try {
        j = await q(url, Object.assign({ where, outFields: fields || '*', returnGeometry: 'true', outSR: '4326', f: 'geojson', resultOffset: offset, resultRecordCount: page }, spatial()));
      } catch (e) { if (all.length) break; throw e; }
      const fs = j.features || [];
      all.push(...fs);
      if (fs.length < page) break;
      offset += page;
    }
    return all;
  }

  // --------------------------------------------------------------- geometry
  const num = (v) => { const n = Number(v); return isFinite(n) ? n : 0; };
  const UP = (v) => String(v == null ? '' : v).toUpperCase().trim();
  function inPoly(lat, lng, feats) {
    if (!window.turf || !feats || !feats.length) return false;
    const pt = turf.point([lng, lat]);
    return feats.some(f => { try { return turf.booleanPointInPolygon(pt, f); } catch (e) { return false; } });
  }
  function nearPoly(lat, lng, feats, m) {
    const dLat = (m || 25) / 111320, dLng = dLat / Math.max(0.2, Math.cos(lat * Math.PI / 180));
    return [[0, 0], [dLng, 0], [-dLng, 0], [0, dLat], [0, -dLat]].some(o => inPoly(lat + o[1], lng + o[0], feats));
  }
  function smdAt(lat, lng) {
    if (!lat || !lng) return null;
    const s = S.smds.find(x => inPoly(lat, lng, [x.feature]));
    return s ? s.id : null;
  }
  // point-to-segment distance in meters (local equirectangular)
  function segDist(lat, lng, s) {
    const k = 111320, c = Math.cos(lat * Math.PI / 180);
    const ax = (s[1] - lng) * k * c, ay = (s[0] - lat) * k, bx = (s[3] - lng) * k * c, by = (s[2] - lat) * k;
    const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy;
    let t = L2 ? -(ax * dx + ay * dy) / L2 : 0; t = Math.max(0, Math.min(1, t));
    const x = ax + t * dx, y = ay + t * dy;
    return Math.sqrt(x * x + y * y);
  }
  function corrDist(id, lat, lng) {
    const c = S.corridors && S.corridors[id];
    if (!c) return Infinity;
    if (c.plaza && inPoly(lat, lng, [c.plaza])) return 0;
    let best = Infinity;
    for (const s of c.segs) { const d = segDist(lat, lng, s); if (d < best) best = d; }
    return best;
  }
  function mDist(a, b) {
    const dy = (b[1] - a[1]) * 111320, dx = (b[0] - a[0]) * 111320 * Math.cos((a[1] + b[1]) / 2 * Math.PI / 180);
    return Math.sqrt(dx * dx + dy * dy);
  }
  function lineMid(coords) {
    const d = []; let tot = 0;
    for (let i = 1; i < coords.length; i++) { const s = mDist(coords[i - 1], coords[i]); d.push(s); tot += s; }
    let half = tot / 2;
    for (let i = 0; i < d.length; i++) {
      if (half <= d[i] || i === d.length - 1) {
        const t = d[i] ? Math.max(0, Math.min(1, half / d[i])) : 0, a = coords[i], b = coords[i + 1];
        return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      }
      half -= d[i];
    }
    return coords[0];
  }
  // the 14th St end of a block line: a fixed run of feet, or the western half
  function westCut(coords, ft) {
    try {
      const line = turf.lineString(coords), len = turf.length(line, { units: 'kilometers' });
      const keep = ft ? Math.min(len, ft * 0.3048 / 1000) : len / 2;
      if (!len || keep <= 0) return null;
      const westFirst = coords[0][0] <= coords[coords.length - 1][0];
      const part = westFirst ? turf.lineSliceAlong(line, 0, keep, { units: 'kilometers' }) : turf.lineSliceAlong(line, len - keep, len, { units: 'kilometers' });
      const out = part && part.geometry ? part.geometry.coordinates : null;
      return out && out.length > 1 ? out : null;
    } catch (e) { return null; }
  }

  // ----------------------------------------------------------------- loaders
  async function loadBoundaries() {
    const info = await q(URL_.bounds, { f: 'json' });
    const layers = (info.layers || []).filter(l => /single member district/i.test(l.name));
    if (!layers.length) throw new Error('SMD boundary layer not found on DC GIS.');
    layers.sort((a, b) => ((b.name.match(/(\d{4})/) || [0, 0])[1]) - ((a.name.match(/(\d{4})/) || [0, 0])[1]));
    const id = layers[0].id;
    let smd = await q(URL_.bounds + '/' + id + '/query', { where: "NAME LIKE '1A%'", outFields: '*', outSR: '4326', f: 'geojson' }).catch(() => null);
    if (!smd || !smd.features || !smd.features.length) {
      smd = await q(URL_.bounds + '/' + id + '/query', { where: "SMD_ID LIKE '1A%'", outFields: '*', outSR: '4326', f: 'geojson' }).catch(() => null);
    }
    S.smds = ((smd && smd.features) || []).map(f => {
      const p = f.properties || {};
      const sid = String(p.NAME || p.SMD_ID || p.SMD || p.GIS_ID || '').replace(/^SMD\s*/i, '').trim();
      return { id: sid, feature: f };
    }).filter(s => /^1A/i.test(s.id)).sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
    if (!S.smds.length) throw new Error('District boundaries did not load.');
    S.ancFeats = S.smds.map(s => s.feature);
    const b = turf.bbox({ type: 'FeatureCollection', features: S.ancFeats });
    S.env = { xmin: b[0], ymin: b[1], xmax: b[2], ymax: b[3] };
  }

  const catIx = {};
  D.CATS.forEach(c => c.codes.forEach(k => { catIx[k] = c.id; }));
  async function loadRequests() {
    const codes = D.CATS.reduce((a, c) => a.concat(c.codes), []);
    const where = '(SERVICECODEDESCRIPTION IN (' + codes.map(c => "'" + c.replace(/'/g, "''") + "'").join(',') + ")) AND WARD='Ward 1'";
    const feats = await pageQuery(URL_.reqs, where, 'SERVICEREQUESTID,SERVICECODEDESCRIPTION,SERVICEORDERSTATUS,STATUS_CODE,ADDDATE,RESOLUTIONDATE,ORGANIZATIONACRONYM,STREETADDRESS,LATITUDE,LONGITUDE', 5);
    S.reqs = feats.map(f => {
      const p = f.properties || {}, g = f.geometry;
      const lng = (g && g.type === 'Point') ? g.coordinates[0] : p.LONGITUDE;
      const lat = (g && g.type === 'Point') ? g.coordinates[1] : p.LATITUDE;
      const st = UP(p.SERVICEORDERSTATUS || p.STATUS_CODE);
      const open = !p.RESOLUTIONDATE && !/CLOS|COMPLET|RESOLV/.test(st);
      const added = new Date(p.ADDDATE).getTime(), resolved = p.RESOLUTIONDATE ? new Date(p.RESOLUTIONDATE).getTime() : null;
      const type = p.SERVICECODEDESCRIPTION || 'Service request';
      return { type, cat: catIx[type] || 'other', open, added, resolved, agency: p.ORGANIZATIONACRONYM || '', addr: p.STREETADDRESS || '', lat, lng, smd: smdAt(lat, lng), subs: [] };
    }).filter(r => r.lat && r.lng && r.smd && !isNaN(r.added));
  }
  async function loadAdopted() {
    const feats = await pageQuery(URL_.adopted, '1=1', 'GROUP_NAME,ADOPTED_BLOCK,OBJECTID', 2);
    S.adopted = feats.map(f => {
      let mid = null, km = 0;
      try {
        const c = f.geometry.coordinates, line = f.geometry.type === 'MultiLineString' ? c[0] : c;
        const m = line[Math.floor(line.length / 2)]; mid = { lng: m[0], lat: m[1] };
        km = turf.length(f, { units: 'kilometers' }) || 0;
      } catch (e) {}
      const p = f.properties || {};
      return { group: p.GROUP_NAME || 'Adopt-A-Block group', block: p.ADOPTED_BLOCK || '', km, lat: mid && mid.lat, lng: mid && mid.lng, smd: mid ? smdAt(mid.lat, mid.lng) : null, subs: [] };
    }).filter(a => a.smd);
  }
  async function loadEvents() {
    let feats;
    try { feats = await pageQuery(C.gis.cleanupSurvey, '1=1', '*', 2); if (!feats.length) throw new Error('empty'); }
    catch (e) { feats = await pageQuery(URL_.eventsMirror, '1=1', '*', 2); }
    S.events = feats.map(f => {
      const p = f.properties || {}, g = f.geometry;
      const lng = g && g.type === 'Point' ? g.coordinates[0] : null, lat = g && g.type === 'Point' ? g.coordinates[1] : null;
      const when = new Date(p.DATE_START || p.CREATED_DATE || NaN).getTime();
      return { vols: num(p.NUM_VOLUNTEERS), bags: num(p.NUM_TRASH_BAGS) + num(p.NUM_RECYCLE_BAGS), when, lat, lng, smd: smdAt(lat, lng), subs: [] };
    }).filter(e => e.smd && (isNaN(e.when) || e.when >= EVENT_FLOOR));
  }
  async function loadStreets() {
    const names = [];
    Object.values(D.CORRIDORS).forEach(c => c.lines.forEach(l => { if (names.indexOf(l.st) === -1) names.push(l.st); }));
    const where = '(' + names.map(n => "UPPER(STREETNAME) LIKE '" + n + "%'").join(' OR ') + ')';
    const fs = await pageQuery(URL_.roads, where, 'STREETNAME,STREETTYPE,BLOCK_NAME,ADDRESS_RANGE_LOW,ADDRESS_RANGE_HIGH', 2);
    buildCorridors(fs);
  }
  function buildCorridors(feats) {
    const blocks = [];
    feats.forEach(f => {
      const p = f.properties || {}, g = f.geometry;
      if (!g || !g.coordinates) return;
      (g.type === 'MultiLineString' ? g.coordinates : [g.coordinates]).forEach(coords => {
        if (!coords || coords.length < 2) return;
        blocks.push({ st: UP(p.STREETNAME), ty: UP(p.STREETTYPE), name: p.BLOCK_NAME || '', lo: num(p.ADDRESS_RANGE_LOW), hi: num(p.ADDRESS_RANGE_HIGH), coords, mid: lineMid(coords) });
      });
    });
    const out = {};
    D.SUBAREAS.forEach(sub => {
      const spec = D.CORRIDORS[sub.id];
      const clip = spec.clip === 'smd' ? S.smds.filter(s => sub.smds.indexOf(s.id) !== -1).map(s => s.feature) : S.ancFeats;
      const lines = [];
      spec.lines.forEach(l => blocks.forEach(b => {
        if (b.st.indexOf(l.st) !== 0) return;
        if (l.ty && b.ty !== l.ty) return;
        if (l.lo !== undefined && !(b.hi >= l.lo && b.lo <= l.hi)) return;
        if (!nearPoly(b.mid[1], b.mid[0], clip, 30)) return;
        let coords = b.coords;
        if (l.half !== undefined && b.lo <= l.half && b.hi >= l.half) coords = westCut(b.coords, l.keepFt) || coords;
        lines.push({ coords, label: l.label + (b.name ? ' · ' + b.name : '') });
      }));
      const plaza = spec.plaza ? { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [D.PLAZA_RING] } } : null;
      const segs = [];
      lines.forEach(p => { for (let i = 1; i < p.coords.length; i++) segs.push([p.coords[i - 1][1], p.coords[i - 1][0], p.coords[i][1], p.coords[i][0]]); });
      out[sub.id] = { lines, segs, plaza, note: spec.note };
    });
    S.corridors = out;
    // tag every record with the subarea corridors it stands on
    const tag = (x) => { x.subs = D.SUBAREAS.filter(s => corrDist(s.id, x.lat, x.lng) <= CORR_M).map(s => s.id); };
    S.reqs.forEach(tag); S.adopted.forEach(tag); S.events.forEach(tag);
  }

  // -------------------------------------------------------------- live view
  const I = window.ICON;
  function inScope(x) {
    const s = S.scope;
    if (s === 'all') return true;
    if (s.indexOf('smd:') === 0) return x.smd === s.slice(4);
    const id = s.slice(4);
    if (S.corridors) return x.subs.indexOf(id) !== -1;
    return D.SUBAREAS.find(z => z.id === id).smds.indexOf(x.smd) !== -1;   // until corridors load
  }
  const fmt = (n) => Number(n || 0).toLocaleString('en-US');
  const fmtDate = (t) => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  function median(a) { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y), m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }
  function scopeName() {
    const s = S.scope;
    if (s === 'all') return 'Columbia Heights';
    if (s.indexOf('smd:') === 0) return 'SMD ' + s.slice(4);
    const sub = D.SUBAREAS.find(z => z.id === s.slice(4));
    return 'Subarea ' + sub.id + ' (' + sub.short + ')';
  }
  function windowLabel() {
    const oldest = S.reqs.length ? Math.min.apply(null, S.reqs.map(r => r.added)) : NOW;
    return (NOW - oldest) / DAY < (C.windowDays || 90) ? 'since ' + fmtDate(oldest) : 'in the last ' + (C.windowDays || 90) + ' days';
  }

  function renderLive() {
    const win = S.reqs.filter(inScope).filter(r => r.added >= NOW - WINDOW);
    const closed = win.filter(r => !r.open);
    const med = median(closed.filter(r => r.resolved && r.resolved >= r.added).map(r => (r.resolved - r.added) / DAY));
    const adopted = S.adopted.filter(inScope), events = S.events.filter(inScope);
    const vols = events.reduce((a, x) => a + x.vols, 0), bags = events.reduce((a, x) => a + x.bags, 0);
    const miles = adopted.reduce((a, x) => a + x.km, 0) * 0.621371;
    const wl = windowLabel();

    const cats = D.CATS.map(c => {
      const l = win.filter(r => r.cat === c.id);
      return { c, n: l.length, closed: l.filter(r => !r.open).length, open: l.filter(r => r.open).length };
    }).sort((a, b) => b.closed - a.closed || b.n - a.n);
    const top = cats.slice().sort((a, b) => b.n - a.n)[0];

    // summary sentence — built only from the figures on this page
    let sum;
    if (!win.length) sum = 'No 311 cleanup requests are on record for ' + scopeName() + ' ' + wl + '. ';
    else {
      sum = 'In ' + scopeName() + ', neighbors filed ' + fmt(win.length) + ' cleanup requests with 311 ' + wl + ', and District agencies have closed ' + fmt(closed.length) +
        ' of them' + (med != null ? ' — a median of ' + (med < 10 ? med.toFixed(1) : Math.round(med)) + ' days from report to resolution' : '') + '. ';
      if (top && top.n) sum += top.c.name.charAt(0) + top.c.name.slice(1).toLowerCase().replace('&', 'and') + ' led the list with ' + fmt(top.n) + ' reports. ';
    }
    sum += events.length || adopted.length
      ? 'Neighbors have logged ' + fmt(events.length) + ' volunteer cleanups since January 2025' + (bags ? ', filling ' + fmt(bags) + ' bags' : '') + ', and ' + fmt(adopted.length) + ' block' + (adopted.length === 1 ? ' is' : 's are') + ' adopted.'
      : 'No volunteer cleanups or adopted blocks are on record here yet — this is a great place to start one.';
    $('#summary').textContent = sum;
    if (S.scope === 'all' && window.setTicker) window.setTicker([
      [fmt(closed.length), '311 cleanup requests closed ' + wl],
      [fmt(win.length - closed.length), 'still open'],
      [med != null ? (med < 10 ? med.toFixed(1) : Math.round(med)) + ' days' : '—', 'median time to close'],
      [fmt(events.length), 'volunteer cleanups logged'],
      [fmt(bags), 'bags filled'],
      [fmt(adopted.length), 'adopted blocks'],
      ['5', 'subareas, one plan']
    ]);

    $('#totalLabel').textContent = '311 cleanup requests closed · ' + wl.replace(/^in the /, '');
    $('#totalNum').textContent = fmt(closed.length);

    const tone = { litter: 'sun', dumping: 'coral', graffiti: 'violet', green: 'leaf', walk: 'sky', pests: 'rasp', realm: 'sun' };
    $('#catTiles').innerHTML = cats.slice().sort((x, y) => y.closed - x.closed).map(x =>
      '<div class="vtile" title="' + esc(x.c.name) + ': ' + fmt(x.closed) + ' closed, ' + fmt(x.open) + ' still open"><span class="vt-ico t-' + (tone[x.c.id] || 'sun') + '">' + I(x.c.icon) + '</span>' +
      '<p class="vt-n">' + fmt(x.closed) + '</p><p class="vt-l">' + esc(x.c.name) + '</p>' +
      (x.open ? '<span class="vt-chip">' + fmt(x.open) + ' still open</span>' : (x.n ? '<span class="vt-chip ok">All closed</span>' : '')) + '</div>').join('');

    const stew = [
      { n: adopted.length, l: 'Adopted blocks', icon: 'block', t: 'leaf', s: miles ? miles.toFixed(1) + ' miles of block face' : '' },
      { n: events.length, l: 'Cleanups logged', icon: 'broom', t: 'sun', s: 'Since Jan 2025' },
      { n: bags, l: 'Bags filled', icon: 'bag', t: 'coral', s: '' },
      { n: vols, l: 'Volunteer turnouts', icon: 'users', t: 'sky', s: '' }
    ];
    $('#stewTiles').innerHTML = stew.map(x => '<div class="vtile"><span class="vt-ico t-' + x.t + '">' + I(x.icon) + '</span><p class="vt-n">' + fmt(x.n) + '</p><p class="vt-l">' + esc(x.l) + '</p>' + (x.s ? '<span class="vt-chip ok">' + esc(x.s) + '</span>' : '') + '</div>').join('');

    renderIndicators(win, adopted);
  }

  function renderIndicators(win, adopted) {
    const rep = P.indicators || {};
    $('#indCaption').textContent = P.lastReport ? 'Last Commission report ' + fmtDate(new Date(P.lastReport + 'T12:00:00')) : 'Quarterly reporting begins with the baseline';
    $('#indicators').innerHTML = D.INDICATORS.map(i => {
      let v, cls = '';
      if (i.live === 'adopted') { v = S.ready ? fmt(adopted.length) + ' blocks' : '—'; cls = 'live'; }
      else if (i.live === 'ldg') { v = S.ready ? fmt(win.filter(r => D.LDG.indexOf(r.cat) !== -1).length) + ' reports' : '—'; cls = 'live'; }
      else if (rep[i.n] && rep[i.n].value != null) v = fmt(rep[i.n].value) + (rep[i.n].unit ? ' ' + rep[i.n].unit : '');
      else { v = 'Baseline pending'; cls = 'pending'; }
      return '<li><span class="n">' + i.n + '</span><span>' + esc(i.t) + '<span class="term">' + esc(i.term) + (cls === 'live' ? ' · live' : '') + '</span></span><span class="v ' + cls + '">' + esc(v) + '</span></li>';
    }).join('');
  }

  function renderTicket() {
    const r = S.reqs.slice().sort((a, b) => b.added - a.added)[0];
    if (!r) { $('#ticketType').textContent = 'No recent reports found'; return; }
    $('#ticketType').textContent = r.type;
    $('#ticketAddr').textContent = r.addr || '';
    $('#ticketMeta').textContent = new Date(r.added).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) + ' · ' + (r.open ? 'Open' : 'Closed') + (r.agency ? ' · ' + r.agency : '') + ' · ' + r.smd;
  }

  function buildScope() {
    const a = $('#scopeSub'), b = $('#scopeSmd');
    a.innerHTML = '<option value="all">All subareas</option>' + D.SUBAREAS.map(s => '<option value="sub:' + s.id + '">Subarea ' + s.id + ' — ' + esc(s.short) + '</option>').join('');
    b.innerHTML = '<option value="all">Filter by district (SMD)…</option>' + Object.keys(D.ROSTER).map(id => '<option value="smd:' + id + '">SMD ' + id + ' — ' + esc(D.ROSTER[id].name) + '</option>').join('');
    a.addEventListener('change', () => { b.value = 'all'; S.scope = a.value; if (S.ready) renderLive(); });
    b.addEventListener('change', () => { a.value = 'all'; S.scope = b.value; if (S.ready) renderLive(); });
  }

  // -------------------------------------------------------------------- map
  let map, smdLayer, zoneLayer, markLayer;
  function initMap() {
    map = L.map('map', { zoomControl: false, scrollWheelZoom: false }).setView([38.9305, -77.0315], 15);
    L.control.zoom({ position: 'bottomright' }).addTo(map);
    L.tileLayer(C.gis.basemap, { attribution: 'Basemap: DC GIS (OCTO) · Open Data DC', maxZoom: 20, maxNativeZoom: 19, className: 'ch-basemap' }).addTo(map);
    smdLayer = L.layerGroup().addTo(map);
    zoneLayer = L.layerGroup().addTo(map);
    markLayer = L.layerGroup().addTo(map);
    map.on('focus', () => map.scrollWheelZoom.enable());
    map.on('blur', () => map.scrollWheelZoom.disable());
  }
  const wide = () => window.innerWidth > 940;
  const padTL = () => wide() ? [420, 30] : [20, 20];
  const padBR = () => wide() ? [420, 90] : [20, 20];
  function drawSmds() {
    smdLayer.clearLayers();
    S.smds.forEach(s => {
      L.geoJSON(s.feature, { style: { color: '#4a6278', weight: 1, dashArray: '3 4', fill: true, fillColor: '#091f2f', fillOpacity: 0.03 }, interactive: false }).addTo(smdLayer);
    });
    const b = L.geoJSON({ type: 'FeatureCollection', features: S.ancFeats }).getBounds();
    if (b.isValid()) map.fitBounds(b, { paddingTopLeft: padTL(), paddingBottomRight: padBR() });
  }
  // each subarea as a colored zone: its corridor streets buffered to the blocks
  // they front, plus the Civic Plaza itself
  function buildZones() {
    S.zones = {};
    D.SUBAREAS.forEach(sub => {
      const c = S.corridors && S.corridors[sub.id]; if (!c) return;
      let z = null;
      try {
        const parts = c.lines.map(l => turf.buffer(turf.lineString(l.coords), 0.055, { units: 'kilometers' }));
        if (c.plaza) parts.push(turf.buffer(c.plaza, 0.02, { units: 'kilometers' }));
        z = parts.reduce((acc, p) => acc ? (turf.union(turf.featureCollection([acc, p])) || acc) : p, null);
      } catch (e) { z = null; }
      if (z) S.zones[sub.id] = z;
    });
  }
  function drawZones() {
    zoneLayer.clearLayers();
    if (!S.zones) return;
    D.SUBAREAS.forEach(sub => {
      const z = S.zones[sub.id]; if (!z) return;
      const on = !S.selSub || S.selSub === sub.id, sel = S.selSub === sub.id;
      L.geoJSON(z, { style: { className: 'zone-path zone-' + sub.id, color: sub.color, weight: sel ? 3 : 2, fillColor: sub.color, fillOpacity: on ? (sel ? 0.75 : 0.55) : 0.1, opacity: on ? 1 : 0.25 } })
        .on('click', () => selectSub(sub.id)).bindTooltip('Subarea ' + sub.id + ' · ' + esc(sub.name), { sticky: true }).addTo(zoneLayer);
      if (on) {
        let pt;
        try { pt = turf.pointOnFeature(z).geometry.coordinates; } catch (e) {}
        const sched = (P.schedule || {})[sub.id] || {};
        if (pt) L.marker([pt[1], pt[0]], { interactive: false, icon: L.divIcon({ className: 'zone-lbl', iconSize: [0, 0], html: '<span><b style="background:' + sub.color + '">' + sub.id + '</b>' + esc(sched.rotation || sub.short) + '</span>' }) }).addTo(zoneLayer);
      }
    });
  }
  function buildLegend() {
    $('#mapLegend').innerHTML = D.SUBAREAS.map(s => '<button class="skey" type="button" data-sub="' + s.id + '" aria-pressed="false"><i style="background:' + s.color + ';color:' + s.color + '"><span style="color:#fff">' + s.id + '</span></i>' + esc(s.name) + '</button>').join('');
    const st = document.createElement('style');
    st.textContent = D.SUBAREAS.map(s => '.zone-' + s.id + '{color:' + s.color + '}').join('');
    document.head.appendChild(st);
    $('#mapLegend').addEventListener('click', e => { const b = e.target.closest('.skey'); if (b) selectSub(S.selSub === b.dataset.sub ? null : b.dataset.sub); });
  }
  window.COHI_SELECT = (id) => { if (map) selectSub(id); };
  function selectSub(id, keepMatch) {
    S.selSub = id;
    if (!keepMatch) { S.match = null; markLayer.clearLayers(); }
    document.querySelectorAll('.skey').forEach(b => b.setAttribute('aria-pressed', b.dataset.sub === id ? 'true' : 'false'));
    drawZones();
    const sub = D.SUBAREAS.find(s => s.id === id);
    const sched = sub ? ((P.schedule || {})[id] || {}) : null;
    $('#mapChip').textContent = sub ? 'Subarea ' + sub.id + ' rotation: ' + (sched.rotation || 'to be set by the Commission') : 'Pick a subarea for its maintenance rotation.';
    if (sub && S.zones && S.zones[id] && !keepMatch) map.fitBounds(L.geoJSON(S.zones[id]).getBounds(), { paddingTopLeft: padTL(), paddingBottomRight: padBR(), maxZoom: 17 });
    renderPanel();
  }

  function schedText(id) {
    const s = (P.schedule || {})[id] || {};
    const next = s.next ? new Date(s.next + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }) : null;
    return esc(s.status || 'Planning') + ' · ' + esc(s.rotation || 'schedule to be set by the Commission with district commissioners') + (next ? '<br><strong>Next: ' + esc(next) + '</strong>' : '');
  }
  function comRow(smd) {
    const r = D.ROSTER[smd]; if (!r) return '';
    return '<div class="rrow"><dt>Commissioner</dt><dd><strong>' + esc(r.name) + '</strong> · SMD ' + esc(smd) + '<br><a href="mailto:' + smd + '@anc.dc.gov">' + smd + '@anc.dc.gov</a>' +
      (r.phone ? ' · <a href="tel:+1' + r.phone.replace(/\D/g, '') + '">' + esc(r.phone) + '</a>' : '') + '</dd></div>';
  }
  function renderPanel() {
    const el = $('#mapPanel'), m = S.match;
    if (m && m.outside) {
      el.innerHTML = '<div class="res"><div class="res-h" style="background:#263b4c"><small>Outside ANC 1A</small><b>' + esc(m.label) + '</b><span>This address is in ANC ' + esc(m.anc || '—') +
        '. You can still report issues to 311.</span></div></div>';
      return;
    }
    const sub = D.SUBAREAS.find(s => s.id === (m ? m.sub : S.selSub));
    if (!m && !sub) {
      el.innerHTML = '<div class="intro-card"><h3>Five subareas, one plan</h3><p>Each glowing zone has its own focus, partners and maintenance rotation. Look up an address, pick a subarea below, or click a zone.</p><ul class="intro-list">' +
        D.SUBAREAS.map(s => '<li><i style="background:' + s.color + '">' + s.id + '</i><span><b>' + esc(s.name) + '</b>' + esc(s.focus) + '</span></li>').join('') + '</ul></div>';
      return;
    }
    let rows = '';
    if (m) {
      rows += '<div class="rrow"><dt>Address</dt><dd><strong>' + esc(m.label) + '</strong>' + (m.subWhy ? '<br><span class="fine">' + esc(m.subWhy) + '</span>' : '') +
        (m.alsoSubs.length ? '<br><span class="fine">Your district also touches subarea' + (m.alsoSubs.length > 1 ? 's ' : ' ') + m.alsoSubs.join(', ') + '.</span>' : '') + '</dd></div>';
      rows += comRow(m.smd);
      rows += '<div class="rrow"><dt>Clean Team</dt><dd class="' + (m.cleanTeam.ok ? 'ok' : 'no') + '">' + esc(m.cleanTeam.text) + '</dd></div>';
      rows += '<div class="rrow"><dt>311 nearby</dt><dd>' + fmt(m.nearby) + ' cleanup report' + (m.nearby === 1 ? '' : 's') + ' within ' + fmt(C.nearbyFeet) + ' ft, last ' + (C.windowDays || 90) + ' days</dd></div>';
      rows += '<div class="rrow"><dt>Adopted</dt><dd>' + esc(m.adoptText) + '</dd></div>';
    }
    if (sub) {
      rows += '<div class="rrow"><dt>Rotation</dt><dd>' + schedText(sub.id) + '</dd></div>';
      if (!m) {
        rows += '<div class="rrow"><dt>Where</dt><dd>' + esc(sub.where) + '</dd></div>';
        rows += '<div class="rrow"><dt>Districts</dt><dd>' + sub.smds.map(esc).join(', ') + '</dd></div>';
        rows += '<div class="rrow"><dt>Adopt</dt><dd>' + esc(sub.adopt) + '</dd></div>';
      }
    }
    el.innerHTML = '<div class="res"><div class="res-h" style="background:' + (sub ? sub.color : '#263b4c') + '"><small>' + (sub ? 'Subarea ' + sub.id : 'Your address') + '</small><b>' +
      esc(sub ? sub.name : m.label) + '</b>' + (sub ? '<span>' + esc(sub.focus) + '</span>' : '') + '</div><div class="res-b"><dl style="margin:0">' + rows + '</dl>' +
      (sub ? '<ul>' + sub.initiatives.map(i => '<li>' + esc(i) + '</li>').join('') + '</ul>' : '') +
      (sub && sub.note ? '<p class="fine no">' + esc(sub.note) + '</p>' : '') +
      '<div class="res-f"><a class="btn btn-coral btn-sm" href="signup.html' + (sub ? '?zone=' + sub.id + (m && m.smd ? '&smd=' + m.smd : '') : '') + '">Volunteer here</a><a class="btn btn-line-ink btn-sm" href="' + esc(C.dashboardUrl) + '" target="_blank" rel="noopener">Request support ↗</a></div></div></div>';
  }

  // ---------------------------------------------------------- address search
  const ABBR = { ST: 'STREET', STR: 'STREET', AVE: 'AVENUE', AV: 'AVENUE', RD: 'ROAD', PL: 'PLACE', DR: 'DRIVE', CT: 'COURT', TER: 'TERRACE', LN: 'LANE', CIR: 'CIRCLE', SQ: 'SQUARE' };
  let sugg = [], tmr;
  async function marLookup(text) {
    const tokens = text.toUpperCase().replace(/[.,#]/g, ' ').split(/\s+/).filter(Boolean).map(w => ABBR[w] || w);
    const where = tokens.map(t => "UPPER(ADDRESS) LIKE UPPER('%" + t.replace(/'/g, "''") + "%')").join(' AND ') || '1=0';
    const j = await q(URL_.addr, { where, outFields: 'ADDRESS,SMD,ANC,LATITUDE,LONGITUDE', returnGeometry: 'true', outSR: '4326', orderByFields: 'ADDRESS', resultRecordCount: 7, f: 'json' }, 2);
    return (j.features || []).map(f => {
      const a = f.attributes || {};
      return { label: a.ADDRESS, smd: String(a.SMD || '').replace(/^SMD\s*/i, '').trim(), anc: String(a.ANC || '').replace(/^ANC\s*/i, ''), lat: a.LATITUDE || (f.geometry && f.geometry.y), lng: a.LONGITUDE || (f.geometry && f.geometry.x) };
    });
  }
  function showSugg() {
    const ul = $('#addrList');
    if (!sugg.length) { ul.hidden = true; return; }
    ul.innerHTML = sugg.map((s, i) => '<li role="option" data-i="' + i + '"><span>' + esc(s.label) + '</span><span class="smd">' + esc(s.smd || '') + '</span></li>').join('');
    ul.hidden = false;
  }
  function wireSearch() {
    const inp = $('#addr');
    inp.addEventListener('input', () => {
      clearTimeout(tmr);
      const v = inp.value.trim();
      if (v.length < 3) { sugg = []; showSugg(); return; }
      tmr = setTimeout(async () => { try { sugg = await marLookup(v); } catch (e) { sugg = []; } showSugg(); }, 260);
    });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); go(); } if (e.key === 'Escape') { sugg = []; showSugg(); } });
    $('#addrGo').addEventListener('click', go);
    const sf = $('#segFind'); if (sf) sf.addEventListener('click', () => inp.focus());
    $('#addrList').addEventListener('click', e => { const li = e.target.closest('li'); if (li) pick(sugg[+li.dataset.i]); });
    document.addEventListener('click', e => { if (!e.target.closest('.search')) $('#addrList').hidden = true; });
    window.COHI_LOOKUP = (text) => { inp.value = text; sugg = []; go(); };
    async function go() {
      if (!sugg.length && inp.value.trim().length >= 3) { try { sugg = await marLookup(inp.value.trim()); } catch (e) { sugg = []; } }
      if (sugg[0]) pick(sugg[0]); else $('#mapState').textContent = 'No matching DC address found — try a street number and name.';
    }
  }
  function cleanTeam(lat, lng) {
    const onCorridor = S.corridors ? corrDist('A', lat, lng) <= 90 : true;
    if (lat && onCorridor && lat >= 38.9265 && lat <= 38.9385) return { ok: true, text: 'On the Ward 1 Clean Team’s 14th Street route (Columbia Rd to Spring Rd).' };
    return { ok: false, text: 'Outside the Clean Team’s 14th Street route — DPW and neighbor volunteers cover this block.' };
  }
  function pick(a) {
    $('#addrList').hidden = true;
    $('#addr').value = a.label;
    $('#mapState').textContent = '';
    const smd = /^1A/i.test(a.smd) ? a.smd.toUpperCase() : (a.lat ? smdAt(a.lat, a.lng) : null);
    const m = { label: a.label, smd, anc: a.anc, lat: a.lat, lng: a.lng, outside: !smd, alsoSubs: [] };
    if (!m.outside) {
      const ranked = D.SUBAREAS.map(s => ({ id: s.id, d: corrDist(s.id, a.lat, a.lng) })).sort((x, y) => x.d - y.d);
      const bySmd = D.SUBAREAS.filter(s => s.smds.indexOf(smd) !== -1).map(s => s.id);
      if (S.corridors && ranked[0].d < 400) {
        m.sub = ranked[0].id;
        m.subWhy = ranked[0].d <= CORR_M ? 'On a plan corridor.' : 'Nearest plan corridor is about ' + fmt(Math.round(ranked[0].d / 0.3048 / 10) * 10) + ' ft away.';
      } else m.sub = bySmd[0] || null;
      m.alsoSubs = bySmd.filter(id => id !== m.sub);
      m.cleanTeam = cleanTeam(a.lat, a.lng);
      const pt = turf.point([a.lng, a.lat]);
      m.nearby = S.reqs.filter(r => r.added >= NOW - WINDOW && turf.distance(pt, turf.point([r.lng, r.lat]), { units: 'meters' }) <= NEAR_M).length;
      let best = null, bd = Infinity;
      S.adopted.forEach(ad => { if (!ad.lat) return; const d = turf.distance(pt, turf.point([ad.lng, ad.lat]), { units: 'meters' }); if (d < bd) { bd = d; best = ad; } });
      m.adoptText = best ? (bd < 60 ? 'Yes — ' : 'Nearest: ') + best.group + (best.block ? ' (' + best.block + ')' : '') + (bd >= 60 ? ', about ' + fmt(Math.round(bd / 0.3048 / 10) * 10) + ' ft away' : '') : 'None on record nearby — this block could be yours.';
    }
    S.match = m;
    markLayer.clearLayers();
    if (a.lat) {
      L.circleMarker([a.lat, a.lng], { radius: 10, color: '#fff', weight: 3, fillColor: '#091f2f', fillOpacity: 1 }).addTo(markLayer);
      const d = 0.0012; map.fitBounds([[a.lat - d, a.lng - d], [a.lat + d, a.lng + d]], { paddingTopLeft: padTL(), paddingBottomRight: padBR(), maxZoom: 17 });
    }
    selectSub(m.sub || null, true);
  }

  // ------------------------------------------------------------------- boot
  async function boot() {
    buildScope();
    renderPanel();
    renderIndicators([], []);
    try { initMap(); buildLegend(); } catch (e) { $('#mapState').textContent = 'The map could not start in this browser.'; }
    wireSearch();
    const status = $('#liveStatus');
    try {
      status.textContent = 'Loading district boundaries…';
      await loadBoundaries();
      if (map) { drawSmds(); $('#mapState').textContent = 'Loading subareas…'; }
      status.textContent = 'Loading 311 requests, adopted blocks and logged cleanups…';
      const res = await Promise.allSettled([loadRequests(), loadAdopted(), loadEvents()]);
      if (res.every(r => r.status === 'rejected')) throw new Error('Open Data DC did not respond');
      S.ready = true;
      renderLive(); renderTicket();
      const miss = ['311 requests', 'adopted blocks', 'cleanup logs'].filter((_, i) => res[i].status === 'rejected');
      status.textContent = 'Updated ' + new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) + ' from Open Data DC' + (miss.length ? ' · unavailable: ' + miss.join(', ') : '');
    } catch (e) {
      $('#livePill').classList.add('off'); $('#livePill').lastChild.textContent = 'Offline';
      status.innerHTML = 'Couldn’t reach Open Data DC (' + esc(e.message || 'network error') + '). <a href="#dashboard-section" onclick="location.reload()">Retry</a>';
      $('#summary').textContent = 'Live figures are unavailable right now because Open Data DC didn’t respond. Reports to 311 still go through, and the numbers will be back on your next visit.';
      $('#ticketType').textContent = 'Live data unavailable';
      $('#mapState').textContent = 'Boundaries unavailable — DC GIS may be busy.';
      return;
    }
    try {
      await loadStreets();
      buildZones(); drawZones();
      $('#mapState').textContent = '';
      renderLive();
      if (S.match) pick(S.match);
    } catch (e) { $('#mapState').textContent = 'Subarea zones unavailable right now.'; }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();

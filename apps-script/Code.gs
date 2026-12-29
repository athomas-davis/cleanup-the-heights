/**
 * Clean Up the Heights — volunteer sign-up intake and alerts.
 *
 * Bound to a Google Sheet. Each sign-up from signup.html:
 *   1. is added as a row on the "Signups" tab,
 *   2. sends an instant email ALERT to the committee (ALERT_TO), copying the
 *      volunteer's SMD commissioner and any zone lead,
 *   3. optionally posts to a Google Chat or Slack channel (CHAT_WEBHOOK),
 *   4. optionally emails the volunteer a confirmation (SEND_CONFIRMATION).
 * A daily digest of the last 24 hours can also be switched on (installDigest).
 *
 * Setup: Extensions → Apps Script → paste this file → Save → run `setup` once
 * (authorize) → Deploy → New deployment → Web app · Execute as: Me ·
 * Who has access: Anyone → copy the /exec URL into assets/js/config.js (intakeUrl).
 */

// ---------- settings ----------
const SETTINGS = {
  SHEET_NAME: 'Signups',
  ALERT_TO: '1A06@anc.dc.gov',          // comma-separated inboxes that get every alert
  CC_COMMISSIONER: false,                // true = also copy <SMD>@anc.dc.gov for the volunteer's district
  ZONE_LEADS: {                          // optional: a lead's email for each subarea, e.g. A: 'name@example.org'
    A: '', B: '', C: '', D: '', E: ''
  },
  SEND_CONFIRMATION: true,               // thank-you email to the volunteer
  CHAT_WEBHOOK: '',                      // optional Google Chat or Slack incoming-webhook URL
  FROM_NAME: 'Clean Up the Heights · ANC 1A',
  SITE_URL: 'https://athomas-davis.github.io/cleanup-the-heights/'
};

const ZONES = {
  A: 'Central 14th Street Commercial Corridor', B: 'Civic Plaza Zone',
  C: 'Girard Street Park & South Columbia Heights', D: 'North Columbia Heights',
  E: 'Sherman Avenue & 16th Street', Anywhere: 'Anywhere it’s needed'
};
const ROSTER = {
  '1A01': 'Jaspal Bhatia', '1A02': 'Dieter Lehmann Morales', '1A03': 'Carlo Perri', '1A04': 'Jeremy Sherman',
  '1A05': 'Christine Miller', '1A06': 'Anthony Thomas-Davis', '1A07': 'Shane McCarthy', '1A08': 'Shira Davidson',
  '1A09': 'Daniella Kelley', '1A10': 'Billy Easley II'
};
const HEADERS = ['Received', 'First name', 'Last name', 'Email', 'Phone', 'Language', 'Group', 'Group details', 'Block',
  'SMD', 'Zone', 'Interests', 'Availability', 'Notes', 'Consent', 'Returning?', 'Source', 'Alert sent to', 'Block Pledge'];

// ---------- web app ----------
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.tryLock(15000);
  try {
    const d = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (d.website) return out_({ ok: true });                                   // honeypot
    const v = {
      first: clean_(d.firstName, 60), last: clean_(d.lastName, 60), email: clean_(d.email, 160).toLowerCase(),
      phone: clean_(d.phone, 30), language: clean_(d.language, 40), group: clean_(d.group, 60), groupSize: clean_(d.groupSize, 160),
      block: clean_(d.block, 120), smd: clean_(d.smd, 10).toUpperCase(), zone: clean_(d.zone, 12),
      interests: list_(d.interests), availability: list_(d.availability), notes: clean_(d.notes, 2000),
      consent: d.consent === true, source: clean_(d.source, 80), pledge: d.pledge === true
    };
    if (!v.first || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email) || !v.consent) return out_({ ok: false, error: 'missing required fields' });

    const sh = sheet_();
    const returning = sh.getLastRow() > 1 && sh.getRange(2, 4, sh.getLastRow() - 1, 1).getValues().some(r => String(r[0]).toLowerCase() === v.email);
    const recipients = alertRecipients_(v);
    sh.appendRow([new Date(), v.first, v.last, v.email, v.phone, v.language, v.group, v.groupSize, v.block, v.smd,
      v.zone + (ZONES[v.zone] ? ' — ' + ZONES[v.zone] : ''), v.interests.join('; '), v.availability.join('; '), v.notes,
      'Yes', returning ? 'Yes' : '', v.source, recipients.to + (recipients.cc ? ' (cc ' + recipients.cc + ')' : ''), v.pledge ? 'Yes' : '']);

    sendAlert_(v, returning, recipients);
    postChat_(v, returning);
    if (SETTINGS.SEND_CONFIRMATION) sendConfirmation_(v);
    return out_({ ok: true });
  } catch (err) {
    console.error(err);
    return out_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}
function doGet() { return out_({ ok: true, service: 'Clean Up the Heights intake' }); }

// ---------- alerts ----------
function alertRecipients_(v) {
  const cc = [];
  if (SETTINGS.CC_COMMISSIONER && ROSTER[v.smd]) cc.push(v.smd + '@anc.dc.gov');
  const lead = SETTINGS.ZONE_LEADS[v.zone];
  if (lead) cc.push(lead);
  const to = SETTINGS.ALERT_TO;
  return { to, cc: cc.filter(x => to.toLowerCase().indexOf(x.toLowerCase()) === -1).join(',') };
}

function sendAlert_(v, returning, r) {
  const zone = ZONES[v.zone] ? 'Subarea ' + v.zone + ' · ' + ZONES[v.zone] : v.zone;
  const subject = (v.pledge ? '[Block Pledge] ' : '') + (returning ? 'Returning volunteer: ' : 'New volunteer: ') + v.first + ' ' + v.last + ' — ' + (v.smd || 'SMD ?') + ', ' + (v.zone === 'Anywhere' ? 'any zone' : 'Subarea ' + v.zone);
  const rows = [
    ['Name', v.first + ' ' + v.last], ['Email', v.email], ['Phone', v.phone], ['Language', v.language],
    ['District', v.smd + (ROSTER[v.smd] ? ' (Commissioner ' + ROSTER[v.smd] + ')' : '')], ['Block', v.block || '—'],
    ['Preferred zone', zone], ['Block Pledge', v.pledge ? 'Yes — will care for ' + (v.block || 'their block') + ' once a week for six months' : 'No'], ['Interests', v.interests.join(', ') || '—'], ['Availability', v.availability.join(', ') || '—'],
    ['Group', v.group ? v.group + (v.groupSize ? ' — ' + v.groupSize : '') : 'Individual'], ['Notes', v.notes || '—']
  ];
  const html = '<div style="font-family:Arial,sans-serif;font-size:14px;color:#091f2f">' +
    '<p style="font-size:16px"><b>' + h_(v.first) + '</b> just signed up to volunteer with Clean Up the Heights' + (returning ? ' (they’ve signed up before)' : '') + '.</p>' +
    '<table cellpadding="6" style="border-collapse:collapse">' + rows.map(x => '<tr><td style="color:#586b7d;border-bottom:1px solid #dfe5eb"><b>' + h_(x[0]) + '</b></td><td style="border-bottom:1px solid #dfe5eb">' + h_(x[1]) + '</td></tr>').join('') + '</table>' +
    '<p>Reply to this email to reach ' + h_(v.first) + ' directly. All sign-ups: <a href="' + SpreadsheetApp.getActiveSpreadsheet().getUrl() + '">volunteer sheet</a>.</p></div>';
  const opts = { htmlBody: html, name: SETTINGS.FROM_NAME, replyTo: v.email };
  if (r.cc) opts.cc = r.cc;
  MailApp.sendEmail(r.to, subject, plain_(rows), opts);
}

function postChat_(v, returning) {
  if (!SETTINGS.CHAT_WEBHOOK) return;
  const text = (returning ? '🔁 Returning volunteer: ' : '🌱 New volunteer: ') + v.first + ' ' + v.last.charAt(0) + '. — ' +
    (v.smd || 'SMD ?') + ', ' + (ZONES[v.zone] ? 'Subarea ' + v.zone : v.zone) + (v.interests.length ? ' · ' + v.interests.slice(0, 4).join(', ') : '') + (v.pledge ? ' · 📌 took the Block Pledge' : '');
  try {
    UrlFetchApp.fetch(SETTINGS.CHAT_WEBHOOK, { method: 'post', contentType: 'application/json', payload: JSON.stringify({ text }), muteHttpExceptions: true });
  } catch (e) { console.warn('chat webhook', e); }
}

function sendConfirmation_(v) {
  const zone = ZONES[v.zone] ? 'Subarea ' + v.zone + ' (' + ZONES[v.zone] + ')' : 'wherever volunteers are needed';
  const com = ROSTER[v.smd] ? ' Commissioner ' + ROSTER[v.smd] + ' (SMD ' + v.smd + ') has been copied and may reach out too.' : '';
  const body = 'Hi ' + v.first + ',\n\nThanks for signing up to volunteer with Clean Up the Heights! We’ll be in touch about cleanups in ' + zone + '.' + com +
    (v.pledge ? '\n\nThanks for taking the Block Pledge — once a week, for six months, your block gets a little care: sweep or bag litter, clear the tree box, and report to 311 anything bigger than you can handle. At six months you can renew, or make it official through DPW’s Adopt-A-Block program.' : '') +
    '\n\nIn the meantime, you can see what’s planned for your block at ' + SETTINGS.SITE_URL + '#block, and report anything you spot to 311 (311.dc.gov, the DC311 app, or call 311).' +
    '\n\nSee you out there,\nANC 1A · Permanent Special Committee on Public Life and Neighborhood Planning\n\nYou’re receiving this because you signed up at ' + SETTINGS.SITE_URL + 'signup.html. Reply to unsubscribe.';
  MailApp.sendEmail(v.email, 'You’re on the list — Clean Up the Heights', body, { name: SETTINGS.FROM_NAME, replyTo: SETTINGS.ALERT_TO.split(',')[0] });
}

// ---------- daily digest (optional) ----------
function installDigest() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'sendDailyDigest').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('sendDailyDigest').timeBased().everyDays(1).atHour(8).inTimezone('America/New_York').create();
}
function sendDailyDigest() {
  const sh = sheet_();
  if (sh.getLastRow() < 2) return;
  const since = Date.now() - 24 * 3600 * 1000;
  const rows = sh.getRange(2, 1, sh.getLastRow() - 1, HEADERS.length).getValues().filter(r => new Date(r[0]).getTime() >= since);
  if (!rows.length) return;
  const byZone = {};
  rows.forEach(r => { const z = String(r[10]).split(' — ')[0] || '?'; byZone[z] = (byZone[z] || 0) + 1; });
  const lines = rows.map(r => '• ' + r[1] + ' ' + r[2] + ' — ' + r[9] + ', ' + r[10] + (r[11] ? ' · ' + r[11] : ''));
  MailApp.sendEmail(SETTINGS.ALERT_TO, 'Clean Up the Heights: ' + rows.length + ' new sign-up' + (rows.length > 1 ? 's' : '') + ' in the last 24 hours',
    'By zone: ' + Object.keys(byZone).map(z => z + ' (' + byZone[z] + ')').join(', ') + '\n\n' + lines.join('\n') + '\n\nSheet: ' + SpreadsheetApp.getActiveSpreadsheet().getUrl(),
    { name: SETTINGS.FROM_NAME });
}

// ---------- helpers ----------
function setup() { sheet_(); }  // run once to create the tab and authorize mail
function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SETTINGS.SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SETTINGS.SHEET_NAME);
    sh.appendRow(HEADERS);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#daedfe');
  }
  return sh;
}
// Strip leading formula characters so a sign-up can never run as a spreadsheet formula.
function clean_(v, max) {
  let s = String(v == null ? '' : v).trim().slice(0, max || 500);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}
function list_(a) { return (Array.isArray(a) ? a : []).slice(0, 20).map(x => clean_(x, 80)).filter(Boolean); }
function h_(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function plain_(rows) { return rows.map(x => x[0] + ': ' + x[1]).join('\n'); }
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

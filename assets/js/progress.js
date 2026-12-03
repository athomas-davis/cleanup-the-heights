/*
 * Clean Up the Heights — Commission-reported progress.
 *
 * SCPL updates this file with each quarterly report to the Commission
 * (R26-0037, "BE IT ORDERED"). Anything left as null shows on the site as
 * "Baseline pending". Live measures (Adopt-A-Block, 311 volume, logged
 * cleanups) come from Open Data DC and need no entry here.
 */
window.COHI_PROGRESS = {
  // Date of the latest quarterly report to the Commission, e.g. '2027-01-14'.
  lastReport: null,

  // Section VII indicators reported by SCPL, keyed by indicator number.
  // Example: 2: { value: 14, unit: 'tree boxes', note: 'Kenyon St & Park Rd, Q4 2026' }
  indicators: {
    2: null,
    3: null,
    5: null,
    6: null,
    7: null,
    8: null,
    9: null
  },

  // Rotating maintenance schedule by subarea (Plan, Section III). The pilot
  // zone is set by SCPL with the commissioner(s) for that district.
  // Example: A: { status: 'Pilot zone', rotation: 'Second Saturday, monthly', next: '2027-01-09' }
  schedule: {
    A: { status: 'Planning', rotation: null, next: null },
    B: { status: 'Planning', rotation: null, next: null },
    C: { status: 'Planning', rotation: null, next: null },
    D: { status: 'Planning', rotation: null, next: null },
    E: { status: 'Planning', rotation: null, next: null }
  },

  // Public cleanups open to any neighbor. Newest last; past dates hide automatically.
  // Example:
  // { date: '2027-01-09', start: '9:00 AM', end: '11:00 AM', subarea: 'B',
  //   title: 'Civic Plaza tree box refresh', meet: 'Civic Plaza fountain, 14th & Park Rd NW',
  //   host: 'SCPL with Civic Plaza Partners', rsvp: 'mailto:1A06@anc.dc.gov' }
  cleanups: []
};

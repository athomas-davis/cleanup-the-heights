/*
 * Clean Up the Heights — Commission-reported progress.
 *
 * SCPL updates this file with each quarterly report to the Commission
 * (R26-0037, "BE IT ORDERED"). Anything left as null shows on the site as
 * "Baseline pending". Live measures (Adopt-A-Block, 311 volume, logged
 * cleanups) come from Open Data DC and need no entry here.
 */
window.COHI_PROGRESS = {
  // Where the project stands: the number of the current phase in D.PHASES
  // (1 Plan adopted · 2 Baseline · 3 Pilot zone · 4 Neighborhood-wide · 5 Report & adjust).
  currentPhase: 2,

  // Project updates, newest first. Shown in "Project at a glance".
  // { date: 'YYYY-MM-DD', title: '…', body: '…', link: 'optional URL' }
  updates: [
    { date: '2026-07-15', title: 'Commission adopts the plan',
      body: 'ANC 1A adopted Resolution R26-0037 and the Columbia Heights Neighborhood Cleanup Plan, directing SCPL to start with a pilot zone and report quarterly.',
      link: 'docs/R26-0037-Resolution-and-Cleanup-Plan.pdf' },
    { date: '2026-06-24', title: 'Committee recommends adoption, 5–0',
      body: 'SCPL reported R26-0037 favorably with amendments adding pilot zones, waste-storage education for buildings, and organizing across district lines.',
      link: 'docs/R26-0037-SCPL-Committee-Report.pdf' }
  ],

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

/*
 * Clean Up the Heights — plan content and reference data.
 * Source: R26-0037 and Exhibit A, the Columbia Heights Neighborhood Cleanup
 * Plan (adopted by ANC 1A on July 15, 2026), and the Clean & Green dashboard.
 */
(function () {
  const D = {};

  // Plan, Section III–IV. Letters follow the Section IV table (D = North
  // Columbia Heights, E = Sherman Avenue & 16th Street), as the Clean & Green
  // dashboard does. Colors are a validated categorical set (CVD-safe, ≥3:1).
  D.SUBAREAS = [
    {
      id: 'A', color: '#e11d48',
      name: 'Central 14th Street Commercial Corridor',
      short: '14th Street Corridor',
      smds: ['1A03', '1A04', '1A05', '1A06', '1A09', '1A10'],
      where: '14th Street NW, 3100–3500 blocks (Columbia Road to Newton Street), side streets to 13th and 15th, 11th Street, and the Metro plazas.',
      focus: 'Streetscape and commercial aesthetic improvements; litter can overflow monitoring.',
      initiatives: [
        'Graffiti removal, and old posters and signs off streetlights, poles and utility boxes',
        'Anti-graffiti coating on utility infrastructure and business exteriors in problem areas',
        'Tree and tree box care',
        'Murals and public art on blank façade walls, with owner permission',
        'Expanded, fully planted tree boxes with bioswale elements'
      ],
      partners: ['DSLBD', 'DDOT Urban Forestry', 'DPW – Office of the Clean City', 'Main Street Program', 'Ward 1 Clean Team', 'Civic Plaza Partners', 'Casey Trees', 'DOEE'],
      adopt: 'Irving Street / Park Road (DC USA complex)'
    },
    {
      id: 'B', color: '#0284c7',
      name: 'Civic Plaza Zone',
      short: 'Civic Plaza',
      smds: ['1A06'],
      where: 'The Columbia Heights Civic Plaza, bounded by Park Road and Kenyon Street NW at 14th Street NW, and the public realm around it.',
      focus: 'Park greening, tree box and tree care, watering, and gateway beautification across the surrounding public realm.',
      initiatives: [
        'Green space restoration; planting of plaza and median gardens and tree boxes',
        'Irrigation improvements and an alternate water source',
        'Inventory of wayfinding signage and interpretive panels on neighborhood history'
      ],
      partners: ['DPR / DGS', 'DPW – Office of the Clean City', 'DDOT Urban Forestry', 'Civic Plaza Partners', 'Park Triangle Apts.', 'Kenyon Square Condominium', 'Small business owners', 'Casey Trees'],
      adopt: 'Kenyon Street NW (1300–1400 and 1100–1200 blocks); Park Road NW (1200–1300 blocks)'
    },
    {
      id: 'C', color: '#d97706',
      name: 'Girard Street Park & South Columbia Heights',
      short: 'Girard St & South',
      smds: ['1A01', '1A08', '1A09', '1A10'],
      where: '14th & Girard Street Park, the Columbia Heights Community Center, and residential blocks within three blocks, including 16th Street NW.',
      focus: 'Block-scale greening where possible, alley remediation, and a sidewalk inventory.',
      initiatives: [
        'Alley cleaning and illegal dumping remediation',
        'Block-by-block tree canopy gap analysis and planting campaign',
        'Sidewalk restoration inventory of cracked and displaced segments',
        'Maintenance of stormwater green infrastructure (bioretention)'
      ],
      partners: ['DPW – Office of the Clean City', 'Casey Trees', 'DOEE'],
      adopt: 'To be identified',
      note: 'The Ward 1 Clean Team does not operate this far south.'
    },
    {
      id: 'D', color: '#15803d',
      name: 'North Columbia Heights',
      short: 'North Columbia Heights',
      smds: ['1A02', '1A04'],
      where: 'Blocks north of Meridian Place NW and the side streets east of 14th Street.',
      focus: 'Illegal dumping, green space creation and maintenance, and vacant property cleanup.',
      initiatives: [
        'Permanent remediation at identified illegal dumping hot spots',
        'Vacant lot cleanups'
      ],
      partners: ['DPW – Office of the Clean City', 'Ward 1 Clean Team'],
      adopt: 'To be identified'
    },
    {
      id: 'E', color: '#7c3aed',
      name: 'Sherman Avenue & 16th Street',
      short: 'Sherman Ave & 16th St',
      smds: ['1A04', '1A06', '1A08', '1A09', '1A10'],
      where: 'The east and west boundary streets of ANC 1A, from Spring Street / New Hampshire Avenue to Euclid Street.',
      focus: 'General improvements, illegal dumping, and street median cleanup.',
      initiatives: [
        'Median and gateway cleanup along Sherman Avenue and 16th Street',
        'Response to dumping hot spots on boundary blocks'
      ],
      partners: ['DPW – Office of the Clean City'],
      adopt: 'To be identified'
    }
  ];

  // Corridor streets per subarea — ported from the Clean & Green dashboard.
  D.CORRIDORS = {
    A: { clip: 'anc', note: '14th St NW, boundary to boundary',
      lines: [{ st: '14TH', ty: 'ST', label: '14th St NW' }] },
    B: { clip: 'range', plaza: true, note: 'The Civic Plaza, Park Rd NW and Kenyon St NW at 14th St',
      lines: [
        { st: 'PARK', ty: 'RD', label: 'Park Rd NW', lo: 1300, hi: 1399, half: 1300, keepFt: 50 },
        { st: 'KENYON', ty: 'ST', label: 'Kenyon St NW', lo: 1300, hi: 1499, half: 1300 }
      ] },
    C: { clip: 'smd', note: 'Girard, Fairmont, Euclid and Harvard Sts NW',
      lines: [{ st: 'GIRARD', ty: 'ST', label: 'Girard St NW' }, { st: 'FAIRMONT', ty: 'ST', label: 'Fairmont St NW' },
        { st: 'EUCLID', ty: 'ST', label: 'Euclid St NW' }, { st: 'HARVARD', ty: 'ST', label: 'Harvard St NW' }] },
    D: { clip: 'smd', note: 'Spring Rd, Monroe St, Newton St / Pl and Otis Pl NW',
      lines: [{ st: 'SPRING', ty: 'RD', label: 'Spring Rd NW' }, { st: 'MONROE', ty: 'ST', label: 'Monroe St NW' },
        { st: 'NEWTON', label: 'Newton St / Pl NW' }, { st: 'OTIS', label: 'Otis Pl NW' }] },
    E: { clip: 'anc', note: 'Sherman Ave NW and 16th St NW',
      lines: [{ st: 'SHERMAN', ty: 'AVE', label: 'Sherman Ave NW' }, { st: '16TH', ty: 'ST', label: '16th St NW' }] }
  };
  // Civic Plaza footprint: 14th St to the Highland Park building line, Park Rd to Kenyon St.
  D.PLAZA_RING = [[-77.03256, 38.92976], [-77.03256, 38.93082], [-77.03158, 38.93082], [-77.03158, 38.92976], [-77.03256, 38.92976]];

  // Plan, Section II.
  D.PRINCIPLES = [
    { t: 'Scale over events', d: 'Volunteer time and capital investment go where they produce noticeable, durable results — not one-day cleanups that reset within weeks.' },
    { t: 'Subarea specificity', d: 'Each corridor and zone gets a strategy shaped by its residents, commissioners and small businesses.' },
    { t: 'Systems thinking', d: 'Beautification and maintenance are treated as one connected system: agencies acting together, with residents involved.' },
    { t: 'Equity', d: 'Time, resources and investment are shared across every subarea, starting with blocks that past efforts passed over.' },
    { t: 'Community co-ownership', d: 'Residents, businesses and community organizations help design, deliver and look after the work.' },
    { t: 'Measurable accountability', d: 'Every initiative carries a baseline, defined indicators and regular public reporting.' }
  ];

  // Plan, Section V.
  D.PROGRAMS = [
    { k: 'Rapid response', t: 'Rapid-Response Blight Remediation', target: 'Same week / month',
      d: 'A standing protocol with DPW and the Office of the Clean City to respond to illegal dumping, graffiti and damaged street furniture — with accountable agency contacts and public reporting on response times.' },
    { k: 'Trees', t: 'Tree Canopy Expansion Campaign', target: '100+ new trees in two years',
      d: 'With DDOT’s Urban Forestry Division, DOEE and Casey Trees: larger tree boxes with structural soil where needed, heat-tolerant species, and priority for blocks with little or no canopy.' },
    { k: 'Public art', t: 'Public Art Master Plan', target: '15+ priority sites',
      d: 'Murals, sculpture and interpretive installations, prioritizing Columbia Heights artists — including a “Welcome to Columbia Heights” marker — coordinated with the DC Commission on the Arts and Humanities and the Office of Planning.' },
    { k: 'Stewardship', t: 'Stewardship & Maintenance Partnerships', target: 'Adopt-A-Block, block by block',
      d: 'Block clubs, community organizations, faith institutions and businesses adopt public spaces and tree boxes through Adopt-A-Block — supplementing, never replacing, city services.' }
  ];

  // Plan, Section VII — performance indicators. `live` ones are computed from
  // Open Data DC; the rest are reported by SCPL in assets/js/progress.js.
  D.INDICATORS = [
    { n: 1, term: 'Short-term', t: 'Blocks with active stewardship agreements, including Adopt-A-Block', live: 'adopted' },
    { n: 2, term: 'Short-term', t: 'Tree boxes / tree wells planted, repaired or upgraded' },
    { n: 3, term: 'Short-term', t: 'Illegal dumping hot spots remediated (roll-off days, collection sites, bulk pickups)' },
    { n: 4, term: 'Medium-term', t: '311 complaint volume for litter, dumping and graffiti, against baseline', live: 'ldg' },
    { n: 5, term: 'Medium-term', t: 'Signage for anti-litter, pet waste, bird feeding and rodent mitigation' },
    { n: 6, term: 'Medium-term', t: 'Public art installations completed' },
    { n: 7, term: 'Medium-term', t: 'Resident satisfaction (annual neighborhood survey)' },
    { n: 8, term: 'Long-term', t: 'Capital and programmatic investment secured and deployed, by subarea' },
    { n: 9, term: 'Long-term', t: 'Sidewalks and crosswalks restored or replaced' }
  ];

  // Who does what — agencies and partners named in the plan.
  // `line` is the one-sentence role; `tile` is the short service list.
  D.AGENCIES = [
    { abbr: 'DPW', name: 'Department of Public Works', icon: 'truck', tone: 'forest',
      line: 'Sweeps streets and alleys, collects bulk trash, clears illegal dumping, removes graffiti and services public litter cans.',
      tile: ['Streets & Alleys', 'Bulk & Dumping', 'Graffiti', 'Litter Cans'] },
    { abbr: 'OCC', name: 'Office of the Clean City', icon: 'broom', tone: 'mustard',
      line: 'Backs neighbor-led cleanups: Adopt-A-Block, bags, gloves and tools through Helping Hand, and the cleanup log that counts every bag and volunteer. Now administered by DPW.',
      tile: ['Adopt-A-Block', 'Cleanup Supplies', 'Cleanup Log', 'Volunteer Groups'] },
    { abbr: 'DDOT', name: 'Urban Forestry Division', icon: 'tree', tone: 'brick',
      line: 'Street trees and tree boxes — planting, pruning, structural soil — plus sidewalk and public-space repair.',
      tile: ['Street Trees', 'Tree Boxes', 'Sidewalk Repair'] },
    { abbr: 'DPR · DGS', name: 'Parks & General Services', icon: 'leaf', tone: 'mustard',
      line: 'Grounds of the Civic Plaza, Girard Street Park and the Community Center — landscaping, mowing and facility repair.',
      tile: ['Civic Plaza', 'Park Grounds', 'Landscaping'] },
    { abbr: 'DOEE', name: 'Energy & Environment', icon: 'sprout', tone: 'sky',
      line: 'Stormwater green infrastructure and bioretention, and Trash Free DC litter tracking.',
      tile: ['Green Infrastructure', 'Stormwater', 'Litter Data'] },
    { abbr: 'DSLBD', name: 'Small & Local Business Development', icon: 'store', tone: 'brick',
      line: 'Clean Team grants for commercial corridors and the Main Street Program’s seasonal care of 14th and 11th Streets.',
      tile: ['Clean Team Grants', 'Main Street', 'Business Partners'] },
    { abbr: 'CLEAN TEAM', name: 'Ward 1 Clean Team', icon: 'broom', tone: 'forest',
      line: 'Daily litter removal along 14th Street NW from Columbia Road to Spring Road — sidewalks, gutters and tree pits.',
      tile: ['14th Street', 'Sidewalks & Gutters', 'Tree Pits'] },
    { abbr: 'CASEY TREES', name: 'Casey Trees', icon: 'tree', tone: 'sky',
      line: 'Nonprofit partner on the campaign for 100+ new trees, starting with blocks that have little or no canopy.',
      tile: ['Tree Planting', 'Tree Care', 'Canopy Gaps'] },
    { abbr: 'CAH · OP', name: 'Arts & Planning', icon: 'art', tone: 'mustard',
      line: 'The DC Commission on the Arts and Humanities and the Office of Planning, on the Public Art Master Plan and a “Welcome to Columbia Heights” marker.',
      tile: ['Public Art', 'Murals', 'Wayfinding'] }
  ];

  // Volunteer sign-up choices.
  D.INTERESTS = [
    { v: 'Litter pickups', icon: 'trash' },
    { v: 'Alley cleanups', icon: 'broom' },
    { v: 'Tree box care & watering', icon: 'tree' },
    { v: 'Planting & greening', icon: 'sprout' },
    { v: 'Graffiti & poster removal', icon: 'spray' },
    { v: 'Murals & public art', icon: 'art' },
    { v: 'Adopting a block', icon: 'block' },
    { v: 'Being a block captain', icon: 'users' },
    { v: 'Organizing cleanups', icon: 'calendar' },
    { v: 'Building waste education', icon: 'building' },
    { v: 'Business sponsorship', icon: 'store' },
    { v: 'Outreach & translation', icon: 'hands' }
  ];
  D.AVAILABILITY = ['Weekday mornings', 'Weekday evenings', 'Saturday mornings', 'Sunday afternoons', 'Whenever I can'];

  // Partner lockups in the "In coordination with" band (named in the plan, not endorsements).
  D.LOCKUPS = [
    { top: 'Advisory Neighborhood', main: 'ANC 1A', mark: 'anc' },
    { top: 'Department of', main: 'Public Works', mark: 'DPW' },
    { top: 'Office of the', main: 'Clean City', mark: 'OCC' },
    { top: 'District Department of', main: 'Transportation', mark: 'DDOT' },
    { top: 'Department of', main: 'Parks & Recreation', mark: 'DPR' },
    { top: 'Department of', main: 'General Services', mark: 'DGS' },
    { top: 'Department of', main: 'Energy & Environment', mark: 'DOEE' },
    { top: 'Small & Local', main: 'Business Development', mark: 'DSLBD' },
    { top: 'Ward 1', main: 'Clean Team', mark: 'W1' },
    { top: 'Nonprofit partner', main: 'Casey Trees', mark: 'CT' },
    { top: 'DC Commission on the', main: 'Arts & Humanities', mark: 'CAH' }
  ];

  // 311 cleanup taxonomy — the live DC 311 service codes the Clean & Green dashboard reads.
  D.CATS = [
    { id: 'litter', icon: 'trash', tone: 'orange', name: 'Litter & collection', codes: ['Trash Collection - Missed', 'Recycling Collection - Missed', 'Public Space Litter Can-Collection', 'Public Space Litter Can Repair', 'Public Space Litter Can Installation', 'Public Space Litter Can Removal', 'DGS - Overflowing Recycling Can'] },
    { id: 'dumping', icon: 'truck', tone: 'red', name: 'Illegal dumping & bulk', codes: ['Illegal Dumping', 'Bulk Collection', 'Sanitation Enforcement', 'Vacant Lot - Public Property Only', 'DOB - Vacant Private Property Inspection', 'Abandoned Bicycle'] },
    { id: 'graffiti', icon: 'spray', tone: 'purple', name: 'Graffiti & posters', codes: ['Graffiti Removal', 'Illegal Poster'] },
    { id: 'green', icon: 'leaf', tone: 'green', name: 'Trees & green space', codes: ['Tree Planting', 'Tree Pruning', 'Tree Removal', 'Tree Inspection', 'Tree Inspection - Tree Down', 'Grass and Weeds Mowing', 'DGS Grounds Landscaping (DGS)', 'Scheduled Yard Waste', 'Leaf  Collection Missed'] },
    { id: 'walk', icon: 'road', tone: 'blue', name: 'Alleys, sidewalks & public space', codes: ['Alley Cleaning', 'Alley Repair', 'Sidewalk Repair', 'Public Space Inspection'] },
    { id: 'pests', icon: 'rat', tone: 'slate', name: 'Rodents & pet waste', codes: ['DC Health Rodent & Vector Control', 'Rodent Inspection and Treatment', 'Rat Replacement Containers', 'Dead Animal Collection', 'Pet Waste Complaint'] },
    { id: 'realm', icon: 'lamp', tone: 'yellow', name: 'Lighting & park facilities', codes: ['Streetlight Repair Investigation', 'DGS - Playground Repair', 'DC Dog Park Maintenance (DGS)'] }
  ];
  // Indicator 4 counts litter, dumping and graffiti.
  D.LDG = ['litter', 'dumping', 'graffiti'];

  // Commissioner roster (anc1a.org), as carried by the Clean & Green dashboard.
  D.ROSTER = {
    '1A01': { name: 'Jaspal Bhatia', phone: '(202) 656-5202' },
    '1A02': { name: 'Dieter Lehmann Morales', phone: '(202) 780-7198' },
    '1A03': { name: 'Carlo Perri', phone: '(202) 539-7303' },
    '1A04': { name: 'Jeremy Sherman', phone: '(443) 218-2298' },
    '1A05': { name: 'Christine Miller', phone: '(202) 573-8579' },
    '1A06': { name: 'Anthony Thomas-Davis', phone: '(202) 855-8550' },
    '1A07': { name: 'Shane McCarthy', phone: '(203) 300-2178' },
    '1A08': { name: 'Shira Davidson', phone: '(202) 695-7921' },
    '1A09': { name: 'Daniella Kelley', phone: '' },
    '1A10': { name: 'Billy Easley II', phone: '(202) 643-4150' }
  };

  D.LINKS = {
    portal311: 'https://311.dc.gov',
    app311: 'https://ouc.dc.gov/page/dc311-mobile-app',
    about311: 'https://ouc.dc.gov/page/311-about',
    adoptABlock: 'https://adopt-a-block-dcgis.hub.arcgis.com/',
    helpingHand: 'https://dpw.dc.gov/helpinghand',
    cleanupLog: 'https://survey123.arcgis.com/share/53914d35502340669be7f01dea9e7db5',
    springCleanup: 'https://www.springcleanupweek.com/',
    cleanTeams: 'https://dslbd.dc.gov/service/clean-teams',
    caseyTrees: 'https://caseytrees.org/',
    trashFree: 'https://doee.dc.gov/node/1824956',
    resolution: 'docs/R26-0037-Resolution-and-Cleanup-Plan.pdf',
    report: 'docs/R26-0037-SCPL-Committee-Report.pdf'
  };

  window.COHI_DATA = D;
})();

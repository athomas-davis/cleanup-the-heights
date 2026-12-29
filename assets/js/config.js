/*
 * Clean Up the Heights — site configuration.
 * Everything a Commission volunteer may need to change without touching the
 * page code lives here.
 */
window.COHI_CONFIG = {
  // The full Clean & Green stewardship dashboard — scheduling cleanups,
  // logging results, requesting block support. The "Volunteer Hub".
  dashboardUrl: 'https://athomas-davis.github.io/ANC1A-clean-green/',

  // Where volunteer sign-ups go when no intake endpoint is configured below.
  // Sign-ups open a pre-filled email to this address instead.
  contactEmail: '1A06@anc.dc.gov',
  // false = every sign-up goes only to contactEmail (current setting).
  // true  = also copy the volunteer's district commissioner (<SMD>@anc.dc.gov).
  ccCommissioner: false,
  contactLabel: 'the Permanent Special Committee on Public Life and Neighborhood Planning (SCPL)',

  // Optional: the deployed Google Apps Script web-app URL (see README, "Sign-up alerts").
  // When set, sign-ups go to the Commission's sheet and trigger email alerts.
  intakeUrl: '',

  commissionUrl: 'https://anc1a.org',

  // Hero tiles. Leave empty to show the illustrated tiles. To use photos,
  // add up to four files to assets/img/photos/ and list them in order, e.g.
  // ['assets/img/photos/hero-1.jpg', 'assets/img/photos/hero-2.jpg', ...]
  heroPhotos: [],


  // Open Data DC / DC GIS — the same live sources the Clean & Green dashboard reads.
  gis: {
    base: 'https://maps2.dcgis.dc.gov/dcgis/rest/services/DCGIS_DATA',
    basemap: 'https://maps2.dcgis.dc.gov/dcgis/rest/services/DCGIS_DATA/DC_Basemap_LightGray_WebMercator/MapServer/tile/{z}/{y}/{x}',
    cleanupSurvey: 'https://utility.arcgis.com/usrsvcs/servers/541796ec360c4390ac3a4cc673735f4d/rest/services/DCGIS_APPS/OCC_CleanUp_App/FeatureServer/0/query'
  },

  // Live-progress window and the radius used for "reports near this address".
  windowDays: 90,
  nearbyFeet: 800
};

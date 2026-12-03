# Clean Up the Heights

A standalone public site for ANC 1A's neighborhood-wide cleanup, putting the *Columbia Heights Neighborhood Cleanup Plan* (Resolution R26-0037, adopted July 15, 2026) into action.

Two pages: `index.html` (the program site) and `signup.html` (volunteer sign-up). Both are static and need no build step. The Columbia Heights Clean & Green dashboard serves as its Volunteer Hub.

## What's on the page

| Section | What it does |
|---|---|
| Hero | Mission, an illustrated rowhouse block, and key plan figures |
| Three ways to help | Tell 311 · Show up · Take a block |
| Live progress | A plain-language summary, 311 cleanup requests closed, closed vs. open by type, neighbor stewardship, and the plan's nine measures, filterable by subarea or SMD |
| Your block | Map of the five subarea zones with address lookup: commissioner, Clean Team coverage, nearby 311 reports, rotation, and what the plan calls for |
| Tell 311 | Online, app, call and text, plus the latest live cleanup report in ANC 1A |
| Who does what | Agencies and partners named in the plan |
| Pitch in | Join, host, adopt, be a block captain, and a link to sign up |
| The plan | Background, four program targets, and PDFs |

## Volunteer sign-up (`signup.html`)

The form collects name, email, mobile phone, language, group, **SMD**, **preferred cleanup zone** (Subarea A–E or anywhere), **cleanup and beautification interests**, availability and notes, plus consent to be contacted.

- An address lookup (DC Master Address Repository) fills in the SMD and highlights that district's subareas. Only the **block** is saved, not the full address.
- Links from the map prefill the form, e.g. `signup.html?zone=B&smd=1A06`.
- Without an intake URL, the form opens a pre-filled email to `contactEmail` and copies the SMD commissioner.

### Sign-up alerts (Google Apps Script)

`apps-script/Code.gs` turns a Google Sheet into the volunteer list and alert system. For each sign-up it:

1. adds a row to the **Signups** tab and flags returning volunteers;
2. **emails an instant alert** to `ALERT_TO`, copying the volunteer's commissioner (`<SMD>@anc.dc.gov`) and any zone lead in `ZONE_LEADS`. Replying goes straight to the volunteer;
3. optionally posts to a **Google Chat or Slack** channel (`CHAT_WEBHOOK`);
4. optionally emails the volunteer a **confirmation** (`SEND_CONFIRMATION`).

Run `installDigest` once to also get a **daily 8 a.m. summary** of the last 24 hours.

**Setup**

1. Create a Google Sheet. Open **Extensions → Apps Script** and paste in `Code.gs`. Adjust `SETTINGS` at the top.
2. Run `setup` once and approve the permissions it asks for (Sheets and Gmail).
3. Choose **Deploy → New deployment → Web app**. Set **Execute as** to *Me* and **Who has access** to *Anyone*.
4. Copy the `/exec` URL into `intakeUrl` in `assets/js/config.js`.

Gmail sending limits apply: about 100 recipients a day on a personal Google account and 1,500 on Workspace. Each sign-up uses one or two alert emails, plus one confirmation.

## Hero photos

The four hero tiles are illustrated until photos are added. To use photos, add them to `assets/img/photos/` and list their paths in `heroPhotos` in `assets/js/config.js`. Use photos the Commission has the rights to.

## Data

Everything live is read **in the visitor's browser** from Open Data DC / DC GIS, the same services the Clean & Green dashboard uses:

- 311 service requests (`ServiceRequests/MapServer/13`), limited to the dashboard's cleanup service codes in Ward 1, then clipped to ANC 1A SMDs
- Adopt-A-Block segments (`Public_Service_WebMercator/MapServer/63`)
- Logged cleanups from the Office of the Clean City cleanup survey (`OCC_CleanUp_App`), falling back to `Public_Service_WebMercator/MapServer/68`
- SMD boundaries, DDOT roadway blocks (for subarea corridors) and MAR address points

There is no server and no build step.

## Updating the site (no code needed)

| To change… | Edit |
|---|---|
| Dashboard link, contact email, sign-up endpoint | `assets/js/config.js` |
| Quarterly indicator values, subarea rotation schedule, public cleanups | `assets/js/progress.js` |
| Plan text, subareas, partners, roster | `assets/js/data.js` |

`progress.js` includes commented examples for each entry. Past cleanups hide automatically.

## Deploy on GitHub Pages

```bash
git remote add origin https://github.com/athomas-davis/clean-up-the-heights.git
git push -u origin main
```

Then go to **Settings → Pages → Deploy from a branch → `main` / root**. The site will be published at `https://athomas-davis.github.io/clean-up-the-heights/`. For a custom domain, add a `CNAME` file.

## Local preview

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

## Credits

- Leaflet 1.9.4 (BSD-2) and Turf 7 (MIT) are vendored in `assets/vendor/`.
- Archivo (SIL OFL) is in `assets/fonts/`.
- The plan and committee report PDFs are in `docs/`.

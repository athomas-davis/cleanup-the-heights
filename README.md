# Clean Up the Heights

A standalone public site for ANC 1A's neighborhood-wide cleanup, putting the *Columbia Heights Neighborhood Cleanup Plan* (Resolution R26-0037, adopted July 15, 2026) into action.

Two pages: `index.html` (the program site) and `signup.html` (volunteer sign-up). Both are static and need no build step. The Columbia Heights Clean & Green dashboard serves as its Volunteer Hub.

> **Coming-soon mode.** `index.html` on `main` is currently a coming-soon landing page. The sign-up form (`signup.html`), the printable flyer and the plan PDFs stay live.
> Sign-ups currently go only to `1A06@anc.dc.gov`. To copy each volunteer's district commissioner again, set `ccCommissioner: true` in `assets/js/config.js` and `CC_COMMISSIONER: true` in `apps-script/Code.gs`.
> Partner logos: drop official files into `assets/img/partners/` (names listed in that folder's README) and they replace the text badges.
> The full homepage is saved on the `full-site` branch and in commit `10b50c2`. To launch it, run `git checkout full-site -- index.html` (or `git checkout 10b50c2 -- index.html`), then commit and push.

## What's on the page

| Section | What it does |
|---|---|
| Hero | Mission, four photo/illustration tiles, and a **"What's happening on my block?"** address check that jumps to the map |
| Ticker | Live counts from District data |
| Project at a glance | Current phase and description, key facts (authority, lead, coverage, targets, reporting, contact), dated **project updates**, and a five-phase **lifecycle tracker** (Complete / In progress / Up next / Upcoming / Ongoing) |
| Three ways in | Report it · Show up · Take a block |
| Partners | "Working in coordination with" band, plus the agencies and partners named in the plan, including the Office of the Clean City |
| Report / Pledge / Host | 311 options with the latest live report, the **Block Pledge**, and a five-step **host-a-cleanup** guide with posted cleanups |
| Live progress | Plain-language summary, requests closed by type, neighbor stewardship, and the plan's nine measures, filterable by subarea or SMD |
| Your block | A **rotation board** (status, rotation and next date per subarea) and the subarea map with address lookup |
| Toolkit | Printable flyer, plan and committee report PDFs, Helping Hand supplies, Adopt-A-Block, cleanup log |
| FAQ | Common questions, kept in `data.js` |

`flyer.html` is a one-page, letter-size flyer with QR codes for the sign-up form and the site. If the site's address changes from `https://cleanuptheheights.org/`, regenerate `assets/img/qr-signup.svg` and `assets/img/qr-site.svg`.

## Volunteer sign-up (`signup.html`)

The form collects name, email, mobile phone, language, group, **SMD**, **preferred cleanup zone** (Subarea A–E or anywhere), **cleanup and beautification interests**, availability and notes, plus consent to be contacted.

- An address lookup (DC Master Address Repository) fills in the SMD and highlights that district's subareas. Only the **block** is saved, not the full address.
- Links from the map prefill the form, e.g. `signup.html?zone=B&smd=1A06`. `signup.html?pledge=1` pre-checks the **Block Pledge** (and the block captain interest).
- Without an intake URL, the form opens a pre-filled email to `contactEmail` and copies the SMD commissioner.

### Sign-up alerts (Google Apps Script)

`apps-script/Code.gs` turns a Google Sheet into the volunteer list and alert system. For each sign-up it:

1. adds a row to the **Signups** tab and flags returning volunteers;
2. **emails an instant alert** to `ALERT_TO` (subject starts with `[Block Pledge]` when the volunteer took it), copying the volunteer's commissioner (`<SMD>@anc.dc.gov`) and any zone lead in `ZONE_LEADS`. Replying goes straight to the volunteer;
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
| **Current project phase** (`currentPhase`), **project updates**, quarterly indicator values, the rotation board (`schedule`: status, rotation, next date), public cleanups | `assets/js/progress.js` |
| Phase descriptions, toolkit links, FAQ | `assets/js/data.js` (`PHASES`, `TOOLKIT`, `FAQ`) |
| Plan text, subareas, partners, roster | `assets/js/data.js` |

`progress.js` includes commented examples for each entry. Past cleanups hide automatically. On the rotation board, a status containing "Pilot" shows coral, "Active" or "Rotation" shows gold, and anything else shows as planning.

If the Sheet was set up before the Block Pledge was added, type `Block Pledge` into the first empty header cell (column S) of the Signups tab.

## Deploy on GitHub Pages

```bash
git remote add origin https://github.com/athomas-davis/cleanup-the-heights.git
git push -u origin main
```

Then go to **Settings → Pages → Deploy from a branch → `main` / root**. The site is published at `https://cleanuptheheights.org/` (custom domain, set in Settings → Pages; it also answers at `https://athomas-davis.github.io/cleanup-the-heights/`). For a custom domain, add a `CNAME` file.

## Local preview

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

## Credits

- Leaflet 1.9.4 (BSD-2) and Turf 7 (MIT) are vendored in `assets/vendor/`.
- Archivo (SIL OFL) is in `assets/fonts/`.
- The plan and committee report PDFs are in `docs/`.

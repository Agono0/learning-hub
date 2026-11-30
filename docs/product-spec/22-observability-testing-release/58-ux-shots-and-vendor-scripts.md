# 22.58 UX shots and vendor sqlite scripts

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `scripts/ux-shots.mjs` lines 1 to 119 and `scripts/vendor-sqlite-wasm.mjs` lines 1 to 22, both read in full. Neither script was run. The gitignore entry and the workflow use were not checked. Findings: the default output path is one machine; the route list is hand made; the phone shots set no theme; the browser is not closed on error; the wait accepts any 200.

### REL-2810 UX shots tool purpose and arguments

- **Parent / sub-features:** REL-2674
- **What it does:** The tool takes full page screenshots of the app for UX review.
- **Rules and edge cases:**
  - 1. The tool is an audit aid, not a test and not a build.
  - 2. It takes a base URL and an output folder as arguments.
  - 3. The base URL defaults to localhost port 3000.
  - 4. The default output folder is a fixed Windows temp path of one developer machine, a finding for any other machine.
  - 5. Shots are written outside the repo and are never committed.
  - 6. The playwright package is imported from the test runner package.
  - 7. The tool assumes a dev server is running or starting.
  - 8. A test is not expected; a check asserts the output folder default is documented.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `scripts/ux-shots.mjs`:`:1` to `:14`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; the script is not run in this pass.
- **Sources:** `scripts/ux-shots.mjs`:`:1` to `:14`
- **Baseline:** `[x]` exists, portable default `[ ]`.
- **Arabic and RTL:** No user text; the audit shots show English UI only and Arabic is a finding.

### REL-2811 UX shots route list

- **Parent / sub-features:** REL-2674
- **What it does:** The tool holds a fixed list of routes and which ones get a light theme shot.
- **Rules and edge cases:**
  - 1. The route list holds sixteen route and name pairs, from the dashboard to a deliberate missing route.
  - 2. The missing route gives a 404 shot.
  - 3. The list names pages by hand and can drift from the real routes, a finding.
  - 4. The list has no sharing, league, course or group pages in the lines read, a finding.
  - 5. Only dashboard, review, settings and decks are shot in the light theme.
  - 6. The other pages are shot in dark and on the phone only.
  - 7. A comment ties the task pages to a past epic and its screenshots.
  - 8. A test compares the list with the real page folders and reports the missing ones.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `scripts/ux-shots.mjs`:`:15` to `:34`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; the script is not run in this pass.
- **Sources:** `scripts/ux-shots.mjs`:`:15` to `:34`
- **Baseline:** `[x]` exists, drift check `[ ]`.
- **Arabic and RTL:** No user text; the audit shots show English UI only and Arabic is a finding.

### REL-2812 UX shots wait for server

- **Parent / sub-features:** REL-2674
- **What it does:** The tool waits for the dev server before it captures anything.
- **Rules and edge cases:**
  - 1. The wait loop polls the base URL every 300 ms.
  - 2. Each request has a 2.5 second limit.
  - 3. The loop gives up after 180 seconds and throws an error that names the base URL.
  - 4. Only an ok response counts as up, so a redirect to an error page that returns 200 passes, a finding.
  - 5. The loop uses no shell sleep.
  - 6. Request errors are swallowed on purpose while the server starts.
  - 7. The base URL is not checked to be local, so the tool can run against any host, a finding.
  - 8. A test starts a stub server late and asserts the loop passes.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `scripts/ux-shots.mjs`:`:36` to `:48`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; the script is not run in this pass.
- **Sources:** `scripts/ux-shots.mjs`:`:36` to `:48`
- **Baseline:** `[x]` exists, host check `[ ]`.
- **Arabic and RTL:** No user text; the audit shots show English UI only and Arabic is a finding.

### REL-2813 UX shots desktop capture

- **Parent / sub-features:** REL-2674
- **What it does:** The tool captures each route in the dark theme and a subset in the light theme.
- **Rules and edge cases:**
  - 1. The tool makes the output folder first and then launches the browser.
  - 2. Desktop shots use a window of 1440 by 900.
  - 3. The dark and light themes each get a new context.
  - 4. The theme and the onboarding dismissed flag are put in local storage before any page script runs.
  - 5. Each page is loaded to the load event with a 60 second limit.
  - 6. The tool waits 1.8 seconds, scrolls down in steps of at least 600 pixels with 180 ms pauses, then back to the top.
  - 7. The shot is full page and is named theme, dash, page name.
  - 8. A test with a stub page asserts the count and the file names.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `scripts/ux-shots.mjs`:`:50` to `:86`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; the script is not run in this pass.
- **Sources:** `scripts/ux-shots.mjs`:`:50` to `:86`
- **Baseline:** `[x]` exists, fixed waits `[~]`.
- **Arabic and RTL:** No user text; the audit shots show English UI only and Arabic is a finding.

### REL-2814 UX shots phone capture and summary

- **Parent / sub-features:** REL-2674
- **What it does:** The tool captures all routes at phone size and prints a summary.
- **Rules and edge cases:**
  - 1. The phone context is 390 by 844 pixels.
  - 2. It dismisses onboarding but sets no theme, so the phone shots use the default theme, a finding.
  - 3. Every route is shot on the phone.
  - 4. The scroll code is a copy of the desktop code, a finding.
  - 5. Shots are named phone, dash, page name.
  - 6. A counter numbers the shots and the last line prints the count and the folder.
  - 7. The summary uses an arrow glyph and a count, which is operator text only.
  - 8. A test asserts the phone viewport and the file names.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `scripts/ux-shots.mjs`:`:88` to `:115`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; the script is not run in this pass.
- **Sources:** `scripts/ux-shots.mjs`:`:88` to `:115`
- **Baseline:** `[x]` exists, theme `[ ]`.
- **Arabic and RTL:** No user text; the audit shots show English UI only and Arabic is a finding.

### REL-2815 UX shots failure path

- **Parent / sub-features:** REL-2674
- **What it does:** The tool stops on the first failure and sets the exit code.
- **Rules and edge cases:**
  - 1. Any error is printed and the exit code is set to 1.
  - 2. The browser is not closed in the error path, so a failed run can leave a browser open, a finding.
  - 3. A page load failure stops the whole run and later shots are lost.
  - 4. No retry exists per page.
  - 5. The tool does not check for console errors or blank pages.
  - 6. There is no pixel or layout check, only files.
  - 7. It does not run in CI in the lines read; the workflows were not searched in this entry.
  - 8. A test makes a page fail and asserts the exit code.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `scripts/ux-shots.mjs`:`:116` to `:119`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; the script is not run in this pass.
- **Sources:** `scripts/ux-shots.mjs`:`:116` to `:119`
- **Baseline:** `[x]` exists, cleanup `[ ]`.
- **Arabic and RTL:** No user text; the audit shots show English UI only and Arabic is a finding.

### REL-2816 Vendor sqlite wasm script

- **Parent / sub-features:** REL-2201
- **What it does:** The script copies the sqlite wasm build into the public folder for the Tauri target.
- **Rules and edge cases:**
  - 1. The script copies three files of the sqlite wasm browser build into the web public folder.
  - 2. The files are index.mjs, sqlite3.wasm and the opfs async proxy script.
  - 3. The output folder is apps/web/public/vendor/sqlite-wasm and is created if missing.
  - 4. The package is found through the web app package so the workspace version is used.
  - 5. A missing package or file throws a plain Node error, a finding.
  - 6. The copy runs before every Tauri build per its comment and the output folder is ignored by git.
  - 7. The script prints one line that names the output folder.
  - 8. A test runs the script in a copy and asserts the three files exist.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `scripts/vendor-sqlite-wasm.mjs`:`:1` to `:22`
- **Dependencies:** REL-2201
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; the script is not run in this pass.
- **Sources:** `scripts/vendor-sqlite-wasm.mjs`:`:1` to `:22`
- **Baseline:** `[x]` exists, error text `[ ]`.
- **Arabic and RTL:** No user text; the audit shots show English UI only and Arabic is a finding.

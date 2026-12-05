# 08.404 Ambient focus: the distraction log and the Device Owner panel

**Status:** reachable - `apps/web/app/focus/page.tsx` exists and the import graph reaches it; `apps/web/tests/device-owner.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The panels are `DistractionAppsPanel` and `DeviceOwnerPanel` in `apps/web/app/focus/page.tsx`, the routes are `apps/web/src/server/handlers/distractions/route.ts` and the `/focus/distractions` handlers in `apps/server/src/routes/focus.ts`, the repo is `packages/db/src/repos/focus-extras.ts`, and the bridge is `apps/web/src/platform/device-owner.ts`. The emergency dialer tile beside them is covered by LOK-701 and is not re-specified here.

### AMB-40400 A distraction list that nothing reads

- **Parent / sub-features:** child of AMB-900, children AMB-40400.1 (the readers), AMB-40400.2 (the promise in the text), AMB-40400.3 (the join to events)
- **What it does:** Records that the list of apps and sites a person declares war on is stored and shown but is read by no other code in this pass, and sets which surfaces must read it.
- **Rules and edge cases:**
  - 1. The panel comment says the list is the surface the friction gate and the browser extension read. A search of `apps` and `packages` for the three repo functions found callers only in the two route files.
  - 2. The panel text says these are logged when a session catches the person switching to them. No code found writes a row to the list or compares a foreground app with it.
  - 3. The extension blocks sites from its own rule set (see AMB-40200 and the extension entries) and does not call `/api/distractions`, as far as this pass read.
  - 4. A list that does not change anything must say so on the panel, or the person believes a blocked app is on guard.
  - 5. When a reader is built, the list is one source of truth for the extension, the native guard and the friction gate, not three copies.
  - 6. A name on the list is matched the same way for apps and sites, as AMB-40401 sets.
  - 7. Removing a row takes effect at the next session start, and the text says so.
- **Data:** `distraction_apps(id, name, kind, created_at)` with a unique index on `name`.
- **API and events:** `GET /api/distractions`.
- **UI:** the Distraction apps panel on the focus page; states: loading, empty ("Nothing logged yet."), list.
- **Repo placement:** `apps/web/app/focus/page.tsx`, `packages/db/src/repos/focus-extras.ts`, and the reader chosen by the build.
- **Dependencies:** AMB-900.
- **Acceptance:**
  - [ ] One reader named in the spec per surface.
  - [ ] The panel text matches what the code does.
  - [ ] A listed site is blocked or flagged in a session.
  - [ ] A removed row stops at the next session.
  - [ ] An empty list changes nothing.
- **Test plan:** unit (the reader on a seeded list), manual script (add a site, start a session, open it).
- **Sources:** `apps/web/app/focus/page.tsx`, `apps/web/src/server/handlers/distractions/route.ts`, `packages/db/src/repos/focus-extras.ts`.
- **Baseline:** `[x]` the list is stored, listed, added and removed; `[ ]` any reader, writer on a catch, or link to the extension, as a text search of `apps` found none (not run on generated code, unverified).
- **Arabic and RTL:** The panel follows page direction. A domain or package name stays left to right inside the row.

### AMB-40401 The add form sends a kind the person never chose

- **Parent / sub-features:** child of AMB-40400, children AMB-40401.1 (the kind), AMB-40401.2 (the length), AMB-40401.3 (the match)
- **What it does:** Sets what the add form stores, since it always sends the kind `website` while the panel asks for "a domain or app name".
- **Rules and edge cases:**
  - 1. The mutation posts `{ name, kind: 'website' }` for every entry, so an app name such as a game is stored as a website.
  - 2. The web route allows `app`, `website` and `habit` and defaults to `app` when no kind is sent. The form never uses that default.
  - 3. The list shows the kind beside each name in capitals, so a wrong kind is visible but not editable.
  - 4. The form needs two characters, in the button and in the Enter key. The web route also needs two. The server route in `apps/server` accepts one character, so the two entries differ by surface.
  - 5. The name is trimmed and stored as typed. A pasted URL is stored as the URL, not as a host, unlike `normalizeDomain` in the focus-lock package.
  - 6. The kind is chosen by a control, or guessed from the text (a dot means a site), and the guess can be overridden.
  - 7. The same name can be added in two cases if the unique index is case sensitive (AMB-40402).
- **Data:** `kind` in `app | website | habit`.
- **API and events:** `POST /api/distractions`.
- **UI:** the add field and button; states: empty, two characters or more, pending.
- **Repo placement:** `apps/web/app/focus/page.tsx`.
- **Dependencies:** AMB-40400, LOK-902.
- **Acceptance:**
  - [ ] The kind is chosen or guessed, and shown.
  - [ ] An app is not stored as a website.
  - [ ] One minimum length on both routes.
  - [ ] A pasted URL is reduced to a host for a site.
  - [ ] A habit can be added.
- **Test plan:** component test (add "Steam" and "reddit.com", read the posted kinds), unit (the two schemas).
- **Sources:** `apps/web/app/focus/page.tsx`, `apps/web/src/server/handlers/distractions/route.ts`, `apps/server/src/routes/focus.ts`.
- **Baseline:** `[x]` the form posts the fixed kind `website` and both length checks exist as described; `[ ]` a kind control, a URL reduction and a `habit` entry path.
- **Arabic and RTL:** The kind label is translated and the stored value stays English. The input is `dir="auto"`, which is a spec rule and not seen in the code.

### AMB-40402 A duplicate that the person is never told about

- **Parent / sub-features:** child of AMB-40400, children AMB-40402.1 (the conflict), AMB-40402.2 (the message), AMB-40402.3 (the case)
- **What it does:** Sets what the person sees when a name is already on the list, and what counts as the same name.
- **Rules and edge cases:**
  - 1. The repo uses an insert with a conflict that does nothing and returns null, and both routes turn null into 409 ("Already on the list" on the web route).
  - 2. The panel's error handler only writes a warning to the console. No text appears, and the field keeps what was typed, so the click looks like it did nothing.
  - 3. On success the field is cleared and the list reloaded. On a conflict neither happens.
  - 4. The unique index is on `name` with no case folding that this pass found in the schema, so "Reddit" and "reddit" are two rows (unverified on the SQLite collation).
  - 5. The message appears next to the field and is read by a screen reader (`role="status"`, a spec rule).
  - 6. A conflict clears the field and highlights the existing row, as the calmer outcome.
  - 7. Any other failure shows a general line and keeps the text.
- **Data:** the unique index `distraction_name_idx`.
- **API and events:** `POST /api/distractions` returning 409.
- **UI:** the field and the list; states: success, duplicate, other error.
- **Repo placement:** `apps/web/app/focus/page.tsx`, `packages/db/src/repos/focus-extras.ts`.
- **Dependencies:** AMB-40401.
- **Acceptance:**
  - [ ] A duplicate shows a line of text.
  - [ ] The existing row is highlighted.
  - [ ] Case differences count as the same name.
  - [ ] A server error shows a general line.
  - [ ] The text typed is kept on error.
- **Test plan:** component test (mock a 409 and a 500), unit (the repo with "Reddit" then "reddit").
- **Sources:** `apps/web/app/focus/page.tsx`, `packages/db/src/repos/focus-extras.ts`, `packages/db/src/schema.ts`.
- **Baseline:** `[x]` the conflict returns null and 409, and the handler logs only to the console; `[ ]` any visible text, case folding or highlight.
- **Arabic and RTL:** The message is translated. The highlight uses a logical edge so it works right to left.

### AMB-40403 The Device Owner panel and a command that cannot run from the app

- **Parent / sub-features:** child of AMB-40200, children AMB-40403.1 (the command), AMB-40403.2 (the status), AMB-40403.3 (the clipboard)
- **What it does:** Sets what the Android setup panel shows, states and copies, and why it never provisions by itself.
- **Rules and edge cases:**
  - 1. The panel draws only when `deviceOwnerProvisioningSupported()` is true, which needs the native shell and an Android user agent. On the web and on Windows it returns nothing.
  - 2. The command is one fixed string, `adb shell dpm set-device-owner` with the app id and the admin receiver. The panel says it needs a computer and a device with no Google account yet.
  - 3. The status text has three states: provisioned, not provisioned, and unknown until the native shell reports. A failed or missing plugin gives null, which shows "unknown" and never "provisioned".
  - 4. The copy button writes to the clipboard and shows "Copied" for two seconds. If the clipboard is blocked the failure is silent and the command stays selectable on the page.
  - 5. Turning on device admin alone grants nothing, and the text says so. The panel does not claim that lock task mode is on until the status says the owner is set.
  - 6. The status is read once when the panel mounts. The person reopens the page after running the command, as the text says, and there is no refresh button.
  - 7. The app id in the command is the one in the manifest and is checked by a test, so a rename cannot leave a stale command (spec rule, no such test found).
- **Data:** `DeviceOwnerStatus {packageName, isDeviceOwner, isLockTaskPermitted}`.
- **API and events:** `focus_android_provision_status`.
- **UI:** the panel on the focus page; states: hidden, unknown, not provisioned, provisioned, copied.
- **Repo placement:** `apps/web/app/focus/page.tsx`, `apps/web/src/platform/device-owner.ts`, `apps/native/src-tauri/src/focus.rs`.
- **Dependencies:** AMB-40300.
- **Acceptance:**
  - [ ] Hidden off Android.
  - [ ] Unknown is never shown as provisioned.
  - [ ] The command matches the manifest.
  - [ ] Copy shows a state and survives a blocked clipboard.
  - [ ] A way to read the status again without a reload.
- **Test plan:** component test (Android stub with owner true, false and a failing invoke), unit (the command against the manifest id).
- **Sources:** `apps/web/src/platform/device-owner.ts`, `apps/web/app/focus/page.tsx`, `docs/LIMITATIONS.md`.
- **Baseline:** `[x]` the three states, the hidden state, the two second copied label and the null-on-failure rule; `[ ]` a refresh control and a manifest test; the Kotlin side of the status was not read in this pass.
- **Arabic and RTL:** The command is a left to right code block inside a right to left page. The label is translated.

### AMB-40404 Limits of the distraction list and the owner panel

- **Parent / sub-features:** child of AMB-40403, children AMB-40404.1 (two surfaces), AMB-40404.2 (delete), AMB-40404.3 (scope)
- **What it does:** Holds the limits of both panels, including the second server route and the delete behavior.
- **Rules and edge cases:**
  - 1. Two route sets write the same table: `/api/distractions` in the web app and `/focus/distractions` in the Node server. Their length rules and answer shapes differ (`distractions` against `apps` with `ok`).
  - 2. Delete answers `ok: true` even when the id did not exist, because the route does not read the boolean the repo returns.
  - 3. A bad id gives 400, and the id must be an integer.
  - 4. The list has no owner column. It is one list for the app, as the other single-user tables are.
  - 5. The owner panel never runs a command and never asks for the Google account to be removed.
  - 6. Neither panel is a security control, and neither records a reason for adding an entry.
  - 7. A test posts to both routes and compares the stored rows.
- **Data:** none beyond AMB-40400 and AMB-40403.
- **API and events:** `DELETE /api/distractions?id=`.
- **UI:** the two panels.
- **Repo placement:** `apps/web/src/server/handlers/distractions/route.ts`, `apps/server/src/routes/focus.ts`.
- **Dependencies:** AMB-40403.
- **Acceptance:**
  - [ ] Both routes follow the same length rule.
  - [ ] A missing id on delete is told apart, or the spec says it is not.
  - [ ] A bad id gives 400.
  - [ ] No panel runs a provisioning command.
  - [ ] Rows from both routes are equal.
- **Test plan:** integration (both routes), unit (delete of a missing id).
- **Sources:** `apps/web/src/server/handlers/distractions/route.ts`, `apps/server/src/routes/focus.ts`, `packages/db/src/repos/focus-extras.ts`.
- **Baseline:** `[x]` both route sets exist, the delete route ignores the repo's changed flag and a non-integer id gives 400; `[ ]` which route set the shipped client uses besides the web one (unverified).
- **Arabic and RTL:** No new direction rule. Error strings are translated.

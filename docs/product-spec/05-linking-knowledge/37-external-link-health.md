# 05.37 External link health

**Status:** reachable - `packages/core/src/links/external-check.ts` exists and the import graph reaches it; `packages/core/tests/external-check.test.ts` imports it; not driven in a browser.

Links that leave the workspace go stale. This file defines how the app checks them, shows their state, and keeps a local copy as a safety net, all without sending page text anywhere. It covers web addresses only; internal links are KNW-294 and KNW-420.

Research: `../research/obsidian-inventory-01-links.md` (external link handling), `../research/notion-inventory-02-blocks.md` (bookmark blocks), `../research/capacities-inventory-02-linking-graph-dates.md` (web links as objects). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- External links are plain text with an address. No state is stored for them.

### KNW-510 [ ] Link check job

- **Parent / sub-features:** parent KNW-510. Children .1 schedule, .2 request, .3 result.
- **What it does:** A job checks external addresses and stores a state.
- **Rules and edge cases:**
  1. The job is off by default and turned on in settings.
  2. It checks each unique address at most once per 14 days.
  3. A check is a HEAD request with a 5 second timeout, then GET with a 1 MB cap if HEAD is refused.
  4. Only http and https are checked; private and loopback addresses are refused as in KNW-393.
  5. States are ok, redirect, not found, error, timeout and blocked.
  6. A request rate of at most 5 per second per workspace applies, and at most 1 per second per host.
  7. Robots exclusions are respected for GET.
  8. A check sends no cookies and no identifying headers beyond a fixed product name.
- **Data:** `external_links(url_hash, url, state, checked_at, status, final_url)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/external-links/check`; emits `external.checked`.
- **UI:** a settings toggle.
- **Repo placement:** `packages/core/src/links/external-check.ts` (new).
- **Dependencies:** KNW-393.
- **Acceptance:**
  - [ ] Off by default.
  - [ ] Private addresses refused.
  - [ ] Per host rate 1 per second.
- **Test plan:** rate test; SSRF test.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our health rules.
- **Baseline:** [x] rules 3, 4, 5, 6 and 8 in `packages/core/src/links/external-check.ts`: `decideUrl` allows only http and https and refuses malformed, loopback and private addresses (rule 4), `nextRequest` asks for a HEAD with a 5 second timeout and then a GET capped at 1 MB (rule 3), `LINK_STATES` is the closed list (rule 5), `mayStartCheck` holds the workspace and per host rate (rule 6), and `checkHeaders` sends a fixed product name with no cookies (rule 8). `dueForCheck` holds the 14 day window of rule 2. Labels are in the lane A4 catalog in EN and AR. [ ] rule 1 (the settings toggle, off by default) and rule 7 (robots exclusions for GET) are not built. [ ] the `external_links` table and its migration are not added, and no request is made by this module.
- **Arabic and RTL:** Addresses keep punycode and are shown decoded for readability.

### KNW-511 [ ] State display

- **Parent / sub-features:** parent KNW-510. Children .1 badge, .2 list, .3 filter.
- **What it does:** A link shows its last known state.
- **Rules and edge cases:**
  1. A state badge appears only for not found, error and redirect states.
  2. The badge has a word and an icon, and the tooltip shows the check date.
  3. A page panel lists its external links with state.
  4. A workspace list filters by state and sorts by oldest check.
  5. Ok states show nothing in the text.
  6. A redirect to a different host is flagged.
  7. Badge text is translated.
  8. The list shows 50 per page.
- **Data:** none new.
- **API and events:** `GET /api/external-links?state=`.
- **UI:** a link list.
- **Repo placement:** `apps/web/src/components/links/ExternalLinks.tsx` (new).
- **Dependencies:** KNW-510.
- **Acceptance:**
  - [ ] Ok shows nothing.
  - [ ] Cross host redirects flagged.
  - [ ] Badge has a word.
- **Test plan:** badge tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our health rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Badge sits at the inline end.

### KNW-512 [ ] Fix and replace

- **Parent / sub-features:** parent KNW-510. Children .1 update, .2 remove, .3 bulk.
- **What it does:** A person fixes a stale link from the list.
- **Rules and edge cases:**
  1. Update address replaces the address in the text, keeping the link text.
  2. Use redirect target offers the final address from a redirect check.
  3. Remove link keeps the text.
  4. Bulk replace changes one address in all pages the person can edit, with a count preview.
  5. Pages without edit rights are skipped and listed.
  6. The job is undoable for 10 minutes.
  7. Replacing never touches text outside the link.
  8. Each change is logged with counts.
- **Data:** none new.
- **API and events:** `POST /api/external-links/replace`.
- **UI:** a replace dialog.
- **Repo placement:** `packages/core/src/links/external-replace.ts` (new).
- **Dependencies:** KNW-510.
- **Acceptance:**
  - [ ] Preview before apply.
  - [ ] Text outside links untouched.
  - [ ] Undo 10 minutes.
- **Test plan:** replace tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our health rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Dialog is translated.

### KNW-513 [ ] Local snapshots of linked pages

- **Parent / sub-features:** parent KNW-510. Children .1 save, .2 view, .3 limits.
- **What it does:** A person can keep a text snapshot of a linked page.
- **Rules and edge cases:**
  1. Save snapshot fetches the page text on request only, with the caps of KNW-393.
  2. The snapshot stores extracted text, the title, the address and the time.
  3. Images are not stored unless the person chooses to.
  4. A snapshot is private to the person unless shared.
  5. A page can hold 50 snapshots and each is limited to 1 MB.
  6. Snapshots appear as a Saved copy action on the link.
  7. Snapshots are excluded from search unless the option is on.
  8. Deleting the link does not delete the snapshot, which is listed in a library.
- **Data:** `link_snapshots(id, url, title, text, fetched_at, owner_id)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/external-links/snapshot`; emits `snapshot.saved`.
- **UI:** a saved copy action.
- **Repo placement:** `apps/web/src/components/links/Snapshot.tsx` (new).
- **Dependencies:** KNW-510, KNW-393.
- **Acceptance:**
  - [ ] On request only.
  - [ ] 1 MB cap.
  - [ ] Snapshots survive link deletion.
- **Test plan:** snapshot tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our health rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Text keeps direction.

### KNW-514 [ ] Archive address field

- **Parent / sub-features:** parent KNW-510. Children .1 field, .2 import, .3 display.
- **What it does:** A link can hold an alternate archive address.
- **Rules and edge cases:**
  1. A link has an optional archive address typed or pasted by the person.
  2. The app never contacts an archive service on its own.
  3. The archive address shows as a small action next to a failing link.
  4. The address is validated as https.
  5. An import keeps archive addresses.
  6. The field is shown in the link edit popup.
  7. Bulk add is not offered.
  8. Archive addresses appear in exports as a second link.
- **Data:** `external_links.archive_url`.
- **API and events:** link patch.
- **UI:** a field in the popup.
- **Repo placement:** `apps/web/src/components/links/ArchiveField.tsx` (new).
- **Dependencies:** KNW-510.
- **Acceptance:**
  - [ ] No automatic contact.
  - [ ] https only.
  - [ ] Exports include it.
- **Test plan:** validation test.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our health rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Addresses stay left to right.

### KNW-515 [ ] Privacy and limits of link checking

- **Parent / sub-features:** parent KNW-510. Children .1 data, .2 off, .3 logs.
- **What it does:** Checking leaks nothing and can be switched off.
- **Rules and edge cases:**
  1. Only addresses leave the server, never page text or titles.
  2. A workspace admin can turn checking off, and the setting hides all state badges.
  3. A person can exclude hosts from checking by a list of up to 100.
  4. Addresses with credentials or tokens in the query are not checked and are flagged as sensitive.
  5. Logs store counts and states, not addresses.
  6. The first run shows a notice that addresses will be requested.
  7. Turning checking off deletes stored states.
  8. A kill switch stops the job within 1 minute.
- **Data:** `workspaces.link_check_enabled`, `link_check_excluded_hosts`. New migration, number assigned at implementation.
- **API and events:** settings patch.
- **UI:** settings.
- **Repo placement:** `apps/web/src/components/settings/LinkCheckSettings.tsx` (new).
- **Dependencies:** KNW-510.
- **Acceptance:**
  - [ ] Only addresses leave.
  - [ ] Sensitive addresses skipped.
  - [ ] Kill switch in 1 minute.
- **Test plan:** privacy tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our health rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Notice is translated.

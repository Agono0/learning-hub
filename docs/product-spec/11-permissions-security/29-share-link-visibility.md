# 11.29 What a link owner learns about visitors

**Status:** reachable - `packages/core/src/crypto-sync.ts` exists and the import graph reaches it; `packages/core/tests/crypto-sync.test.ts` imports it; not driven in a browser.

A share link lets strangers in, so the person who made it wants to know whether anyone came. These entries set what a link owner may learn, what the visitor is told, and what the numbers cannot mean.

### PRM-330 Counts, not identities

- **Parent / sub-features:** children PRM-331 (email gates), PRM-332 (uniqueness), PRM-339 (limits)
- **What it does:** A link owner sees how many visits happened and how many distinct visitors, and never sees who a visitor was unless that visitor identified themselves.
- **Rules and edge cases:**
  - 1. The default report has visit count, distinct visitor count, first and last visit time, and nothing else.
  - 2. A visitor who signed in or matched an email gate is identified by their account, because they chose to identify; an anonymous visitor is never identified, even when a device fact is known.
  - 3. The report never shows an address, a device id, a user agent string or a location for an anonymous visitor.
  - 4. An owner who is also an admin does not get more from this report; the audit log is the separate surface for investigation (PRM-150).
  - 5. A link created by a guest shows the same report to the guest, limited to their own link.
  - 6. A test asserts that an anonymous visit produces a count with no identifying field in the response.
- **Data:** `link_visits` (new): `id`, `link_id`, `occurred_at`, `visitor_kind`, `principal_id` (null for anonymous), `visitor_bucket` (see PRM-332).
- **API and events:** `GET /api/links/:id/visits/summary`.
- **UI:** The link row with two numbers and a time range.
- **Repo placement:** `packages/core/src/share/visits.ts` (new), `apps/web/src/server/handlers/links/visits/route.ts` (new).
- **Dependencies:** PRM-030, PRM-104, PRM-150.
- **Acceptance:**
  - [ ] Four default fields exist.
  - [ ] Identified visitors are named by account only.
  - [ ] No address, device id, user agent or location for anonymous visits.
  - [ ] Admins get nothing extra here.
  - [ ] Guests see their own link only.
  - [ ] The anonymous-count test exists.
- **Test plan:** handler test for the response shape, unit test for the anonymous case.
- **Sources:** our design.
- **Baseline:** `[ ]` no visit record exists; `packages/core/src/share/index.ts` defines `lh-share/v1` and `lh-stats/v1` but no visitor data (verified).
- **Arabic and RTL:** The two numbers are labelled in Arabic and read right to left with Western digits.

### PRM-331 When the link asks for an email

- **Parent / sub-features:** parent PRM-330; children PRM-332 (uniqueness)
- **What it does:** A link with an email gate records the address that was verified, and that address is the identity the owner sees, because the visitor gave it to get in.
- **Rules and edge cases:**
  - 1. The gate verifies the address by a code sent to it, and the visit is recorded only after the code is accepted.
  - 2. The report shows the address as typed at the gate, plus whether it matched the allowed list.
  - 3. An address that fails the allowed list is recorded as a refused attempt with the address masked to its domain, so an owner can see that someone tried without learning who.
  - 4. The visitor is told, at the gate, that the owner will see their address; the sentence is on the gate screen, not in a policy page.
  - 5. An address is kept with the visit for 90 days and then replaced by a domain-only record, stated as a proposal.
  - 6. A test asserts that a refused attempt stores the domain and not the local part.
- **Data:** `link_visits.verified_address`, `link_visits.refused_domain`.
- **API and events:** the gate route emits the visit; audit `link.gate_refused`.
- **UI:** The gate screen with the sentence, and the report with the address column.
- **Repo placement:** `packages/core/src/share/gate.ts` (new), `apps/web/src/app/(public)/s/[token]/gate/page.tsx` (verified area).
- **Dependencies:** PRM-330, PRM-031, PRM-032.
- **Acceptance:**
  - [ ] Visits record only after code acceptance.
  - [ ] The address and the match result are shown.
  - [ ] Refusals store the domain only.
  - [ ] The gate screen states the disclosure.
  - [ ] The 90 day rule is a proposal.
  - [ ] The refusal masking test exists.
- **Test plan:** unit tests for masking, handler test for the gate flow, UI test for the sentence.
- **Sources:** our design.
- **Baseline:** `[ ]` no gate exists.
- **Arabic and RTL:** The gate sentence is Arabic, and an address is shown left to right inside the right-to-left layout.

### PRM-332 Counting distinct visitors without fingerprinting

- **Parent / sub-features:** parent PRM-330; children PRM-333 (retention)
- **What it does:** Distinct visitors are counted with a rotating bucket that cannot be traced back to a person, and the method is stated so the number is not read as a person count.
- **Rules and edge cases:**
  - 1. The bucket is an HMAC of the link id, the day and a per-link salt, truncated to 8 bytes, computed at the edge and stored instead of any device fact.
  - 2. The salt rotates daily, so the same visitor on two days counts twice and the bucket cannot be joined across days.
  - 3. Distinct count is the number of distinct buckets within the reporting window, and the report says the window.
  - 4. The bucket is never returned by any API, only the count.
  - 5. Two different links never share a salt, so buckets cannot be joined across links.
  - 6. A test asserts that the same visitor on two days yields two buckets and one distinct count per day.
- **Data:** `link_visits.visitor_bucket`; `link_salts` (new): `link_id`, `day`, `salt`.
- **API and events:** none.
- **UI:** The distinct number with the window beside it.
- **Repo placement:** `packages/core/src/share/visits.ts` (new).
- **Dependencies:** PRM-330, PRM-331.
- **Acceptance:**
  - [ ] The bucket is an HMAC of link, day and salt.
  - [ ] Truncation is 8 bytes.
  - [ ] The salt rotates daily.
  - [ ] The bucket is never returned.
  - [ ] Salts are per link.
  - [ ] The two-day test exists.
- **Test plan:** unit test with a fake clock, handler test that the bucket is absent from responses.
- **Sources:** our design; `packages/core/src/crypto-sync.ts` provides hmacSha256 (verified).
- **Baseline:** `[~]` the HMAC helper exists; no visit bucketing exists (verified).
- **Arabic and RTL:** The window wording is Arabic and names the two dates in the interface calendar.

### PRM-333 How long visit data lives

- **Parent / sub-features:** parent PRM-332; children PRM-339 (limits)
- **What it does:** Visit records are kept for a fixed window and then reduced to daily totals, so the report stays useful after the detail is gone.
- **Rules and edge cases:**
  - 1. Raw visit rows are kept for 90 days, stated as a proposal, and then deleted.
  - 2. Daily totals (visits and distinct buckets per day) are kept for 24 months and carry no bucket, only the count.
  - 3. Deleting the link deletes its raw rows immediately and keeps the totals until the retention window ends, because the totals no longer point at anything.
  - 4. Turning analytics off stops new rows and leaves existing rows to age out on the same schedule.
  - 5. A person who deletes their account removes their identified visits and leaves anonymous counts intact, since nothing ties those to them.
  - 6. A test asserts that a 91 day old row is gone and that the daily total still counts it.
- **Data:** `link_visit_daily` (new): `link_id`, `day`, `visits`, `distinct_visitors`.
- **API and events:** audit `link.visits_pruned` with a count.
- **UI:** The report states the retention window under the numbers.
- **Repo placement:** `packages/core/src/share/visits.ts` (new), `apps/worker/src/` (verified area) for pruning.
- **Dependencies:** PRM-332, PRM-330.
- **Acceptance:**
  - [ ] Raw rows last 90 days by proposal.
  - [ ] Totals last 24 months.
  - [ ] Link deletion clears raw rows at once.
  - [ ] Analytics off stops new rows.
  - [ ] Account deletion clears identified visits only.
  - [ ] The 91 day test exists.
- **Test plan:** unit test with a fake clock, worker test for the prune job.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The retention sentence is Arabic and states the window in days and months as words.

### PRM-334 Referrer and device facts

- **Parent / sub-features:** parent PRM-330; children PRM-339 (limits)
- **What it does:** The report may show what kind of browser and what kind of referring site a visit came from, at a coarse level, and only when the visitor has not opted out.
- **Rules and edge cases:**
  - 1. Browser is reduced to a family (a short fixed list) and never to a version string.
  - 2. Referrer is reduced to a domain when the visitor arrived from another site, and to "direct" otherwise; the full URL is never stored.
  - 3. Both facts are optional fields that can be absent, and the report shows an absent value as unknown rather than guessing.
  - 4. A visitor who opted out (PRM-335) produces a row with both fields empty.
  - 5. The reduction happens before storage, so the raw header is not written anywhere, including logs.
  - 6. A test asserts that a full referrer URL is stored as its domain only.
- **Data:** `link_visits.browser_family`, `link_visits.referrer_domain`.
- **API and events:** none.
- **UI:** Two columns in the expanded report.
- **Repo placement:** `packages/core/src/share/visits.ts` (new).
- **Dependencies:** PRM-330, PRM-335.
- **Acceptance:**
  - [ ] Browser is a family only.
  - [ ] Referrer is a domain or "direct".
  - [ ] Absent values are shown as unknown.
  - [ ] Opted-out rows are empty.
  - [ ] Reduction happens before storage.
  - [ ] The referrer test exists.
- **Test plan:** unit tests for both reductions, a log check that no raw header appears.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Family names are a fixed Arabic list; domains stay Latin.

### PRM-335 A visitor who does not want to be counted

- **Parent / sub-features:** parent PRM-334; children PRM-333 (retention)
- **What it does:** A visitor can ask not to be counted, and the page honours the browser's do-not-track signal as well, with the effect stated plainly.
- **Rules and edge cases:**
  - 1. The public page has a small control that sets a cookie-free preference in the page session, and from then on the visitor's views are not recorded.
  - 2. When the browser sends a do-not-track or global privacy control signal, the page records nothing by default.
  - 3. The preference is per browser session, not a persistent identifier, because a persistent identifier would defeat the purpose.
  - 4. The page states that opting out changes only counting, not access, and that the owner still sees the total of other visitors.
  - 5. A visit made while opted out is not counted at all, rather than counted as anonymous, so the total matches the promise.
  - 6. A test asserts that a do-not-track request writes no visit row.
- **Data:** no new storage; a session flag.
- **API and events:** none.
- **UI:** The control and its one-line explanation.
- **Repo placement:** `apps/web/src/app/(public)/s/[token]/page.tsx` (verified area), `packages/core/src/share/visits.ts` (new).
- **Dependencies:** PRM-334, PRM-030.
- **Acceptance:**
  - [ ] A control exists on the public page.
  - [ ] Do-not-track and global privacy control are honoured.
  - [ ] The preference is session scoped.
  - [ ] The explanation covers access staying the same.
  - [ ] Opted-out visits are not counted.
  - [ ] The do-not-track test exists.
- **Test plan:** handler test with the header set, UI test for the control.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The control label and the explanation are Arabic and sit at the end of the page in the reading direction.

### PRM-336 Taking the numbers out

- **Parent / sub-features:** parent PRM-330; children PRM-333 (retention)
- **What it does:** A link owner can export the summary as a file, and the file carries the same fields the screen shows and nothing more.
- **Rules and edge cases:**
  - 1. The export is CSV with one row per day: date, visits, distinct visitors.
  - 2. The export never includes a visit-level row, because that would turn a summary into a trail.
  - 3. The file name carries the link label and the date range, and no token or id.
  - 4. The export is available to the link creator and to owners and admins of the workspace.
  - 5. A link whose analytics are off exports a file with the days and zeros, so the shape is the same.
  - 6. A test asserts the column set and that no visit-level row appears.
- **Data:** none new.
- **API and events:** `GET /api/links/:id/visits/export.csv`; audit `link.visits_exported`.
- **UI:** The export button beside the numbers.
- **Repo placement:** `apps/web/src/server/handlers/links/visits/export/route.ts` (new).
- **Dependencies:** PRM-333, PRM-330.
- **Acceptance:**
  - [ ] Three columns only.
  - [ ] No visit-level rows.
  - [ ] The file name carries no id.
  - [ ] Access is creator, owner, admin.
  - [ ] Analytics off still exports the shape.
  - [ ] The column test exists.
- **Test plan:** handler test on the CSV body, manual open in a spreadsheet.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Column headers are English in the file, because the file is data; dates use ISO order.

### PRM-337 Analytics are off until turned on

- **Parent / sub-features:** parent PRM-330; children PRM-335 (opt-out)
- **What it does:** A new link records nothing until its creator turns analytics on, and the toggle states what will be recorded.
- **Rules and edge cases:**
  - 1. The default is off, and an off link writes no visit row at all, not even a count.
  - 2. Turning it on applies to visits after the change, never retroactively, because there is nothing recorded to apply it to.
  - 3. The toggle lists the four default fields and the two optional facts before it is switched.
  - 4. Turning it off stops new rows and keeps the existing report readable until the retention window ends.
  - 5. A workspace setting can forbid analytics for all its links, and then the toggle is disabled with a reason.
  - 6. A test asserts that an off link produces no row and that the toggle text lists six items.
- **Data:** `links.analytics_enabled`, `settings.link_analytics_allowed`.
- **API and events:** audit `link.analytics_toggled` with the new state.
- **UI:** The toggle in the link settings with the item list.
- **Repo placement:** `packages/core/src/share/visits.ts` (new), `apps/web/src/components/link-settings.tsx` (verified area).
- **Dependencies:** PRM-330, PRM-280.
- **Acceptance:**
  - [ ] Off is the default.
  - [ ] Off writes nothing.
  - [ ] Turning on is not retroactive.
  - [ ] Six items are listed before switching.
  - [ ] A workspace can forbid it.
  - [ ] The off-link test exists.
- **Test plan:** unit test for the off path, UI test for the item list.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The six items are Arabic phrases in one list, read in the interface direction.

### PRM-338 Bots, previews and crawlers

- **Parent / sub-features:** parent PRM-330; children PRM-334 (facts)
- **What it does:** Requests from link preview bots and crawlers are counted separately from people, so an owner does not read a chat app's preview as a reader.
- **Rules and edge cases:**
  - 1. A request whose user agent matches a maintained list of preview bots is recorded as `bot`, and the report shows bots on their own line.
  - 2. A bot visit never counts toward distinct visitors.
  - 3. A request with no user agent is recorded as `unknown` and counted separately, not as a person.
  - 4. The bot list is versioned in code and its changes are noted in the report's method note.
  - 5. A link that blocks bots entirely (PRM-210) records no bot rows, and the report says bots are blocked rather than showing zero.
  - 6. A test asserts that a known preview bot produces a bot row and no distinct visitor.
- **Data:** `link_visits.visitor_kind` values `person`, `identified`, `bot`, `unknown`.
- **API and events:** none.
- **UI:** The report lines per kind.
- **Repo placement:** `packages/core/src/share/visits.ts` (new).
- **Dependencies:** PRM-330, PRM-210, PRM-334.
- **Acceptance:**
  - [ ] Bots are recorded separately.
  - [ ] Bots never count as distinct.
  - [ ] No user agent means unknown.
  - [ ] The bot list is versioned.
  - [ ] Blocked bots are stated, not zeroed.
  - [ ] The preview bot test exists.
- **Test plan:** unit test with fixture user agents, handler test for the blocked case.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The kind labels are Arabic words, and the bot list itself stays in code.

### PRM-339 What these numbers cannot tell you

- **Parent / sub-features:** parent PRM-330
- **What it does:** The report states its own limits, so a number is not read as a reader.
- **Rules and edge cases:**
  - 1. Distinct visitors is a lower bound: one person on two days counts twice, and one person in two browsers counts twice.
  - 2. A visit is a page load, so a reload counts again, and the report says so.
  - 3. A preview bot that the list does not know is counted as a person, and the method note says the list can lag.
  - 4. Visits do not show reading time, scroll depth or which part was read, and none of those are collected.
  - 5. An anonymous visit cannot be tied to a later sign-in, because nothing joins them.
  - 6. A test asserts that the report response carries the method note text with these five statements.
- **Data:** none.
- **API and events:** the summary response carries `method_note` as a code list.
- **UI:** The method note under the numbers, collapsed by default.
- **Repo placement:** `packages/core/src/share/visits.ts` (new).
- **Dependencies:** PRM-330, PRM-332, PRM-338.
- **Acceptance:**
  - [ ] Distinct is described as a lower bound.
  - [ ] A visit is a page load.
  - [ ] The bot list can lag.
  - [ ] No reading time or depth is collected.
  - [ ] Anonymous visits are not joined later.
  - [ ] The method note test exists.
- **Test plan:** unit test for the note codes, UI test for the collapsed panel.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The note is five short Arabic sentences, each a separate line.

# 04.109 State and error detail for per page sync detail, storage pressure, the tag list and tag name rules

Per state and per error detail that deepens PGS-354, PGS-355, PGS-360 and PGS-361. Where this file and a parent differ, this file governs and the parent is the summary.

Research: ../research/obsidian-inventory-12-tags-navigation.md. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-354, 355, 360 and 361 give the main rules; device lists, storage thresholds, tag counts and normalization are not written out.

### PGS-1230 [ ] Last synced and devices

- **Parent / sub-features:** deepens PGS-354. Children .1 rules, .2 states, .3 errors.
- **What it does:** The page menu shows Last synced with the time and the exact time in a tooltip, per PGS-354 rule 1.
- **Rules and edge cases:**
  1. The page menu shows Last synced with the time and the exact time in a tooltip, per PGS-354 rule 1.
  2. A page never synced shows not synced yet.
  3. A device list shows device names and versions, up to 10 devices, per rule 2.
  4. An eleventh device is listed by a count line.
  5. A device behind by more than 7 days is marked stale, per rule 3.
  6. Device names are set by the person with a default of platform and a number, per rule 7.
  7. A device name is up to 40 characters and plain text.
  8. The detail is hidden from guests, per rule 8.
- **Data:** none new.
- **API and events:** GET page sync detail.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-354
- **Acceptance:**
  - [ ] Tooltip exact time.
  - [ ] Stale after 7 days.
  - [ ] Hidden from guests.
- **Test plan:** sync detail tests.
- **Sources:** `../research/obsidian-inventory-12-tags-navigation.md` and `../research/gap7-pkm-accessibility-offline-performance.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1231 [ ] Event log and forced resync

- **Parent / sub-features:** deepens PGS-354. Children .1 rules, .2 states, .3 errors.
- **What it does:** The sync log shows the last 50 events in a table, per PGS-354 rule 4.
- **Rules and edge cases:**
  1. The sync log shows the last 50 events in a table, per PGS-354 rule 4.
  2. Each event row has time, kind and result.
  3. A forced resync of one page re-pulls it and replaces local state after a confirm, per rule 5.
  4. A forced resync keeps unsent edits in a draft before replacing, per rule 6.
  5. The confirm names the count of unsent edits kept.
  6. A resync that fails keeps the local state unchanged.
  7. A resync while offline is refused with the reason.
  8. The draft is offered as a compare after the resync.
- **Data:** none new.
- **API and events:** POST force resync.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/` sync client (new).
- **Dependencies:** PGS-354
- **Acceptance:**
  - [ ] Log of 50.
  - [ ] Draft kept.
  - [ ] Offline refused.
- **Test plan:** resync tests.
- **Sources:** `../research/obsidian-inventory-12-tags-navigation.md` and `../research/gap7-pkm-accessibility-offline-performance.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1232 [ ] Storage reading and warnings

- **Parent / sub-features:** deepens PGS-355. Children .1 rules, .2 states, .3 errors.
- **What it does:** The app reads the storage estimate at start and every 10 minutes while open, per PGS-355 rule 1.
- **Rules and edge cases:**
  1. The app reads the storage estimate at start and every 10 minutes while open, per PGS-355 rule 1.
  2. A warning shows at 80 percent of quota and an error at 95 percent, per rule 2.
  3. The thresholds are labeled proposals.
  4. A browser that gives no estimate shows storage unknown and no warnings.
  5. If persistent storage is not granted the app asks once and explains why, per rule 7.
  6. A refusal is remembered and not asked again.
  7. The setting panel lists storage by pages, attachments, previews and queue, per rule 6.
  8. The listed sizes use the user locale numerals.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/` sync client (new).
- **Dependencies:** PGS-355
- **Acceptance:**
  - [ ] 80 and 95 percent.
  - [ ] Ask once.
  - [ ] Category list.
- **Test plan:** storage reading tests.
- **Sources:** `../research/obsidian-inventory-12-tags-navigation.md` and `../research/gap7-pkm-accessibility-offline-performance.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1233 [ ] Cleanup and offline marking

- **Parent / sub-features:** deepens PGS-355. Children .1 rules, .2 states, .3 errors.
- **What it does:** Cleanup clears cached attachments and previews and never the pending queue, per PGS-355 rule 3.
- **Rules and edge cases:**
  1. Cleanup clears cached attachments and previews and never the pending queue, per PGS-355 rule 3.
  2. Pages marked available offline are never cleared, per rule 4.
  3. Marking a page or space offline stores blocks and attachments up to 200 MB per space, per rule 5.
  4. A space over 200 MB asks which part to keep and stores nothing until chosen.
  5. Unmarking offline lets the next cleanup clear it.
  6. A full store keeps the queue in memory and warns that closing the tab loses it, per rule 8.
  7. The warning offers export of the queue as a file.
  8. A cleanup that frees nothing says so.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/` sync client (new).
- **Dependencies:** PGS-355
- **Acceptance:**
  - [ ] Queue never cleared.
  - [ ] 200 MB cap.
  - [ ] Full store warns.
- **Test plan:** cleanup tests.
- **Sources:** `../research/obsidian-inventory-12-tags-navigation.md` and `../research/gap7-pkm-accessibility-offline-performance.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1234 [ ] Tag list display

- **Parent / sub-features:** deepens PGS-360. Children .1 rules, .2 states, .3 errors.
- **What it does:** The list shows tag name, page count and count of other items, per PGS-360 rule 1.
- **Rules and edge cases:**
  1. The list shows tag name, page count and count of other items, per PGS-360 rule 1.
  2. Sort options are name, count and last used with name as default, per rule 2.
  3. Name sort uses code point order after case folding.
  4. A filter box matches by prefix then substring, per rule 3.
  5. A zero count tag is dimmed and offered for cleanup, per rule 5.
  6. The list is virtualized above 200 rows, per rule 7.
  7. A list with no tags shows an empty state with how to add one.
  8. Arabic tags sort by code point after normalization.
- **Data:** none new.
- **API and events:** GET tags.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-360
- **Acceptance:**
  - [ ] Default name sort.
  - [ ] Prefix first.
  - [ ] Zero dimmed.
- **Test plan:** tag list tests.
- **Sources:** `../research/obsidian-inventory-12-tags-navigation.md` and `../research/gap7-pkm-accessibility-offline-performance.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1235 [ ] Counts, selection and rights

- **Parent / sub-features:** deepens PGS-360. Children .1 rules, .2 states, .3 errors.
- **What it does:** Counts update within 5 seconds of a change and are exact, per PGS-360 rule 4.
- **Rules and edge cases:**
  1. Counts update within 5 seconds of a change and are exact, per PGS-360 rule 4.
  2. Selecting a tag opens search for that tag per PGS-021, per rule 6.
  3. The list is available to anyone with edit rights and read only for others, per rule 8.
  4. A read only person sees no cleanup action.
  5. A count never includes pages the viewer cannot read.
  6. A tag used only in unreadable pages shows count zero for that viewer.
  7. A count update that fails keeps the old number with a stale mark.
  8. The count is shown with locale numerals.
- **Data:** none new.
- **API and events:** GET tags.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-360
- **Acceptance:**
  - [ ] Exact counts.
  - [ ] Opens search.
  - [ ] Read only for others.
- **Test plan:** tag count tests.
- **Sources:** `../research/obsidian-inventory-12-tags-navigation.md` and `../research/gap7-pkm-accessibility-offline-performance.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1236 [ ] Name characters and length

- **Parent / sub-features:** deepens PGS-361. Children .1 rules, .2 states, .3 errors.
- **What it does:** A name is 1 to 60 characters of any script letters, digits, hyphen, underscore and the nesting slash, per PGS-361 rule 1.
- **Rules and edge cases:**
  1. A name is 1 to 60 characters of any script letters, digits, hyphen, underscore and the nesting slash, per PGS-361 rule 1.
  2. Emoji are allowed and count as one character each, per rule 7.
  3. A name over 60 characters is refused with the count.
  4. A typed space ends the tag in the editor and becomes a hyphen in the manager, per rule 2.
  5. A name of only digits is refused, per rule 6.
  6. Other punctuation is refused with the character named.
  7. A name with control characters is refused.
  8. The refusal message names the rule that failed, per rule 8.
- **Data:** none new.
- **API and events:** POST tag.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-361
- **Acceptance:**
  - [ ] 60 limit.
  - [ ] Digits only refused.
  - [ ] Rule named.
- **Test plan:** tag name tests.
- **Sources:** `../research/obsidian-inventory-12-tags-navigation.md` and `../research/gap7-pkm-accessibility-offline-performance.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1237 [ ] Normalization and slashes

- **Parent / sub-features:** deepens PGS-361. Children .1 rules, .2 states, .3 errors.
- **What it does:** Names are stored as typed and compared by normalized form, per PGS-361 rule 3.
- **Rules and edge cases:**
  1. Names are stored as typed and compared by normalized form, per PGS-361 rule 3.
  2. Normalization is NFKC, case folded, Arabic diacritics removed and tatweel removed.
  3. Two tags with one normalized form cannot exist and the second add reuses the first, per rule 4.
  4. The reuse shows which stored spelling was kept.
  5. A name cannot start or end with a slash, per rule 5.
  6. A name cannot hold two slashes in a row.
  7. Renaming a tag to a form that matches another tag offers a merge.
  8. A merge needs edit rights on every affected page.
- **Data:** none new.
- **API and events:** PATCH tag name.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-361
- **Acceptance:**
  - [ ] Normalized equal reuses.
  - [ ] Edge slashes refused.
  - [ ] Merge offered.
- **Test plan:** normalization tests.
- **Sources:** `../research/obsidian-inventory-12-tags-navigation.md` and `../research/gap7-pkm-accessibility-offline-performance.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

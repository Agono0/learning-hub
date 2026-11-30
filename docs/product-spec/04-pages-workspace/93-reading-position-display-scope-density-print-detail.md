# 04.93 State and error detail for reading position, display scope, density and print parity

Per state and per error detail that deepens PGS-245, PGS-246, PGS-247 and PGS-248. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/obsidian-inventory-10-publish.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-245 to 248 give the main rules; restore offer, reset confirmation, compact exceptions and print difference states are not written out.

### PGS-1070 [ ] Position storage and restore

- **Parent / sub-features:** deepens PGS-245. Children .1 rules, .2 states, .3 errors.
- **What it does:** The position is stored per page per device as a block id and offset and not pixels, per PGS-245 rule 1.
- **Rules and edge cases:**
  1. The position is stored per page per device as a block id and offset and not pixels, per PGS-245 rule 1.
  2. Browser back restores silently and a link or search result opens at top or the matched block, per rule 2.
  3. The restore is offered as a small continue action naming the block's heading and never forced, per rule 3.
  4. A deleted block falls back to the nearest following block and a position older than 90 days is discarded, per rule 4.
  5. A page with no following block restores to the end.
  6. The offer disappears after 10 seconds or on scroll as a proposal.
  7. A page changed heavily since still restores by block id.
  8. The offer is announced once.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/reading-position.ts` (new).
- **Dependencies:** PGS-245
- **Acceptance:**
  - [ ] Block id not pixels.
  - [ ] Offer not forced.
  - [ ] 90 day discard.
- **Test plan:** position tests.
- **Sources:** `../research/obsidian-inventory-10-publish.md` (print surfaces only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1071 [ ] Scope, clear and mode sharing

- **Parent / sub-features:** deepens PGS-245. Children .1 rules, .2 states, .3 errors.
- **What it does:** The stored position never syncs and the settings row says it is per device, per PGS-245 rule 5.
- **Rules and edge cases:**
  1. The stored position never syncs and the settings row says it is per device, per PGS-245 rule 5.
  2. Clearing positions is one action per device with the count of pages, per rule 6.
  3. Reading mode and editing mode share one position, per rule 7.
  4. A clear while a page is open keeps that page's current position.
  5. A clear is announced with the count.
  6. A shared device shows no position of another person after sign out.
  7. Storage failure gives no restore and no error.
  8. The count is exact.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/reading-position-clear.ts` (new).
- **Dependencies:** PGS-245
- **Acceptance:**
  - [ ] Per device only.
  - [ ] Clear with count.
  - [ ] Mode share one position.
- **Test plan:** clear tests.
- **Sources:** `../research/obsidian-inventory-10-publish.md` (print surfaces only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1072 [ ] Resolution and override

- **Parent / sub-features:** deepens PGS-246. Children .1 rules, .2 states, .3 errors.
- **What it does:** Resolution is page override, workspace default then personal default and the panel shows value and source per row, per PGS-246 rule 1.
- **Rules and edge cases:**
  1. Resolution is page override, workspace default then personal default and the panel shows value and source per row, per PGS-246 rule 1.
  2. An override is created only by an explicit set for this page action, per rule 2.
  3. A workspace default is set by an owner or admin and the row states which wins, per rule 3.
  4. A personal default applies to pages with no override in any workspace as one row per setting, per rule 6.
  5. A change made while a page is open never silently becomes an override.
  6. The source label is text.
  7. A removed workspace default falls to the personal one on next read.
  8. An override on a deleted page is removed with it.
- **Data:** none new.
- **API and events:** display settings endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/display-scope.ts` (new).
- **Dependencies:** PGS-246
- **Acceptance:**
  - [ ] Source shown per row.
  - [ ] Override only by action.
  - [ ] Winner stated.
- **Test plan:** scope tests.
- **Sources:** `../research/obsidian-inventory-10-publish.md` (print surfaces only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1073 [ ] Reset and print rule

- **Parent / sub-features:** deepens PGS-246. Children .1 rules, .2 states, .3 errors.
- **What it does:** Reset on a page removes the override and shows the resulting value before confirming, per PGS-246 rule 4.
- **Rules and edge cases:**
  1. Reset on a page removes the override and shows the resulting value before confirming, per PGS-246 rule 4.
  2. Reset at the workspace level is one action with the count of members' rows that will change, per rule 5.
  3. A page override never changes print unless the print setting says so and the dialog states it, per rule 7.
  4. A reset is one undo step.
  5. A workspace reset by a non admin is refused with the reason.
  6. The count excludes members with their own value.
  7. A reset failing midway changes nothing.
  8. The reset result is announced.
- **Data:** none new.
- **API and events:** display settings endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/display-reset.ts` (new).
- **Dependencies:** PGS-246
- **Acceptance:**
  - [ ] Preview before reset.
  - [ ] Count of rows.
  - [ ] Print rule stated.
- **Test plan:** reset tests.
- **Sources:** `../research/obsidian-inventory-10-publish.md` (print surfaces only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1074 [ ] Compact limits

- **Parent / sub-features:** deepens PGS-247. Children .1 rules, .2 states, .3 errors.
- **What it does:** Compact mode uses the smallest block spacing, caps image height at 240 px with full image one click away and embed height at 320 px with a resize handle, per PGS-247 rule 1.
- **Rules and edge cases:**
  1. Compact mode uses the smallest block spacing, caps image height at 240 px with full image one click away and embed height at 320 px with a resize handle, per PGS-247 rule 1.
  2. Compact mode never hides a block, collapses a list or truncates text, per rule 2.
  3. A capped image states its original size and expanding one does not expand the rest, per rule 4.
  4. A resize handle is keyboard operable.
  5. A capped image keeps its aspect ratio.
  6. The full image opens in the same viewer as other images.
  7. A cap does not apply to an image the user expanded this session.
  8. Caps are labeled proposals.
- **Data:** none new.
- **API and events:** display settings endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/compact.ts` (new).
- **Dependencies:** PGS-247
- **Acceptance:**
  - [ ] Nothing hidden.
  - [ ] Original size stated.
  - [ ] One image expands.
- **Test plan:** compact tests.
- **Sources:** `../research/obsidian-inventory-10-publish.md` (print surfaces only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1075 [ ] Compact scope and exceptions

- **Parent / sub-features:** deepens PGS-247. Children .1 rules, .2 states, .3 errors.
- **What it does:** Compact is a page override with a workspace default and does not affect reading mode spacing, per PGS-247 rule 3.
- **Rules and edge cases:**
  1. Compact is a page override with a workspace default and does not affect reading mode spacing, per PGS-247 rule 3.
  2. It is off for a page with a board or canvas embed with one line why, per rule 5.
  3. Density keeps touch targets at 44 px, per rule 6.
  4. Compact combines with a larger text size independently, per rule 7.
  5. Removing the last board embed turns compact back on if set.
  6. The off line names the block that blocks it.
  7. A compact page printed uses print parity rules.
  8. The setting is a labelled switch.
- **Data:** none new.
- **API and events:** display settings endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/compact-scope.ts` (new).
- **Dependencies:** PGS-247
- **Acceptance:**
  - [ ] Off with board embed.
  - [ ] 44 px targets.
  - [ ] Independent of text size.
- **Test plan:** compact scope tests.
- **Sources:** `../research/obsidian-inventory-10-publish.md` (print surfaces only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1076 [ ] Print follows and ignores

- **Parent / sub-features:** deepens PGS-248. Children .1 rules, .2 states, .3 errors.
- **What it does:** Print follows text size, font, line height and measure and ignores viewport width, sticky header and compact caps, per PGS-248 rule 1.
- **Rules and edge cases:**
  1. Print follows text size, font, line height and measure and ignores viewport width, sticky header and compact caps, per PGS-248 rule 1.
  2. Print uses the full paper width with a measure of at most 90 characters and the dialog says so, per rule 2.
  3. Print never includes a badge, toolbar or action and lock or share state is one footer line, per rule 7.
  4. A page accent prints as a thin rule under the title and never colors body text, per rule 5.
  5. A print preview shows the same line breaks as the export.
  6. The footer line is text.
  7. A page with no lock or share has no footer line.
  8. A very long page prints without cutting a heading from its first line.
- **Data:** none new.
- **API and events:** print endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/print-follow.ts` (new).
- **Dependencies:** PGS-248
- **Acceptance:**
  - [ ] Compact caps ignored.
  - [ ] Max 90 characters.
  - [ ] No badges in print.
- **Test plan:** print follow tests.
- **Sources:** `../research/obsidian-inventory-10-publish.md` (print surfaces only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1077 [ ] Images, embeds and parity test

- **Parent / sub-features:** deepens PGS-248. Children .1 rules, .2 states, .3 errors.
- **What it does:** Images print at natural size up to page width and larger ones scale with aspect kept, per PGS-248 rule 3.
- **Rules and edge cases:**
  1. Images print at natural size up to page width and larger ones scale with aspect kept, per PGS-248 rule 3.
  2. Embeds print as a titled placeholder with a link and the dialog says so before printing, per rule 4.
  3. The parity check compares the same page on screen and in PDF for line breaks, image sizes and heading spacing with known differences listed, per rule 6.
  4. An image with unknown size prints at column width.
  5. A placeholder for an embed in a private page shows the title only to a reader with access.
  6. The known differences list is part of the test file.
  7. A parity failure names the page and the measure.
  8. A placeholder link is the id URL.
- **Data:** none new.
- **API and events:** print endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/tests/display-print-parity.test.ts` (new).
- **Dependencies:** PGS-248
- **Acceptance:**
  - [ ] Embed placeholder.
  - [ ] Images scale with aspect.
  - [ ] Differences listed.
- **Test plan:** parity tests.
- **Sources:** `../research/obsidian-inventory-10-publish.md` (print surfaces only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

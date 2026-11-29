# 04.80 State and error detail for offline create, create states, creation accessibility and page cover

Per state and per error detail that deepens PGS-168, PGS-169, PGS-170 and PGS-180. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/notion-inventory-02-blocks.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-168 to 170 and 180 give the main rules; sync id swap, locked parent, focus and asset states are not written out.

### PGS-940 [ ] Offline id and sync states

- **Parent / sub-features:** deepens PGS-168. Children .1 rules, .2 states, .3 errors.
- **What it does:** An offline page gets a temporary local id replaced on sync with every local reference updated, per PGS-168 rule 1.
- **Rules and edge cases:**
  1. An offline page gets a temporary local id replaced on sync with every local reference updated, per PGS-168 rule 1.
  2. Badges for not synced yet, syncing and failed are distinct in text, per rule 6.
  3. Pending creates survive closing the app and the next open shows the pending count, per rule 7.
  4. The local id never appears in a shared URL.
  5. A sync that replaces the id keeps the page open and the cursor in place.
  6. Two devices creating the same title offline give two pages named in the sync report, per rule 2.
  7. The app never merges pages automatically.
  8. A reference that cannot be updated is listed in the sync report.
- **Data:** none new.
- **API and events:** sync endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/offline-create.ts` (new).
- **Dependencies:** PGS-168
- **Acceptance:**
  - [ ] Id swap updates refs.
  - [ ] Two pages kept.
  - [ ] Pending count on open.
- **Test plan:** offline create tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-941 [ ] Failure and retry states

- **Parent / sub-features:** deepens PGS-168. Children .1 rules, .2 states, .3 errors.
- **What it does:** A create that fails after the body was typed keeps the body in a draft and the retry uses it, per PGS-168 rule 3.
- **Rules and edge cases:**
  1. A create that fails after the body was typed keeps the body in a draft and the retry uses it, per PGS-168 rule 3.
  2. A permission refusal shows the reason and no retry, per rule 4.
  3. A timeout retries once automatically and a second failure shows retry with elapsed time, per rule 5.
  4. A draft older than 30 days is offered for discard as a labeled proposal.
  5. A retry never makes a second page when the first succeeded late.
  6. The draft is stored per device.
  7. A discarded draft cannot be recovered and the dialog says so.
  8. Failure text names the cause in one sentence.
- **Data:** none new.
- **API and events:** create endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/create-retry.ts` (new).
- **Dependencies:** PGS-168
- **Acceptance:**
  - [ ] Draft kept.
  - [ ] No retry on denial.
  - [ ] No duplicate on late success.
- **Test plan:** retry tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-942 [ ] Working and refused states

- **Parent / sub-features:** deepens PGS-169. Children .1 rules, .2 states, .3 errors.
- **What it does:** The create action shows a working state until the id returns and a second click makes no second page, per PGS-169 rule 1.
- **Rules and edge cases:**
  1. The create action shows a working state until the id returns and a second click makes no second page, per PGS-169 rule 1.
  2. A refused create keeps the dialog open with the typed title, one sentence of reason and the one action that can change the outcome, per rule 2.
  3. The done state shows the new page and never a toast to dismiss, per rule 7.
  4. A create into a row being edited by someone else does not block, per rule 6.
  5. The working state has a text label.
  6. The working state times out into the retry rules of PGS-168.
  7. The dialog title is kept on refusal after a language change.
  8. A refusal is never shown as success.
- **Data:** none new.
- **API and events:** create endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/create-states.ts` (new).
- **Dependencies:** PGS-169
- **Acceptance:**
  - [ ] One page per click.
  - [ ] Dialog keeps title.
  - [ ] No toast to dismiss.
- **Test plan:** state tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-943 [ ] Locked parent and deleted folder

- **Parent / sub-features:** deepens PGS-169. Children .1 rules, .2 states, .3 errors.
- **What it does:** A create under a structurally locked parent is refused naming the parent and lock level and the control is absent with one reason line in the tree header, per PGS-169 rule 3.
- **Rules and edge cases:**
  1. A create under a structurally locked parent is refused naming the parent and lock level and the control is absent with one reason line in the tree header, per PGS-169 rule 3.
  2. A sibling of a locked page is allowed unless the parent is locked and the menu says which rule applies, per rule 4.
  3. A create into a just deleted folder resolves to the nearest live ancestor and says so, per rule 5.
  4. If no live ancestor exists the page goes to the workspace root.
  5. A lock placed during a create refuses the create and keeps the title.
  6. The ancestor message names the folder that was used.
  7. A restored folder does not move the page back.
  8. Lock level names are translated.
- **Data:** none new.
- **API and events:** create endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/create-parent.ts` (new).
- **Dependencies:** PGS-169
- **Acceptance:**
  - [ ] Control absent when locked.
  - [ ] Nearest ancestor used.
  - [ ] Root as last resort.
- **Test plan:** parent state tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-944 [ ] Menu, title field and live regions

- **Parent / sub-features:** deepens PGS-170. Children .1 rules, .2 states, .3 errors.
- **What it does:** The create menu uses roving tabindex, opens on Enter or Space, closes on Escape and returns focus, per PGS-170 rule 1.
- **Rules and edge cases:**
  1. The create menu uses roving tabindex, opens on Enter or Space, closes on Escape and returns focus, per PGS-170 rule 1.
  2. The title field announces title, required and its default text is selected, per rule 2.
  3. Progress is announced once politely with the page title and a refusal as an alert, per rule 3.
  4. The template submenu gives each template its description as the accessible description and none is hover only, per rule 8.
  5. Focus lands on the new page title after create.
  6. A menu item that is unavailable states why.
  7. Announcements do not repeat on focus return.
  8. Access keys are not required.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/pages/create-a11y.ts` (new).
- **Dependencies:** PGS-170
- **Acceptance:**
  - [ ] Focus returns.
  - [ ] Refusal as alert.
  - [ ] No hover only item.
- **Test plan:** menu a11y tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-945 [ ] Date, period, zoom and focus

- **Parent / sub-features:** deepens PGS-170. Children .1 rules, .2 states, .3 errors.
- **What it does:** The date control is a date input with a text fallback accepting the interface date format and Arabic month names and an invalid date names the expected format, per PGS-170 rule 4.
- **Rules and edge cases:**
  1. The date control is a date input with a text fallback accepting the interface date format and Arabic month names and an invalid date names the expected format, per PGS-170 rule 4.
  2. A period control announces the period it opens before confirm, per rule 5.
  3. Focus rings survive both directions and a dark theme, per rule 6.
  4. At 200 percent zoom the dialog is one column and the title stays above the phone keyboard, per rule 7.
  5. Arabic-Indic digits are accepted in the date field.
  6. A date ambiguous between formats shows the parsed result for confirmation.
  7. Touch targets are at least 44 pixels.
  8. The dialog traps focus and releases it on close.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/pages/create-date-a11y.ts` (new).
- **Dependencies:** PGS-170
- **Acceptance:**
  - [ ] Arabic months accepted.
  - [ ] One column at 200 percent.
  - [ ] Parsed date confirmed.
- **Test plan:** date a11y tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-946 [ ] Cover asset states

- **Parent / sub-features:** deepens PGS-180. Children .1 rules, .2 states, .3 errors.
- **What it does:** One cover per page and a replacement is one undo step restoring the old cover and position, per PGS-180 rule 1.
- **Rules and edge cases:**
  1. One cover per page and a replacement is one undo step restoring the old cover and position, per PGS-180 rule 1.
  2. The cover stores a reference to an asset and a deleted asset shows a placeholder with a replace action, per rule 2.
  3. A file over the asset limit is refused before upload with the limit and size, and the page is unchanged, per rule 5.
  4. An accepted type list is jpeg, png, webp and gif as a labeled proposal.
  5. An unsupported type is refused with the list.
  6. Upload shows progress and cancel and cancel leaves the old cover.
  7. A failed upload keeps the old cover.
  8. The asset limit default is 10 MB as a labeled proposal.
- **Data:** none new.
- **API and events:** cover endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/cover-asset.ts` (new).
- **Dependencies:** PGS-180
- **Acceptance:**
  - [ ] Replace is one undo.
  - [ ] Deleted asset placeholder.
  - [ ] Over limit refused before upload.
- **Test plan:** cover asset tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-947 [ ] Cover position, external and print

- **Parent / sub-features:** deepens PGS-180. Children .1 rules, .2 states, .3 errors.
- **What it does:** Reposition stores a percentage 0 to 100 that renders the same band at every width, per PGS-180 rule 3.
- **Rules and edge cases:**
  1. Reposition stores a percentage 0 to 100 that renders the same band at every width, per PGS-180 rule 3.
  2. An external URL goes through the image proxy and is cached on first load, and a failure shows the placeholder and keeps the URL, per rule 4.
  3. A read-only view shows no add or remove controls and the information panel states it, per rule 6.
  4. Print and PDF include the cover only when the per page setting says, per rule 7.
  5. The cover is not search content and alt text is empty unless written, per rule 8.
  6. A reposition out of range is clamped and reported.
  7. An empty alt text marks the image decorative.
  8. A private network URL is refused by the proxy.
- **Data:** none new.
- **API and events:** cover endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/cover-position.ts` (new).
- **Dependencies:** PGS-180
- **Acceptance:**
  - [ ] Same band at all widths.
  - [ ] URL kept on failure.
  - [ ] Alt empty by default.
- **Test plan:** cover position tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

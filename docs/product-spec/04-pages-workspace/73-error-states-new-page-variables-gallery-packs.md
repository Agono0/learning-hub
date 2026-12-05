# 04.73 Error and state detail for new page rules, template variables, template gallery and template packs

**Status:** reachable - `packages/core/src/templates/variables.ts` exists and the import graph reaches it; `packages/core/tests/template-variables.test.ts` imports it; not driven in a browser.

Per state and per error detail that deepens PGS-122, PGS-123, PGS-124 and PGS-125. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/notion-inventory-03-templates.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-122, 123, 124 and 125 give the main rules; collision, validation and refusal states are not written out.

### PGS-870 [ ] New page creation rules

- **Parent / sub-features:** deepens PGS-122. Children .1 rules, .2 states, .3 errors.
- **What it does:** The default parent is Inbox unless the workspace sets another and a child created from a page menu always uses that page, per PGS-122 rule 1.
- **Rules and edge cases:**
  1. The default parent is Inbox unless the workspace sets another and a child created from a page menu always uses that page, per PGS-122 rule 1.
  2. An empty title template falls back to the localized word for Untitled, per rule 2.
  3. Two pages from the same title template in one second both succeed with a numeric suffix on the second, per rule 3.
  4. Palette, tree, sidebar and slash command use one creation function, per rule 5.
  5. A default parent that was deleted falls back to Inbox with a notice.
  6. A default parent the user cannot edit falls back to Inbox.
  7. Creation is one write.
  8. Emits page.created once.
- **Data:** none new.
- **API and events:** `POST /api/pages`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/create.ts` (new).
- **Dependencies:** PGS-122
- **Acceptance:**
  - [ ] One creation function.
  - [ ] Same second both succeed.
  - [ ] Deleted parent falls back.
- **Test plan:** creation tests.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-871 [ ] New page focus and offline

- **Parent / sub-features:** deepens PGS-122. Children .1 rules, .2 states, .3 errors.
- **What it does:** The title is focused with text selected and the body is not, per PGS-122 rule 4.
- **Rules and edge cases:**
  1. The title is focused with text selected and the body is not, per PGS-122 rule 4.
  2. A default template with learning blocks asks once per workspace about automatic cards and stores the answer, per rule 6.
  3. An offline create uses the same rules and reconciles the parent on sync, per rule 7.
  4. If the parent changed elsewhere the page moves to the new parent on sync with a notice.
  5. If the parent was deleted elsewhere the page moves to Inbox on sync.
  6. Title template tokens are date and counter only.
  7. An unknown token is kept as text.
  8. The stored automatic cards answer can be changed in workspace settings.
- **Data:** none new.
- **API and events:** `POST /api/pages`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/create-offline.ts` (new).
- **Dependencies:** PGS-122
- **Acceptance:**
  - [ ] Title selected on create.
  - [ ] Answer stored once.
  - [ ] Offline reconciles.
- **Test plan:** offline tests.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-872 [ ] Variable declaration and types

- **Parent / sub-features:** deepens PGS-123. Children .1 rules, .2 states, .3 errors.
- **What it does:** Types are text, date, number, person and page with matching editors, per PGS-123 rule 1.
- **Rules and edge cases:**
  1. Types are text, date, number, person and page with matching editors, per PGS-123 rule 1.
  2. An undeclared variable used in the body is a text variable prompted by its name, per rule 2.
  3. Variables never execute code and a formula looking token is text, per rule 7.
  4. Variable names are 1 to 40 characters and unique in a template.
  5. Declaring a duplicate name is refused.
  6. A number variable accepts Arabic-Indic digits and stores them normalized.
  7. A person variable resolves to a workspace member only.
  8. A default that fails the type is refused at template save.
- **Data:** none new.
- **API and events:** template save.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/templates/variables.ts` (new).
- **Dependencies:** PGS-123
- **Acceptance:**
  - [ ] Undeclared is text.
  - [ ] No expressions run.
  - [ ] Duplicate refused.
- **Test plan:** variable tests.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-873 [ ] Variable form states

- **Parent / sub-features:** deepens PGS-123. Children .1 rules, .2 states, .3 errors.
- **What it does:** A date variable defaults to today in the workspace calendar and other calendar input converts with the original on hover, per PGS-123 rule 3.
- **Rules and edge cases:**
  1. A date variable defaults to today in the workspace calendar and other calendar input converts with the original on hover, per PGS-123 rule 3.
  2. A page variable picker ranks like jump mode, per rule 4.
  3. A required variable with no value blocks create with a field message and an optional one renders as the bracketed name, per rule 5.
  4. The form remembers last values per template per user with a reset, per rule 6.
  5. A remembered page value pointing at a deleted page is dropped.
  6. A remembered person who left the workspace is dropped.
  7. Enter submits only when the form is valid.
  8. Errors are announced to screen readers.
- **Data:** none new.
- **API and events:** none new.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/templates/VariableForm.tsx` (new).
- **Dependencies:** PGS-123
- **Acceptance:**
  - [ ] Required blocks create.
  - [ ] Last values remembered.
  - [ ] Dead values dropped.
- **Test plan:** form tests.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-874 [ ] Gallery content rules

- **Parent / sub-features:** deepens PGS-124. Children .1 rules, .2 states, .3 errors.
- **What it does:** Categories are fixed plus personal and a template may be in several, per PGS-124 rule 1.
- **Rules and edge cases:**
  1. Categories are fixed plus personal and a template may be in several, per PGS-124 rule 1.
  2. Search matches title, description and category with Arabic folding and personal ranks above built in at equal score, per rule 2.
  3. A preview shows the first screen with placeholders and never private content of an import, per rule 3.
  4. A failed pack template shows an error chip and a disabled use action with the reason, per rule 4.
  5. A search over 200 characters is truncated.
  6. Search is debounced at 180 ms.
  7. A category with no templates explains what belongs, per rule 6.
  8. An empty search shows the query and a clear action.
- **Data:** none new.
- **API and events:** gallery endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/templates/Gallery.tsx` (new).
- **Dependencies:** PGS-124
- **Acceptance:**
  - [ ] Personal ranks first.
  - [ ] Preview hides import content.
  - [ ] Failed template disabled.
- **Test plan:** gallery tests.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-875 [ ] Gallery use and keyboard

- **Parent / sub-features:** deepens PGS-124. Children .1 rules, .2 states, .3 errors.
- **What it does:** Using a template closes the gallery and opens the page and the last category is remembered, per PGS-124 rule 5.
- **Rules and edge cases:**
  1. Using a template closes the gallery and opens the page and the last category is remembered, per PGS-124 rule 5.
  2. The gallery is a keyboard grid with row and column announcements and cards state category, per rule 7.
  3. A create failure keeps the gallery open with the reason.
  4. Arrow keys move by cell and Home and End by row.
  5. Escape closes and returns focus to the opener.
  6. Double activation creates one page.
  7. Remembered category is per device.
  8. A removed category falls back to all.
- **Data:** none new.
- **API and events:** `POST /api/pages` from template.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/templates/GalleryGrid.tsx` (new).
- **Dependencies:** PGS-124
- **Acceptance:**
  - [ ] Grid announces row column.
  - [ ] Create failure keeps open.
  - [ ] Double activate one page.
- **Test plan:** keyboard tests.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-876 [ ] Pack validation

- **Parent / sub-features:** deepens PGS-125. Children .1 rules, .2 states, .3 errors.
- **What it does:** The manifest declares format version, name, author, license and list, and no license imports with a warning, per PGS-125 rule 1.
- **Rules and edge cases:**
  1. The manifest declares format version, name, author, license and list, and no license imports with a warning, per PGS-125 rule 1.
  2. A pack with a script, external fetch, absolute path or outside file is refused whole naming the entry, per rule 2.
  3. A pack over 50 MB or 200 templates is refused with the measured values, per rule 5.
  4. A manifest listing a missing file is refused naming it.
  5. An unknown format version is refused with the supported versions.
  6. A corrupt zip is refused with a clear message.
  7. Zip entries with parent directory parts are refused.
  8. Validation runs fully before any write.
- **Data:** none new.
- **API and events:** pack import.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/templates/pack-validate.ts` (new).
- **Dependencies:** PGS-125
- **Acceptance:**
  - [ ] Script entry refused whole.
  - [ ] Over 200 refused.
  - [ ] Nothing written on refusal.
- **Test plan:** validate tests.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-877 [ ] Pack import and export results

- **Parent / sub-features:** deepens PGS-125. Children .1 rules, .2 states, .3 errors.
- **What it does:** Import never overwrites and a collision makes a suffixed copy reported, per PGS-125 rule 3.
- **Rules and edge cases:**
  1. Import never overwrites and a collision makes a suffixed copy reported, per PGS-125 rule 3.
  2. Assets import into the asset store and are referenced, per rule 4.
  3. Import is one undoable step with a report of created, copies and refusals, per rule 6.
  4. Export includes only templates the user can read and no undeclared page content, per rule 7.
  5. A failure midway removes the templates created in that import.
  6. Undo removes the whole pack.
  7. The report is plain text and holds names and counts only.
  8. Export file names use the pack name sanitized.
- **Data:** none new.
- **API and events:** pack import and export.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/templates/pack-import.ts` (new).
- **Dependencies:** PGS-125
- **Acceptance:**
  - [ ] No overwrite.
  - [ ] Undo removes pack.
  - [ ] Midway failure cleans up.
- **Test plan:** import tests.
- **Sources:** `../research/notion-inventory-03-templates.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

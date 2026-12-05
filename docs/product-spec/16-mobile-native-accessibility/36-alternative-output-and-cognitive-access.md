# 16.36 Alternative output and cognitive access

**Status:** reachable - `packages/core/src/a11y/error-prevention.ts` exists and the import graph reaches it; `packages/core/tests/error-prevention.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover braille support, captions, sign in access, simple mode, error prevention and assistive tech records. Core accessibility is 16.1.

### BRL-001 Braille display support

- **Parent / sub-features:** BRL-000 alternative output. Children BRL-002 to BRL-008.
- **What it does:** The app works with OS braille display support by exposing correct names, roles, values and live changes.
- **Rules and edge cases:**
  1. No custom braille code; the OS screen reader drives displays.
  2. Text content is real text, not images.
  3. Reading view exposes paragraph navigation.
  4. Status changes use live regions with short text.
  5. Math and charts follow VCT-008.
  6. Testing with a display is logged as unverified until run.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/a11y/braille.ts` (new), tests `packages/core/tests/braille.test.ts` (new)
- **Dependencies:** VCT-005, VCT-008
- **Acceptance:**
  - [ ] Content is real text.
  - [ ] Paragraph navigation.
  - [ ] Short live messages.
  - [ ] Honest test status.
- **Test plan:** manual with OS tools (unverified until run).
- **Sources:** platform braille support (unverified, not fetched).
- **Baseline:** `[~]` the table and its readers are built in `packages/core/src/a11y/error-prevention.ts` with `packages/core/tests/error-prevention.test.ts` (15 cases, verified by running): ten destructive actions, each with the protection it needs (trash, one confirmation, a typed confirmation, or a hold), whether it is reversible, whether a delete that reaches another device warns once, and the catalog key for its own name so the table carries no English. An action nobody registered reads as the strictest protection rather than the loosest. `auditProtections` turns rule 6 into a check, and the undo window is ten seconds, the number the note editor already uses. Still open: no screen calls these readers yet, the `destructive.*` catalog keys do not exist, and the undo toast with its keyboard path is not built, so rules 1, 4 and 5 are stated in data and not yet visible in the product.
- **Arabic and RTL:** no direction-specific behavior.

### BRL-002 Captions and transcripts for audio

- **Parent / sub-features:** BRL-001.
- **What it does:** Audio notes and recordings offer a transcript or caption view where one exists, and say when none exists.
- **Rules and edge cases:**
  1. Transcripts are on device and optional.
  2. Time stamps link to playback positions.
  3. Missing transcript says so, no empty view.
  4. Captions can be sized (MAG-002).
  5. Transcript text is searchable.
  6. Transcript errors are marked as possible.
- **Data:** transcript rows.
- **API and events:** none.
- **UI:** a transcript pane.
- **Repo placement:** `packages/core/src/a11y/captions.ts` (new), tests `packages/core/tests/captions.test.ts` (new)
- **Dependencies:** VOX-001, MAG-002
- **Acceptance:**
  - [ ] Transcript optional.
  - [ ] Timestamps link.
  - [ ] Missing states.
  - [ ] Searchable.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** Arabic transcript quality is unverified.

### BRL-003 Sign in and recovery accessibility

- **Parent / sub-features:** BRL-001.
- **What it does:** Sign in, verification and recovery work with assistive tech and do not rely on timed codes alone.
- **Rules and edge cases:**
  1. Code fields accept paste and autofill.
  2. Codes allow 5 minutes (proposal).
  3. Resend is available and announced.
  4. Captcha like checks have alternatives.
  5. Errors follow VCT-007.
  6. Recovery has a non visual route.
- **Data:** none.
- **API and events:** none.
- **UI:** sign in screens.
- **Repo placement:** `packages/core/src/a11y/signin.ts` (new), tests `packages/core/tests/signin.test.ts` (new)
- **Dependencies:** VCT-007
- **Acceptance:**
  - [ ] Paste and autofill.
  - [ ] Resend announced.
  - [ ] Alternatives exist.
  - [ ] Non visual recovery.
- **Test plan:** manual.
- **Sources:** `apps/web/src` auth screens not read (unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### BRL-004 Cognitive accessibility options

- **Parent / sub-features:** BRL-001.
- **What it does:** Options reduce load: simple mode, fewer items per screen and plain language help.
- **Rules and edge cases:**
  1. Simple mode hides advanced controls.
  2. Lists show 10 items per page in simple mode.
  3. No time pressure in default flows.
  4. Consistent placement of main actions.
  5. Plain language help text.
  6. The mode is a single setting.
- **Data:** `prefs.simple_mode`.
- **API and events:** none.
- **UI:** a mode setting.
- **Repo placement:** `packages/core/src/a11y/simple-mode.ts` (new), tests `packages/core/tests/simple-mode.test.ts` (new)
- **Dependencies:** STL-006
- **Acceptance:**
  - [ ] Single setting.
  - [ ] Advanced hidden.
  - [ ] Consistent actions.
  - [ ] No time pressure.
- **Test plan:** manual review.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### BRL-005 Error prevention for destructive actions

- **Parent / sub-features:** BRL-001.
- **What it does:** Destructive actions are reversible, confirmed or checked, as the level requires.
- **Rules and edge cases:**
  1. Deletes go to trash.
  2. Irreversible actions need typed confirm or hold.
  3. Bulk actions show counts.
  4. Undo toast lasts 10 seconds with a keyboard path.
  5. Sync of deletes warns once.
  6. A table lists each destructive action and its protection.
- **Data:** none.
- **API and events:** none.
- **UI:** dialogs.
- **Repo placement:** `packages/core/src/a11y/error-prevention.ts` (new), tests `packages/core/tests/error-prevention.test.ts` (new)
- **Dependencies:** LBL-004, CHR-004
- **Acceptance:**
  - [ ] Trash first.
  - [ ] Typed confirm for irreversible.
  - [ ] Table exists.
  - [ ] Undo keyboard path.
- **Test plan:** audit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### BRL-006 Consistent help and contact

- **Parent / sub-features:** BRL-001.
- **What it does:** Help and contact are in the same place on every screen.
- **Rules and edge cases:**
  1. Help link in the same position.
  2. Contact route does not need an account.
  3. Help opens in context.
  4. Works offline for core help.
  5. Screen readers find it by landmark.
  6. No chat widget is required.
- **Data:** none.
- **API and events:** none.
- **UI:** a help link.
- **Repo placement:** `packages/core/src/a11y/help-place.ts` (new), tests `packages/core/tests/help-place.test.ts` (new)
- **Dependencies:** LBL-006
- **Acceptance:**
  - [ ] Same place.
  - [ ] No account needed.
  - [ ] Offline core.
  - [ ] Landmark.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### BRL-007 Redundant entry avoidance

- **Parent / sub-features:** BRL-001.
- **What it does:** Information the user already gave is not asked again within a flow.
- **Rules and edge cases:**
  1. Forms prefill from known fields.
  2. Autocomplete tokens are used.
  3. Multi step flows keep values on back.
  4. Confirm screens show what was entered.
  5. Drafts survive errors.
  6. A list of flows is checked.
- **Data:** none.
- **API and events:** none.
- **UI:** forms.
- **Repo placement:** `packages/core/src/a11y/redundant.ts` (new), tests `packages/core/tests/redundant.test.ts` (new)
- **Dependencies:** VCT-007
- **Acceptance:**
  - [ ] Prefill.
  - [ ] Back keeps values.
  - [ ] Drafts survive.
  - [ ] List checked.
- **Test plan:** audit.
- **Sources:** WCAG 3.3.7 (unverified, not fetched).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### BRL-008 Assistive technology compatibility record

- **Parent / sub-features:** BRL-001.
- **What it does:** A record of tested assistive tech with versions and findings.
- **Rules and edge cases:**
  1. Rows list tool, platform and version.
  2. Findings link to reports.
  3. Default is not tested.
  4. Dates recorded.
  5. Only real runs change the record.
  6. Linked from the statement.
- **Data:** markdown.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/a11y/at-record.ts` (new), tests `packages/core/tests/at-record.test.ts` (new)
- **Dependencies:** AXR-003
- **Acceptance:**
  - [ ] Rows complete.
  - [ ] Default not tested.
  - [ ] Dated.
  - [ ] Linked.
- **Test plan:** process.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

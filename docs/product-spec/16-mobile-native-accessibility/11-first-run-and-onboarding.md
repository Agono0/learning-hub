# 16.11 First run, permissions onboarding and sample content

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Permission identifiers come from `packages/core/src/permissions/index.ts` (`notifications`, `push`, `exact_alarms`, `battery_optimization`, statuses `granted`, `denied`, `undetermined`, `manual`, `unsupported`, decisions `ask_now`, `later`, `never`, and `PROMPT_THROTTLE_MS` of three days) (verified). These entries cover the first run experience around those permissions.

### ONB-001 First run without a wall

- **Parent / sub-features:** ONB-000 first run. Children ONB-002 permissions, ONB-003 sample content.
- **What it does:** A new user can reach a usable screen in three taps or fewer, without an account, and can start writing or reviewing before signing in.
- **Rules and edge cases:**
  1. The first screen offers two paths: start locally or sign in.
  2. Starting locally creates a device account state and opens the editor with a first page.
  3. No permission prompt appears before the user takes an action that needs it.
  4. A tour is offered, skippable, and never blocks the screen.
  5. The first run completes in under 60 seconds for a user who skips everything.
- **Data:** `onboarding_state(step, completed_at)` per device.
- **API and events:** event `onboarding.started` and `onboarding.completed`.
- **UI:** three screens at most: welcome, choice, first page.
- **Repo placement:** `apps/web/app/welcome/page.tsx` (new), `packages/core/src/onboarding/steps.ts` (new), tests `apps/web/tests/first-run.test.ts` (new).
- **Dependencies:** UPD-008, A11-006.
- **Acceptance:**
  - [ ] A local start reaches the editor in three taps.
  - [ ] No permission prompt appears before use.
  - [ ] The tour is skippable.
  - [ ] The skip path completes under 60 seconds.
- **Test plan:** e2e first run on a clean profile, manual on a phone, timing.
- **Sources:** our design; the permission model is verified code.
- **Baseline:** `[ ]` no first run flow exists.
- **Arabic and RTL:** the welcome screens follow the device locale and mirror.

### ONB-002 Permission requests at the moment of use

- **Parent / sub-features:** ONB-001.
- **What it does:** Each OS permission is requested when the user first does the thing that needs it, with a one line reason, and a denial is respected without nagging.
- **Rules and edge cases:**
  1. Notifications are requested after the first reminder is created, not at launch.
  2. Exact alarms are requested when a reminder needs them, with a fallback to inexact.
  3. Battery optimization exemption is requested only when background sync fails twice.
  4. A denial sets the status and the prompt is not repeated for `PROMPT_THROTTLE_MS` (three days).
  5. A `never` decision is permanent until the user changes it in settings.
  6. A `manual` status (system settings required) shows a deep link with instructions.
- **Data:** existing permission prefs from `packages/core/src/permissions/index.ts`.
- **API and events:** none new; the catalog handles state.
- **UI:** inline prompt row with the reason and two actions.
- **Repo placement:** `apps/web/src/platform/permissions.ts` (existing), `apps/web/src/ui/PermissionRow.tsx` (new), tests `apps/web/tests/permission-onboarding.test.ts` (new).
- **Dependencies:** ONB-001, A11-001.
- **Acceptance:**
  - [x] The permission catalog with statuses and throttle exists.
  - [ ] Notifications are requested after the first reminder.
  - [ ] A denial is not repeated for three days.
  - [ ] A manual status shows a deep link.
- **Test plan:** device test per permission, unit on the throttle, manual.
- **Sources:** our design; the catalog and throttle are verified code.
- **Baseline:** `[~]` catalog exists; the prompt flow is `[ ]`.
- **Arabic and RTL:** reason text is translated and the row mirrors.

### ONB-003 Sample content the user can delete in one action

- **Parent / sub-features:** ONB-001.
- **What it does:** A new account can load a small sample: one deck of 10 cards, one page, one PDF and one course outline, all labeled as samples and removable in one action.
- **Rules and edge cases:**
  1. Sample content is marked with a `sample` flag and shown with a small label.
  2. Removal deletes all sample items and their reviews in one action with a confirm.
  3. Sample content never appears in statistics after removal.
  4. A user who keeps the sample sees no further prompts about it.
  5. Samples are generated locally, not downloaded.
- **Data:** `items.sample` boolean.
- **API and events:** `POST /api/onboarding/sample/remove`.
- **UI:** sample banner on the home screen with a remove action.
- **Repo placement:** `packages/core/src/onboarding/sample.ts` (new), tests `packages/core/tests/sample-content.test.ts` (new).
- **Dependencies:** ONB-001, area 10.
- **Acceptance:**
  - [ ] Samples are labeled.
  - [ ] One action removes them all.
  - [ ] Statistics exclude removed samples.
  - [ ] No repeated prompts.
- **Test plan:** e2e load and remove, statistics check, manual.
- **Sources:** our design.
- **Baseline:** `[ ]` no sample content exists.
- **Arabic and RTL:** samples are generated in the device language, including Arabic content in an Arabic locale.

### ONB-004 Import on first run

- **Parent / sub-features:** ONB-001, area 15.
- **What it does:** A new user can import from a file, a folder or another app export during the first run, and the import runs in the background while the user starts working.
- **Rules and edge cases:**
  1. The import option appears on the second screen, not the first.
  2. A large import shows progress in a non blocking bar.
  3. Imported items are marked with their source and a `imported` label for 7 days.
  4. A failed import reports per file and keeps what succeeded.
  5. The user can leave the import screen and come back to the progress.
- **Data:** import job rows from area 15.
- **API and events:** existing import routes.
- **UI:** import sheet with a file picker and a progress bar.
- **Repo placement:** `apps/web/app/welcome/import/page.tsx` (new), tests `apps/web/tests/first-run-import.test.ts` (new).
- **Dependencies:** ONB-001, area 15.
- **Acceptance:**
  - [ ] Import starts from the second screen.
  - [ ] Progress is non blocking.
  - [ ] A failed file does not stop the others.
  - [ ] Progress survives navigation.
- **Test plan:** e2e with a 100 file folder, manual, handler test.
- **Sources:** our design.
- **Baseline:** `[ ]` no first run import exists.
- **Arabic and RTL:** imported Arabic titles render with their direction.

### ONB-005 Sign-in linking after a local start

- **Parent / sub-features:** ONB-001.
- **What it does:** A user who started locally and later signs in chooses whether to attach the local content to the account, merge it, or keep it separate on the device.
- **Rules and edge cases:**
  1. The dialog shows counts of local items before the choice.
  2. Attach uploads local items to the account and removes the local-only flag.
  3. Keep separate leaves local items on the device only and states they will not sync.
  4. A merge conflict on the same item asks per item, with a default of keeping both.
  5. The choice is recorded and can be changed in settings.
- **Data:** local items with `pending_account` and a link record.
- **API and events:** `POST /api/account/link-local`.
- **UI:** link dialog with three options and counts.
- **Repo placement:** `packages/core/src/onboarding/link.ts` (new), tests `packages/core/tests/local-link.test.ts` (new).
- **Dependencies:** ONB-001, area 12.
- **Acceptance:**
  - [ ] Counts appear before the choice.
  - [ ] Attach removes the local-only flag.
  - [ ] Keep separate states that items will not sync.
  - [ ] Conflicts default to keeping both.
- **Test plan:** e2e local then sign-in, conflict fixture, manual.
- **Sources:** our design.
- **Baseline:** `[ ]` no local link flow exists.
- **Arabic and RTL:** the dialog mirrors and counts use locale digits.

### ONB-006 Device account without a password

- **Parent / sub-features:** ONB-005.
- **What it does:** The local device state is a real account with a device key, no password, and a clear path to add an email later so content can be recovered.
- **Rules and edge cases:**
  1. The device account has a generated device key stored in the platform keystore.
  2. The home screen shows a "add email to recover" line until one is added.
  3. Adding an email sends a verification link and keeps the device key as a second factor.
  4. Losing the device before adding an email means the local content is lost, and the app says so before the user relies on it.
  5. Signing out of a device account warns that local content will be removed.
- **Data:** `device_accounts(device_key_id, email, created_at)`.
- **API and events:** `POST /api/account/email`.
- **UI:** home banner and a settings section.
- **Repo placement:** `packages/core/src/onboarding/device-account.ts` (new), tests `packages/core/tests/device-account.test.ts` (new).
- **Dependencies:** area 27 identity, ONB-005.
- **Acceptance:**
  - [ ] A device key exists per device.
  - [ ] The banner shows until an email is added.
  - [ ] The loss warning appears before reliance.
  - [ ] Sign-out warns about removal.
- **Test plan:** device test, manual sign-out, review of the warning copy.
- **Sources:** our design; identity keys belong to area 27.
- **Baseline:** `[ ]` no device account exists.
- **Arabic and RTL:** warnings are translated and state the consequence plainly.

### ONB-007 Guided first review

- **Parent / sub-features:** ONB-003, area 10.
- **What it does:** The first review session teaches the four grades in one card, with the interval each grade produces, and then gets out of the way.
- **Rules and edge cases:**
  1. The teaching card appears once, on the first review, and is skippable.
  2. Each grade button shows its interval on the first card only.
  3. The teaching state is stored per account so it never reappears.
  4. The first session is capped at 10 cards (proposal) even if more are due.
  5. The session summary explains the next due date.
- **Data:** `onboarding_state.review_intro_done`.
- **API and events:** none.
- **UI:** teaching card and interval labels.
- **Repo placement:** `apps/web/app/review/page.tsx` (existing), `apps/web/src/components/ReviewIntro.tsx` (new), tests `apps/web/tests/review-intro.test.ts` (new).
- **Dependencies:** ONB-003, A11-024.
- **Acceptance:**
  - [ ] The teaching card appears once.
  - [ ] Intervals show on the first card only.
  - [ ] The first session caps at 10.
  - [ ] The summary explains the next due date.
- **Test plan:** e2e first review, manual, screen reader check.
- **Sources:** our design; the review page is verified.
- **Baseline:** `[~]` review page exists; the intro is `[ ]`.
- **Arabic and RTL:** interval labels use locale digits and the card mirrors.

### ONB-008 Empty states that teach one action

- **Parent / sub-features:** ONB-001.
- **What it does:** Every empty list states what it is for and offers exactly one primary action, with a secondary link to help.
- **Rules and edge cases:**
  1. The empty state names the surface and the action, in one sentence each.
  2. One primary button, one text link at most.
  3. An empty state caused by a filter says so and offers "clear filters" instead of "create".
  4. An empty state caused by an error is not shown as empty; it shows the error.
  5. Empty states are part of the gallery for visual testing.
- **Data:** none.
- **API and events:** none.
- **UI:** shared `EmptyState` component.
- **Repo placement:** `apps/web/src/ui/EmptyState.tsx` (new), tests `apps/web/tests/empty-states.test.ts` (new).
- **Dependencies:** A11-031.
- **Acceptance:**
  - [ ] Every empty list uses the component.
  - [ ] A filtered empty state offers clear filters.
  - [ ] An error is never rendered as empty.
  - [ ] Empty states appear in the gallery.
- **Test plan:** inventory test over routes, visual check, manual.
- **Sources:** our design.
- **Baseline:** `[ ]` no shared empty state exists.
- **Arabic and RTL:** sentences are translated and the button order mirrors.

### ONB-009 Onboarding for a returning user on a new device

- **Parent / sub-features:** ONB-005.
- **What it does:** A returning user on a new device signs in and gets their content without re-running the tour, and the app explains what is still downloading.
- **Rules and edge cases:**
  1. The tour is skipped when the account has completed it.
  2. A restore progress line shows items remaining and allows use during restore.
  3. A device with a local guest session offers to discard it before restore.
  4. The restore order is pages, decks, reading items, attachments.
  5. A restore failure lists what did not arrive with a retry.
- **Data:** restore job state.
- **API and events:** `POST /api/account/restore`.
- **UI:** restore line on home with a details sheet.
- **Repo placement:** `packages/core/src/onboarding/restore.ts` (new), tests `packages/core/tests/restore.test.ts` (new).
- **Dependencies:** ONB-005, area 12.
- **Acceptance:**
  - [ ] The tour is skipped for a returning account.
  - [ ] The app is usable during restore.
  - [ ] A guest session offers to discard first.
  - [ ] Failures list items with a retry.
- **Test plan:** e2e sign-in on a clean device, manual with a large account.
- **Sources:** our design.
- **Baseline:** `[ ]` no restore flow exists.
- **Arabic and RTL:** the restore line is translated and counts use locale digits.

### ONB-010 Onboarding telemetry that respects privacy

- **Parent / sub-features:** ONB-001.
- **What it does:** The team learns where first run fails using step counts and timings only, with no content and no third party analytics, and the user can turn it off before any is sent.
- **Rules and edge cases:**
  1. Events are step name, duration and outcome, nothing else.
  2. The setting is on the welcome screen as a plain switch, off by default (proposal).
  3. Events are batched and sent to our own endpoint only.
  4. A user who declines sees no difference in behavior.
  5. Data is aggregated and raw events are deleted after 30 days.
- **Data:** `onboarding_events(step, duration_ms, outcome, created_at)` server side.
- **API and events:** `POST /api/onboarding/events`.
- **UI:** a switch on the welcome screen with one line of explanation.
- **Repo placement:** `packages/core/src/onboarding/telemetry.ts` (new), tests `packages/core/tests/onboarding-telemetry.test.ts` (new).
- **Dependencies:** ONB-001, area 11 privacy.
- **Acceptance:**
  - [ ] Events contain no content.
  - [ ] The switch is off by default and on the welcome screen.
  - [ ] Declining changes nothing.
  - [ ] Raw events expire at 30 days.
- **Test plan:** unit on the payload, manual toggle, server retention check.
- **Sources:** our design; no third party analytics is a dependency.
- **Baseline:** `[ ]` no onboarding telemetry exists.
- **Arabic and RTL:** the switch text is translated and the switch mirrors.

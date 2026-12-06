# 13.10 Accessibility and account settings (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Upgrades the short ACC entries from `01-settings-rtl-arabic-calendars.md`. Anchors: `packages/core/src/a11y/wcag.ts` (exists per lane 16 anchor, verify before wiring), the design-token contrast tests (verified).

Baseline re-checked at commit 68a0b66a on 2026-12-05 by `scripts/spec-13-manifest.py`: no mark was raised to [x]; a [ ] became [~] only where the cited module exists, because existence is not proof that the behavior was driven.

### ACC-001 Keyboard reachability and focus rings

- **Parent / sub-features:** ACC (accessibility). Children: none.
- **What it does:** every interactive control is reachable and operable by keyboard, with a visible focus ring that passes contrast.
- **Rules and edge cases:**
  1. A lint rule flags click handlers on non-interactive elements in new code.
  2. Focus order follows reading order, which reverses in RTL; a manual RTL keyboard pass is in the release script.
  3. Focus rings use the accent pair locked by the contrast tests and grow under increased contrast (SET-026).
  4. Dialogs trap focus and return it to the opener on close.
  5. Skip links jump to the main content and to the primary navigation.
- **Data:** None.
- **API and events:** None.
- **UI:** App-wide.
- **Repo placement:** Components; lint script (new).
- **Dependencies:** SET-026, LAN-002.
- **Acceptance:**
  - [ ] A keyboard-only pass completes the 10 core flows (manual script).
  - [ ] Focus ring contrast verified by the token tests.
- **Test plan:** Lint; manual script; token tests (existing).
- **Sources:** Repo code (contrast tests verified).
- **Baseline:** [~] at 68a0b66a no cited path exists. (kept from the 37105ab pass)
- **Arabic and RTL:** Focus order reverses with direction (LAN-002).

### ACC-002 Screen reader labels and live regions

- **Parent / sub-features:** ACC-001.
- **What it does:** icon-only buttons carry labels, and async state changes (saved, synced, error, graded) announce through live regions.
- **Rules and edge cases:**
  1. Every icon-only control has an aria-label from the catalog, not a title attribute.
  2. Live regions are polite by default; only exam time warnings and destructive errors use assertive.
  3. Announcements come from the message catalog so they announce in the UI language.
  4. A save storm (autosave every 2 seconds, ARE-023) announces at most once per 30 seconds (`proposal`) to avoid chatter.
- **Data:** None.
- **API and events:** None.
- **UI:** App-wide.
- **Repo placement:** Components; announcer helper (new).
- **Dependencies:** I18N-001, ARE-023.
- **Acceptance:**
  - [ ] A manual screen-reader pass on one platform covers the 10 core flows.
  - [ ] The announcer throttles per the rule (unit test).
- **Test plan:** Unit announcer; manual SR script.
- **Sources:** Our design.
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
- **Arabic and RTL:** Announcements are catalog entries in Arabic when the locale is Arabic.

### ACC-003 Color independence

- **Parent / sub-features:** ACC-001.
- **What it does:** no information is conveyed by color alone: due states, heatmaps, status chips, charts.
- **Rules and edge cases:**
  1. Every color-coded element carries an icon, label or pattern as well.
  2. Heatmaps use a legend with values and cell-level text alternatives.
  3. Charts pass a simulated color-vision-deficiency check in the visual suite.
  4. Status chips pair color with a text label, never color only.
- **Data:** None.
- **API and events:** None.
- **UI:** Dashboard, planner, stats, exam map (ARE-025).
- **Repo placement:** Components; visual test suite.
- **Dependencies:** ARE-025, SET-026.
- **Acceptance:**
  - [ ] The CVD simulation check runs in CI on the 10 core screens.
- **Test plan:** Visual suite.
- **Sources:** Our design.
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
- **Arabic and RTL:** Labels are catalog entries.

### ACC-004 Editor structure exposure to assistive tech

- **Parent / sub-features:** ACC-001.
- **What it does:** the editor exposes blocks as a structured list (headings, lists, paragraphs) so screen readers can navigate by block type.
- **Rules and edge cases:**
  1. Blocks map to roles and headings map to heading levels; decorative blocks are marked presentational.
  2. Block type changes announce (ACC-002).
  3. How the current editor exposes structure is `[unverified]`; test with at least one screen reader per platform before claiming support.
  4. The document outline view (folder 04) and the accessibility tree stay consistent.
- **Data:** None.
- **API and events:** None.
- **UI:** Editor.
- **Repo placement:** Editor (folder 02 owns); this entry sets the requirement.
- **Dependencies:** ACC-002.
- **Acceptance:**
  - [ ] Manual SR navigation by heading and by block works on one platform.
- **Test plan:** Manual SR script.
- **Sources:** Our design; current editor behavior unverified.
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
- **Arabic and RTL:** Block type announcements are catalog entries.

### ACC-005 Touch target sizes

- **Parent / sub-features:** ACC-001.
- **What it does:** interactive targets meet a 44 pixel minimum on touch layouts.
- **Rules and edge cases:**
  1. Dense list rows may be visually shorter but their hit area extends to 44 pixels.
  2. A visual test measures the 20 most-used controls on a phone viewport.
  3. Icon buttons in toolbars meet the minimum without breaking the toolbar layout.
- **Data:** None.
- **API and events:** None.
- **UI:** Touch layouts.
- **Repo placement:** Components; visual suite.
- **Dependencies:** None.
- **Acceptance:**
  - [ ] The measurement test passes on the 20 controls.
- **Test plan:** Visual measurement.
- **Sources:** Our design.
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
- **Arabic and RTL:** No direction-specific behavior.

### ACC-006 Zoom and dynamic type

- **Parent / sub-features:** ACC-001.
- **What it does:** 200 percent zoom and platform dynamic type do not clip or overlap content.
- **Rules and edge cases:**
  1. Text containers grow; fixed-height text areas are forbidden in new components (lint).
  2. The visual suite renders the 10 core screens at 200 percent.
  3. Truncation is allowed only with an accessible expansion path (tooltip plus focus reveal).
  4. Exam question zoom (ARE-035) composes with system zoom without double-scaling.
- **Data:** None.
- **API and events:** None.
- **UI:** App-wide.
- **Repo placement:** Components; visual suite.
- **Dependencies:** ARE-035.
- **Acceptance:**
  - [ ] No clipped text in the 200 percent fixtures.
- **Test plan:** Visual suite; lint.
- **Sources:** Our design.
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
- **Arabic and RTL:** Arabic line-height rule (I18N-003) applies before clipping checks.

### ACC-010 Account profile settings

- **Parent / sub-features:** ACC (account section, not accessibility).
- **What it does:** display name, avatar, email, password or passkey, and connected sign-in providers, managed in the Account section.
- **Rules and edge cases:**
  1. Display name and avatar changes state their audience (SET-007): they show on shared content and comments.
  2. Email change requires re-verification before it takes effect; the old address gets a notice.
  3. Passkey setup and password change sign out other sessions (ACC-011) with a warning first.
  4. Provider connect and disconnect never leave the account without a sign-in method; the last method cannot be removed.
- **Data:** User account fields (existing auth tables, `unknown`: verify schema).
- **API and events:** Account routes (existing, verify).
- **UI:** Account section pages.
- **Repo placement:** Account routes and pages (existing, verify).
- **Dependencies:** SET-007, ACC-011.
- **Acceptance:**
  - [ ] Last-method removal is refused (handler test).
- **Test plan:** Handler; manual.
- **Sources:** Our design.
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
- **Arabic and RTL:** All strings are catalog entries.

### ACC-011 Sessions list and remote sign-out

- **Parent / sub-features:** ACC-010.
- **What it does:** a list of active sessions with device, place approximation and last activity, and sign-out of any other session.
- **Rules and edge cases:**
  1. The current session is marked and cannot be revoked from itself.
  2. Revoking signs the target out within its next request; the list confirms the revocation.
  3. Place approximation is region-level only and says so; no precise location is stored for sessions.
  4. The list shows at most the last 20 sessions (`proposal`).
- **Data:** Session records (existing auth, `unknown`: verify).
- **API and events:** Session routes (existing, verify).
- **UI:** Account section sessions page.
- **Repo placement:** Auth routes (existing).
- **Dependencies:** ACC-010.
- **Acceptance:**
  - [ ] A revoked session's next request fails (handler test).
- **Test plan:** Handler.
- **Sources:** Our design.
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
- **Arabic and RTL:** Strings are catalog entries.

### ACC-012 Data export and account deletion

- **Parent / sub-features:** ACC-010.
- **What it does:** export my data and delete my account live in the Privacy section, with the retention statement from PRM-054.
- **Rules and edge cases:**
  1. Export produces the documented archive including exam history (ARE-094) and device settings (SET-004).
  2. Deletion states what deletes immediately, what lingers in backups and for how long (PRM-054), and asks for the account password.
  3. Deletion of shared content states what happens to it (keeps attribution placeholder or deletes, per the sharing rules in folder 11).
  4. Both actions are available on every platform, not only web.
- **Data:** Account and content tables.
- **API and events:** Export and deletion routes (folder 15 and auth).
- **UI:** Privacy section.
- **Repo placement:** Privacy pages; export module.
- **Dependencies:** PRM-054, ARE-094, SET-004.
- **Acceptance:**
  - [ ] Export contains the documented sections (fixture test).
  - [ ] Deletion flow names the retention windows (UI test).
- **Test plan:** Handler; UI.
- **Sources:** Our design; PRM-054 is the retention spec id (folder 11).
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
- **Arabic and RTL:** The retention statement is fully translated.

### ACC-013 Two-factor and recovery codes

- **Parent / sub-features:** ACC-010.
- **What it does:** two-factor setup lists recovery codes once and never shows them again.
- **Rules and edge cases:**
  1. Codes display once at setup with a download and copy action; after dismissal they are unrecoverable by design.
  2. Recovery codes are collected in the browser only, never through chat or email (lane rule carried from the baseline file).
  3. Losing all second factors and codes routes to account recovery support, which is a manual process, not a self-serve bypass.
  4. Disabling two-factor requires a second-factor confirmation.
- **Data:** Auth tables (`unknown`: verify).
- **API and events:** Auth routes.
- **UI:** Account security page.
- **Repo placement:** Auth routes (existing, verify).
- **Dependencies:** ACC-010.
- **Acceptance:**
  - [ ] Codes never re-render after dismissal (code check).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
- **Arabic and RTL:** Strings are catalog entries.

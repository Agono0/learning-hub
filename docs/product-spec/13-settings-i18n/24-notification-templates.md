# 13.24 Notification templates and copy rules (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: NTF-052, NTF-053, NTF-054, NTF-055, NTF-056, NTF-057, NTF-058. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### NTF-052 Notification body templates

- **Parent / sub-features:** NTF-020 block.
- **What it does:** every notification kind renders from a named template with explicit variables, so copy is reviewable and translatable in one place.
- **Rules and edge cases:**
  1. Templates live in the translation catalog keyed by notification kind; variables are typed (name, count, date) and validated in CI.
  2. A template with a missing variable fails the build, never renders a placeholder.
  3. Templates never exceed 2 lines of body; details open in the app.
  4. Each template has a registered deep link (ARE-205 for exam kinds).
- **Data:** Template catalog entries.
- **API and events:** Notification-center rendering (existing).
- **UI:** Rendered notifications.
- **Repo placement:** Notification-center; translation catalog.
- **Dependencies:** ARE-205, I18N-001, NTF-020, TWF-001.
- **Acceptance:**
  - [ ] CI fails on an unbound template variable (pipeline test).
- **Test plan:** CI; unit.
- **Sources:** Repo code (notification-center verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Count variables use plural forms (I18N-005); date variables format per FMT-004.

### NTF-053 Notification action buttons

- **Parent / sub-features:** NTF-052.
- **What it does:** notifications carry at most 2 actions, chosen per kind (for example start review, snooze), each with its own deep link.
- **Rules and edge cases:**
  1. Actions are declarative per template: label key plus link; no free-form buttons.
  2. Destructive actions never appear on a notification.
  3. Snooze choices follow the reminder module's snooze rules (RMD block).
  4. Action labels translate like any template string.
- **Data:** Action declarations per kind.
- **API and events:** Notification-center.
- **UI:** Notification actions.
- **Repo placement:** Notification-center; reminders module.
- **Dependencies:** NTF-052, RMD-001.
- **Acceptance:**
  - [ ] Each kind's actions match its declaration (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (modules verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Action order mirrors in RTL per platform convention (LAN-002 note).

### NTF-054 Notification grouping and summaries

- **Parent / sub-features:** NTF-052.
- **What it does:** multiple pending notifications from one area collapse into a grouped summary instead of a stack.
- **Rules and edge cases:**
  1. Grouping keys on the area (reviews, exams, social); a group shows the count and the newest item's headline.
  2. Expanding the group lists items with their own actions (NTF-053).
  3. Time-critical items (exam countdowns on the day, ARE-158 same-day milestone) never group.
  4. Group counts render per FMT-001 digit rules.
- **Data:** Grouping rules per area.
- **API and events:** Notification-center decisions (existing).
- **UI:** Grouped notifications.
- **Repo placement:** Notification-center.
- **Dependencies:** ARE-158, FMT-001, NTF-052.
- **Acceptance:**
  - [ ] Same-day exam notifications stay ungrouped (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (decision pipeline verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Group headline strings use plural forms.

### NTF-055 Notification history

- **Parent / sub-features:** NTF-020 block.
- **What it does:** an in-app history lists notifications from the last 30 days with their state (delivered, opened, dismissed).
- **Rules and edge cases:**
  1. History is local per device; clearing it is one action with confirm.
  2. Entries deep-link to their target where it still exists; dead links show an explained state (ARE-205).
  3. History never includes bodies of suppressed quiet-hours notifications, only their kinds.
  4. The screen states that history is per device.
- **Data:** Local history rows. New migration, number assigned at implementation.
- **API and events:** Local store.
- **UI:** History screen; clear action.
- **Repo placement:** Notification-center; settings link.
- **Dependencies:** ARE-205, NTF-052.
- **Acceptance:**
  - [ ] Dismissed entries show their state correctly (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Kind labels are catalog entries.

### NTF-056 Copy tone rules for notifications

- **Parent / sub-features:** TWF-002 (glossary and tone).
- **What it does:** notification copy follows fixed tone rules: factual, no guilt, no urgency theater, numbers exact.
- **Rules and edge cases:**
  1. Banned patterns are enforced in review and by lint where checkable: no streak-threat wording, no fake deadlines, no exclamation marks in system notifications.
  2. Counts in copy are real numbers from the data layer, never rounded marketing numbers.
  3. Every template passes the glossary check (TWF-002) for its key terms.
  4. Tone rules apply to all locales, with locale-specific review for Arabic phrasing.
- **Data:** Tone lint rules; template catalog.
- **API and events:** CI lint.
- **UI:** None.
- **Repo placement:** Translation workflow; notification-center.
- **Dependencies:** I18N-001, NTF-052, TWF-002.
- **Acceptance:**
  - [ ] A fixture template with banned wording fails lint (CI test).
- **Test plan:** CI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic templates get native review, not transliteration (TWF block).

### NTF-057 Per-channel quiet hours

- **Parent / sub-features:** NTF-030 block (quiet hours).
- **What it does:** quiet hours apply per channel group, not globally: the learner silences social notifications while keeping exam reminders.
- **Rules and edge cases:**
  1. Groups map to the verified channel set; each group gets its own quiet window or follows the global one.
  2. Time-critical exam kinds (ARE-158 same-day) offer an explicit exemption toggle, default exempt.
  3. Suppressed items surface in history (NTF-055) by kind.
  4. Windows interpret in the user's zone and follow CAL-024 travel updates.
- **Data:** Quiet window rows per group.
- **API and events:** Notification-center decisions (existing).
- **UI:** Quiet hours matrix.
- **Repo placement:** Notification-center; settings.
- **Dependencies:** ARE-158, CAL-024, NTF-052, NTF-055.
- **Acceptance:**
  - [ ] A silenced group suppresses while an exempt kind still fires (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (channels verified).
- **Baseline:** [~] quiet hours exist; [ ] per-group matrix.
- **Arabic and RTL:** Group names are catalog entries.

### NTF-058 Notification preview in settings

- **Parent / sub-features:** NTF-052.
- **What it does:** each channel's settings row offers a preview: a rendered sample notification for that kind, on demand.
- **Rules and edge cases:**
  1. Previews render locally from the template with sample data marked as sample.
  2. Previews reflect the current locale and direction (LAN-002).
  3. Previews never trigger real sends or badge counts.
  4. Sample data respects the digit and date settings (FMT block).
- **Data:** None.
- **API and events:** Template rendering (existing).
- **UI:** Preview action per channel.
- **Repo placement:** Settings; notification-center.
- **Dependencies:** FMT-001, FMT-004, LAN-002, NTF-052.
- **Acceptance:**
  - [ ] Switching locale re-renders the preview (UI test).
- **Test plan:** UI; unit.
- **Sources:** Repo code (rendering verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic previews render RTL with correct shaping (ARB-002).

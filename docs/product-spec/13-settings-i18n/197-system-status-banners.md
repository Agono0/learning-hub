# 13.197 System status banners display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: WRN-001, WRN-002, WRN-003, WRN-004, WRN-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the WRN block: in-app status banners for conditions like offline mode, paused sync and storage pressure, their priority, stacking and dismissal rules. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### WRN-001 Banner condition set

- **Parent / sub-features:** Parent surface: Settings -> General -> Status banners.
- **What it does:** banners show for a fixed set of conditions: offline, sync paused, storage pressure, backup overdue; the set documents and never grows silently.
- **Rules and edge cases:**
  1. The set: no connection, sync paused (by setting or power saver), storage nearly full, backup overdue; each has a defined trigger, documented.
  2. Banners are informational; they never block the surface they appear on, enforced.
  3. Each banner offers its relevant action (open sync settings, manage storage) in one tap, tested.
  4. The set lists in help with trigger and resolution for each.
  5. New banner conditions require a spec change, documented.
- **Data:** Condition states.
- **API and events:** Local persistence.
- **UI:** Status banners.
- **Repo placement:** Global surfaces.
- **Dependencies:** BAK-001, OFF-001, SPC-001, SYN-001.
- **Acceptance:**
  - [ ] Trigger set (unit tests).
  - [ ] Action links (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Banner text localizes; icons direction-neutral.

### WRN-002 Banner priority and stacking

- **Parent / sub-features:** Parent surface: Settings -> General -> Status banners.
- **What it does:** when several conditions hold, banners stack by a fixed priority with at most two visible; the rest collapse into a count.
- **Rules and edge cases:**
  1. Priority order: offline, sync paused, storage pressure, backup overdue; documented.
  2. At most two banners show; additional conditions collapse into a count chip that opens the full list, tested.
  3. The stack never covers primary content; surfaces pad for banner height, tested.
  4. When a higher-priority condition clears, the next banner promotes immediately, tested.
  5. The stacking rules hold on phones and tablets at all supported widths, tested.
- **Data:** None.
- **API and events:** None.
- **UI:** Banner stack.
- **Repo placement:** Global surfaces.
- **Dependencies:** WRN-001.
- **Acceptance:**
  - [ ] Stacking behavior (UI tests).
  - [ ] Promotion (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Count chip localizes with plural rules; stack RTL-correct.

### WRN-003 Banner dismissal and re-show rules

- **Parent / sub-features:** Parent surface: Settings -> General -> Status banners.
- **What it does:** banners dismiss per condition and re-show only when the condition changes materially; dismissal never fixes the condition.
- **Rules and edge cases:**
  1. Dismissing a banner hides it until the condition clears and recurs, or worsens, documented.
  2. Dismissal state persists per device across launches, tested.
  3. Dismissal never changes the underlying condition or its settings, stated in help.
  4. A dismissed-condition list lives in settings so a dismissal can be undone, tested.
  5. Conditions with safety impact (storage full to the point of data risk) do not dismiss; the set marks which, documented.
- **Data:** Per-device dismissal rows.
- **API and events:** Local persistence.
- **UI:** Dismiss control; settings list.
- **Repo placement:** Global surfaces; settings.
- **Dependencies:** STG-001, WRN-001.
- **Acceptance:**
  - [ ] Re-show logic (unit tests).
  - [ ] Undo dismissal (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Settings list localizes.

### WRN-004 Banner content honesty

- **Parent / sub-features:** Parent surface: Settings -> General -> Status banners.
- **What it does:** banner text states the condition and its practical effect in plain language; no alarming wording, no vague technical codes.
- **Rules and edge cases:**
  1. Each banner names the condition and one practical consequence (for example: changes stay on this device), reviewed in copy review.
  2. Banners never show error codes to learners; diagnostics live behind the help link (TRB rules), documented.
  3. Wording stays identical across locales in meaning; localization review checks tone.
  4. Banners never ask for ratings, upgrades or purchases, enforced.
  5. The banner that resolves shows a brief resolved state before disappearing, tested.
- **Data:** None.
- **API and events:** None.
- **UI:** Banner text.
- **Repo placement:** Global surfaces.
- **Dependencies:** TRB-001, WRN-001.
- **Acceptance:**
  - [ ] Copy review (release process check).
  - [ ] Resolved state (UI test).
- **Test plan:** Release process; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Banner copy localized with tone review.

### WRN-005 Banner accessibility

- **Parent / sub-features:** Parent surface: Settings -> General -> Status banners.
- **What it does:** banners announce politely when they appear, keep contrast minimums, and stay reachable without trapping focus.
- **Rules and edge cases:**
  1. A new banner announces its text to assistive tech without moving focus, tested.
  2. Banner text and actions meet contrast minimums in all themes (ACC rules), tested.
  3. Banners sit in the tab order after primary actions, never trapping focus, tested.
  4. The count chip (WRN-002) announces how many conditions it summarizes, tested.
  5. The behaviors list in the accessibility help article.
- **Data:** None.
- **API and events:** None.
- **UI:** Banner accessibility.
- **Repo placement:** Global surfaces.
- **Dependencies:** ACC-002, WRN-001, WRN-002.
- **Acceptance:**
  - [ ] Announce behavior (manual scripted pass).
  - [ ] Contrast (design token check).
- **Test plan:** Manual; token check.
- **Sources:** WCAG knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Announcements localize.

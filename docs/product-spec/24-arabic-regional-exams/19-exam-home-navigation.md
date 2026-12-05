# 24.19 Exam home and navigation (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-203+). Anchors: exams area routes (existing concept), exam-prep module (verified), notification-center (verified).

### ARE-203 Exams home layout

- **Parent / sub-features:** ARE-001.
- **What it does:** the exams home lists profiles with their next exam date, readiness state and quick actions, ordered by urgency.
- **Rules and edge cases:**
  1. Ordering: exams within 14 days first by date, then the rest by date; archived exams live behind a filter (ARE-082).
  2. Each row shows the countdown in days (user's zone, CAL-024) and the plan state (on track, drifting per ARE-138, no plan).
  3. Quick actions: start simulation (ARE-020), open plan (ARE-134), open stats (ARE-142).
  4. Empty state links the profile wizard (ARE-002) and the first-run shortcut (FRO-007).
- **Data:** Profile and exam rows (existing concepts).
- **API and events:** Exams list route.
- **UI:** Exams home.
- **Repo placement:** Exams area.
- **Dependencies:** ARE-002, ARE-082, ARE-134, ARE-138, ARE-142, CAL-024, FRO-007.
- **Acceptance:**
  - [ ] Ordering matches the urgency rule with fixture dates (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Countdown strings use plural forms (I18N-005); rows follow RTL layout (LAN-002).

### ARE-204 Exam home widgets for the main dashboard

- **Parent / sub-features:** ARE-203.
- **What it does:** the main app dashboard can show an exams widget: nearest countdown, today's planned reviews, one-tap start.
- **Rules and edge cases:**
  1. The widget is opt-in from dashboard settings and shows at most 3 exams.
  2. Tapping a review count opens the prep session directly, not the exam page.
  3. The widget hides when no active exams exist rather than showing an empty box.
  4. Widget content follows the dashboard's own density setting.
- **Data:** Same sources as ARE-203.
- **API and events:** Dashboard routes.
- **UI:** Exams widget.
- **Repo placement:** Dashboard; exams area.
- **Dependencies:** ARE-134, ARE-203.
- **Acceptance:**
  - [ ] The widget renders nothing when no exams are active (UI test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Widget strings are catalog entries.

### ARE-205 Exam deep links

- **Parent / sub-features:** ARE-203.
- **What it does:** every exam screen has a stable in-app link so notifications, calendar notes and shares land on the right screen.
- **Rules and edge cases:**
  1. Links resolve to the screen even after profile renames; ids, not names, key them.
  2. A link to a deleted or retracted exam (ARE-194) lands on an explained state with the exam list link.
  3. Links from notifications (ARE-158..163) open the exact screen the notification describes.
  4. Links never carry answer or result data.
- **Data:** Route map (static).
- **API and events:** Deep link router.
- **UI:** Resolved screens; error states.
- **Repo placement:** App shell routing; exams area.
- **Dependencies:** ARE-158, ARE-159, ARE-163, ARE-194, ARE-203.
- **Acceptance:**
  - [ ] Each notification type resolves to its declared screen (router test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Error strings are catalog entries.

### ARE-206 Exam search and filter

- **Parent / sub-features:** ARE-203.
- **What it does:** the exams list filters by state (upcoming, past, archived) and searches names with the Arabic normalization setting (SRC-001).
- **Rules and edge cases:**
  1. Search covers exam names, profile names and subject names (ARE-153).
  2. Filters combine with search; active filters show as chips with clear-all.
  3. Search respects SRC-001's mode for Arabic content.
  4. No results explains the active filters before suggesting changes.
- **Data:** Exam and profile rows.
- **API and events:** Exams list route with filters.
- **UI:** Filter chips; search field.
- **Repo placement:** Exams area; search layer.
- **Dependencies:** ARE-153, ARE-203, SRC-001.
- **Acceptance:**
  - [ ] A diacritics-free query matches diacritized exam names in on mode (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (normalization helper verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Normalization is the Arabic-specific behavior.

### ARE-207 Exam-to-deck navigation

- **Parent / sub-features:** ARE-002.
- **What it does:** from any exam screen the learner jumps to the underlying decks and back without losing exam context.
- **Rules and edge cases:**
  1. Deck links from a profile open the deck with a back-to-exam affordance.
  2. Card edits made during an exam review (ARE-144 resolve action) return to the exact exam screen.
  3. The navigation stack survives app restart (restored state).
  4. Shared decks open read-only when the member lacks edit rights (ARE-008).
- **Data:** Navigation state.
- **API and events:** None.
- **UI:** Back affordances; restored stack.
- **Repo placement:** App shell routing.
- **Dependencies:** ARE-002, ARE-008, ARE-144.
- **Acceptance:**
  - [ ] Edit-and-return lands on the same exam screen (UI test).
- **Test plan:** UI; manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Affordance labels are catalog entries.

### ARE-208 Exam empty and error states catalog

- **Parent / sub-features:** ARE-203.
- **What it does:** every exam screen defines its empty, loading, error and offline states explicitly; this entry catalogs them.
- **Rules and edge cases:**
  1. Empty states name what is missing and the single next action; they never show raw zeros.
  2. Loading states use skeletons shaped like the final layout (LAN-002 mirrored).
  3. Error states say what failed and offer retry; they never blame the learner.
  4. Offline states follow ARE-086 pack availability: available offline says so, unavailable explains.
- **Data:** None new.
- **API and events:** Existing routes with state handling.
- **UI:** State screens per surface.
- **Repo placement:** Exams area; shared state components.
- **Dependencies:** ARE-086, ARE-203, LAN-002.
- **Acceptance:**
  - [ ] Each screen renders its four states from fixtures (UI tests).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** All state strings are catalog entries with plural forms where counted.

### ARE-209 Exam context header

- **Parent / sub-features:** ARE-203.
- **What it does:** inside an exam's screens, a persistent header shows the exam name, countdown and section context so the learner always knows where they are.
- **Rules and edge cases:**
  1. The header updates the countdown daily (user's zone); past exams show the archive state (ARE-082).
  2. The header collapses on small screens to the exam name only; countdown stays reachable one tap away.
  3. During simulations the header hides per ARE-121 focus rules.
  4. The header never shows scores or other learners' data.
- **Data:** Exam row fields.
- **API and events:** None.
- **UI:** Context header component.
- **Repo placement:** Exams area.
- **Dependencies:** ARE-082, ARE-121, ARE-203, CAL-024.
- **Acceptance:**
  - [ ] Small-screen collapse keeps the countdown reachable (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Header layout mirrors in RTL (LAN-002).

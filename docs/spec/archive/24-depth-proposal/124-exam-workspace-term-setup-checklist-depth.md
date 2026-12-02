# 24.124 Exam workspace term setup checklist depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-852+). Anchors: versioning ARE-378, resource library ARE-792, and the workspace and scheduling rules.

### ARE-852 Term setup checklist scope

- **Parent / sub-features:** The workspace rules.
- **What it does:** at the start of a term the workspace offers a setup checklist: review exam templates, update scheduling windows, refresh the resource library, confirm member roles.
- **Rules and edge cases:**
  1. The checklist sections: exam templates review, scheduling windows update, resource library refresh, member roles confirmation; the set lists in help.
  2. The checklist is a guide, not a gate; the workspace works normally with items open, stated.
  3. Each item links its relevant surface, tested.
  4. The checklist appears to editors at term start; learners never see it, enforced.
  5. Term boundaries set manually by the admin; no regional term dates are assumed, and any suggested dates carry proposal/[unverified] marks.
- **Data:** Checklist state rows.
- **API and events:** Workspace routes.
- **UI:** Checklist view.
- **Repo placement:** Workspace home (editor scope).
- **Dependencies:** ARE-792, and the workspace and scheduling rules.
- **Acceptance:**
  - [ ] Section set (UI test).
  - [ ] Learner exclusion (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design; regional dates marked proposal/[unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Checklist text localizes; RTL layout correct.

### ARE-853 Checklist item semantics

- **Parent / sub-features:** ARE-852.
- **What it does:** each item has a clear done state set by a human; the app verifies nothing automatically beyond what it can observe honestly.
- **Rules and edge cases:**
  1. Items mark done manually; items the app can observe (like no scheduling windows set) show a hint about their state, tested.
  2. Hints state what the app observes, never judgments, documented.
  3. Done state is per term; a new term resets the checklist, tested.
  4. Any editor can mark items; the checklist shows who marked each, tested.
  5. The docs state the checklist tracks human review, not automated verification.
- **Data:** Item state rows per term.
- **API and events:** Workspace routes.
- **UI:** Checklist view.
- **Repo placement:** Workspace home (editor scope).
- **Dependencies:** ARE-852.
- **Acceptance:**
  - [ ] Manual done (unit test).
  - [ ] Attribution (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Hint text localizes.

### ARE-854 Template review item

- **Parent / sub-features:** ARE-852.
- **What it does:** the template review item lists the workspace's exam templates with their last-used dates so the teacher retires stale ones deliberately.
- **Rules and edge cases:**
  1. The item lists templates with last-used dates and version counts (ARE-378 rules), tested.
  2. Retiring a template marks it retired, keeping its history; exams made from it are unaffected, documented.
  3. The item never auto-retires anything, enforced.
  4. Templates untouched for a long period show a gentle staleness hint with the period stated, tested.
  5. The item links the template surfaces for edits, tested.
- **Data:** Template metadata rows.
- **API and events:** Workspace routes.
- **UI:** Template list.
- **Repo placement:** Workspace templates.
- **Dependencies:** ARE-378, ARE-852.
- **Acceptance:**
  - [ ] List rendering (UI test).
  - [ ] No auto-retire (code review check).
- **Test plan:** UI; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** List labels localize; dates follow locale formats.

### ARE-855 Scheduling windows update item

- **Parent / sub-features:** ARE-852.
- **What it does:** the scheduling item shows last term's windows and offers to copy them forward as drafts for the new term.
- **Rules and edge cases:**
  1. The item lists the previous term's windows with their states, tested.
  2. Copy-forward creates draft windows with dates shifted by the admin's chosen offset; nothing publishes without review, enforced.
  3. Copied drafts mark clearly as copies, tested.
  4. Timezone and calendar notes render per the scheduling window rules, tested.
  5. Regional holiday suggestions, if offered, carry proposal/[unverified] marks and never auto-insert.
- **Data:** Window rows; draft copies.
- **API and events:** Workspace routes.
- **UI:** Scheduling surfaces.
- **Repo placement:** Workspace scheduling.
- **Dependencies:** ARE-852, and the scheduling window rules.
- **Acceptance:**
  - [ ] Draft-only copies (unit test).
  - [ ] Copy marking (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design; holiday facts marked proposal/[unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Window labels localize; calendar text follows locale.

### ARE-856 Member roles confirmation item

- **Parent / sub-features:** ARE-852.
- **What it does:** the roles item lists members and their roles for explicit confirmation; role changes stay deliberate human actions.
- **Rules and edge cases:**
  1. The item lists members with roles and join dates, editors only, enforced.
  2. Confirmation marks the item done without changing anything; changes happen through the normal role surfaces, documented.
  3. Expiring roles (guests ARE-816, substitutes ARE-846) show their expiry dates in the list, tested.
  4. The item never suggests removals or role changes, enforced.
  5. The list export follows the workspace data rules, documented.
- **Data:** Member rows.
- **API and events:** Workspace routes.
- **UI:** Member list.
- **Repo placement:** Workspace settings.
- **Dependencies:** ARE-816, ARE-846, ARE-852, and the workspace membership rules.
- **Acceptance:**
  - [ ] List rendering (UI test).
  - [ ] No suggestions (code review check).
- **Test plan:** UI; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** List labels localize.

### ARE-857 Checklist completion and history

- **Parent / sub-features:** ARE-852.
- **What it does:** completing the checklist records a term-setup event; past checklists stay viewable for the workspace's records.
- **Rules and edge cases:**
  1. When all items are done, the checklist records completion with date and shows a quiet confirmation, tested.
  2. Past terms' checklists stay viewable to editors with their item states, tested.
  3. The checklist never blocks any workspace action even if incomplete, enforced (ARE-852).
  4. Completion events appear in the workspace log per the workspace log rules.
  5. History prunes with the workspace's retention rules, documented.
- **Data:** Checklist state and event rows.
- **API and events:** Workspace routes.
- **UI:** Checklist history.
- **Repo placement:** Workspace home (editor scope).
- **Dependencies:** ARE-852, ARE-853, and the workspace log rules.
- **Acceptance:**
  - [ ] Completion recording (unit test).
  - [ ] History view (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** History labels localize; dates follow locale formats.

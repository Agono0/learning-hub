# 24.97 Exam results family-sharing controls depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-690+). Anchors: results ARE-174, sharing ARE-497, privacy ARE-585, exports ARE-476.

### ARE-690 Family share model

- **Parent / sub-features:** ARE-174.
- **What it does:** a learner can share result views with family contacts: named recipients with per-recipient scope (all results, per workspace, or per exam).
- **Rules and edge cases:**
  1. Recipients are learner-chosen contacts with their own access links; the model is share-based, not account-linking.
  2. Scope is per recipient; the learner sees and edits each recipient's scope.
  3. The shared view shows results only: no answers, no workspace content, no other learners, stated.
  4. Sharing is learner-initiated at every step; workspaces cannot create family shares, stated.
  5. The docs state guardians of younger learners should be guided through the learner's own choices.
- **Data:** Family share rows per recipient.
- **API and events:** Share routes; exam routes.
- **UI:** Family share manager.
- **Repo placement:** Results; Settings -> Sharing.
- **Dependencies:** ARE-174, ARE-497, ARE-585.
- **Acceptance:**
  - [ ] Scope enforcement (handler test).
  - [ ] Learner-only initiation (code review check).
- **Test plan:** Handler; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-691 Family view content rules

- **Parent / sub-features:** ARE-690.
- **What it does:** the family view renders per-recipient scope with a fixed, simple layout: exam title, date, score, band (where defined), and trend context where shared.
- **Rules and edge cases:**
  1. Trend context (improvement over time) is a separate scope toggle per recipient, stated.
  2. The view shows no question-level data and no annotations (ARE-660), enforced.
  3. The view labels itself as a shared view with the learner's name per SGN rules.
  4. The view renders in the recipient's locale choice where offered, defaulting to the learner's.
  5. The view states its update behavior: it reflects current values (ARE-621 regrade rules apply).
- **Data:** Share scope rows.
- **API and events:** Share routes.
- **UI:** Family view.
- **Repo placement:** Shared surfaces.
- **Dependencies:** ARE-621, ARE-624, ARE-660, ARE-690.
- **Acceptance:**
  - [ ] No question-level data (handler test).
  - [ ] Regrade reflection (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic view renders fully RTL.

### ARE-692 Family notifications

- **Parent / sub-features:** ARE-690.
- **What it does:** recipients can receive new-result notifications per their scope; the learner controls this per recipient.
- **Rules and edge cases:**
  1. Notifications are opt-in per recipient, default off.
  2. Notification content is minimal: exam title and that a result is available, never scores in the notification itself, stated.
  3. Recipients unsubscribe from the shared view without involving the learner; the learner sees the state.
  4. Delivery channels are the recipient's choice from the share's options.
  5. The learner gets a summary of notification states per recipient, not content read receipts.
- **Data:** Notification prefs per recipient.
- **API and events:** Share routes; notification routes.
- **UI:** Family notification controls.
- **Repo placement:** Settings -> Sharing; shared surfaces.
- **Dependencies:** ARE-426, ARE-690, NCH-001.
- **Acceptance:**
  - [ ] Score-free notifications (copy check).
  - [ ] Recipient unsubscribe (handler test).
- **Test plan:** Copy check; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Notifications localize per recipient locale.

### ARE-693 Revocation and expiry

- **Parent / sub-features:** ARE-690.
- **What it does:** the learner revokes family shares per recipient instantly; shares can carry expiry dates set at creation.
- **Rules and edge cases:**
  1. Revocation is immediate; the recipient's link stops working with a neutral expired-view page.
  2. Expiry dates state at creation and in the share manager; expired shares list separately for a documented period.
  3. Revocation and expiry never notify the recipient with blame framing; the expired page is neutral, documented.
  4. The share manager shows last-access aggregates (count only) per recipient where the platform records them, labeled as approximate.
  5. The docs state revocation cannot retrieve screenshots or copies the recipient made.
- **Data:** Share state rows.
- **API and events:** Share routes.
- **UI:** Share manager.
- **Repo placement:** Settings -> Sharing.
- **Dependencies:** ARE-690, DLG-002.
- **Acceptance:**
  - [ ] Immediate revocation (handler test).
  - [ ] Neutral expired page (copy check).
- **Test plan:** Handler; copy check.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-694 Workspace visibility of family shares

- **Parent / sub-features:** ARE-690.
- **What it does:** workspaces see that a result was shared externally as a count event only; recipient identity and content never reach the workspace.
- **Rules and edge cases:**
  1. The count event logs for workspace audit (ARE-170) without recipient data.
  2. Workspaces can restrict external sharing of their exam results via policy; restrictions state to the learner before sharing.
  3. Restricted results explain the policy in the share flow, never silently fail.
  4. The learner's own export (ARE-476) is unaffected by share restrictions, stated.
  5. The model documents the balance: workspace policy on shares, learner ownership of exports.
- **Data:** Count events.
- **API and events:** Share routes; workspace routes.
- **UI:** Share flow policy notices.
- **Repo placement:** Settings -> Sharing; workspaces.
- **Dependencies:** ARE-170, ARE-476, ARE-690.
- **Acceptance:**
  - [ ] Count-only logging (handler test).
  - [ ] Policy notice rendering (UI test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-695 Family share audit for the learner

- **Parent / sub-features:** ARE-690.
- **What it does:** the learner reviews all family shares in one audit surface: recipients, scopes, states, and creation dates, with bulk revoke.
- **Rules and edge cases:**
  1. The audit lists every share with its scope in plain words.
  2. Bulk revoke confirms with the recipient count (DLG rules).
  3. The surface links to the sharing settings and to the privacy statement (CNT-005 pattern).
  4. The audit states what it cannot show (recipient-side copies), plainly.
  5. The audit exports for the learner's records.
- **Data:** Share rows.
- **API and events:** Share routes.
- **UI:** Share audit surface.
- **Repo placement:** Settings -> Sharing.
- **Dependencies:** ARE-690, ARE-693, DLG-002.
- **Acceptance:**
  - [ ] Bulk revoke with counts (UI test).
  - [ ] Scope honesty (copy check).
- **Test plan:** UI; copy check.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

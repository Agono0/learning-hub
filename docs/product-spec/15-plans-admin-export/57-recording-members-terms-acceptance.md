# 15.57 Recording members' terms acceptance

Header: repo read at branch head `1c3903ce` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the record that a workspace's members agreed to the workspace's own terms when the owner requires it: who accepted what, when, and what the text was. The data-processing agreement is `27-data-processing-agreement.md` (DPA-001's family), a different instrument between us and the owner; the owner compliance checklist is `32-owner-compliance-checklist.md`; invitations are `14-invitations-and-joining.md` (INV-001's family).

Read in the tree before writing:

- DPA-001's family owns our agreement with the owner; this file's terms are the owner's own document for their members, and the app is the record-keeper, never the author and never the enforcer of the text's content.
- INV-001's invitation flow is where acceptance happens; this file adds the gate and the record to that flow without changing what an invitation is.
- AUD-001's audit view carries the administrative side: who set the terms, who changed them, never the members' individual acceptances, which live in their own record.

### TOU-001 An owner can require members to accept the workspace's own terms at joining, and the acceptance is recorded with the text's version

- **Parent / sub-features:** root of 15.57. Children TOU-002 (changing the terms), TOU-003 (what the record can and cannot answer).
- **What it does:** The owner can attach a terms text to the workspace; new members must accept it to join, and each acceptance is recorded with the member, the time and the version of the text they saw.
- **Rules and edge cases:**
  - 1. The terms are the owner's own text, pasted or uploaded, with a stated length bound and a version stamp the app assigns, because we are the record-keeper, not the author: the app never supplies, reviews or improves the text.
  - 2. Acceptance happens inside the invitation flow (INV-001's family): the terms are shown in full before the join completes, the accept action is explicit, and there is no pre-ticked anything, because a buried consent is a consent that will not survive its first dispute.
  - 3. Each acceptance records the member, the time with its timezone, the version stamp and the invitation it rode, because "they agreed" without "to which text" answers nothing (the same who-what-when discipline as every record in this folder).
  - 4. Declining the terms declines the invitation, stated plainly before the choice, because a terms gate with a silent third option is a gate that leaks.
  - 5. A workspace without terms set has no gate and no empty record: the feature is invisible until the owner writes terms, per the no-nagging discipline of PON-003's family.
  - 6. A test joins with terms set and asserts the gate, the record and its version stamp.
  - 7. A test declines and asserts the invitation declines with the stated note.
  - 8. A test asserts no gate exists when terms are unset.
- **Data:** `workspace_terms (workspace_id, version, text, set_by, set_at)` and `term_acceptances (member_id, version, accepted_at, invitation_id)` (`new` tables), migration number placeholder.
- **API and events:** the invitation accept path. Events `member.terms_accepted`, `member.terms_declined`.
- **UI:** the terms editor in workspace settings and the acceptance step in the join flow.
- **Repo placement:** core `packages/core/src/workspaces/terms.ts` (`new`), tests (`new`).
- **Dependencies:** INV-001, DPA-001, AUD-001.
- **Acceptance:**
  - [ ] Owner-authored text with an app version stamp.
  - [ ] Full text before an explicit accept.
  - [ ] The record carries member, time, version, invitation.
  - [ ] Declining declines the invitation.
- **Test plan:** a gate test; a record test; a decline test.
- **Sources:** our design.
- **Baseline:** `[ ]` no terms gate or record exists.
- **Arabic and RTL:** The terms render in their own direction; the accept action is translated.

### TOU-002 Changing the terms versions the text and re-asks only as the owner chooses, with the choice stated

- **Parent / sub-features:** TOU-001. Children TOU-002.1 (the re-acceptance choices), TOU-002.2 (what re-acceptance looks like).
- **What it does:** Editing the terms creates a new version; the owner chooses per change whether existing members must re-accept, and that choice is recorded with the version.
- **Rules and edge cases:**
  - 1. Every edit is a new version, never a quiet replacement, per the same document discipline as INR-002's byte-identical sends, because the record of who accepted what is only as good as the immutability of "what."
  - 2. The re-acceptance choice is per change and stated at save: new members only, or all members re-accept by a stated date, because a typo fix and a new arbitration clause are not the same event, and the owner is the one who knows which this is.
  - 3. When re-acceptance is required, members see the new text at next sign-in with the deadline, and a member who has not accepted by the date loses access until they do, with the state named, because a re-acceptance with no consequence is a newsletter.
  - 4. The version's record carries the choice, the deadline and the setter, and the audit view shows them, because "who decided everyone had to re-agree" is a governance question with a date.
  - 5. Re-acceptance is never bundled with anything else at sign-in: the terms screen is alone, per the no-buried-consent rule of TOU-001, because consent sandwiched between feature announcements is how "agree" stops meaning anything.
  - 6. A test edits terms and asserts the new version and the recorded choice.
  - 7. A test requires re-acceptance and asserts the gate, the deadline and the lockout state.
  - 8. A test asserts the re-acceptance screen stands alone.
- **Data:** the version and acceptance tables (TOU-001) plus `workspace_terms.reaccept_required, workspace_terms.reaccept_by` (`new` columns), migration number placeholder.
- **API and events:** the terms write path. Events `terms.version_created`.
- **UI:** the version choice at save and the member's re-acceptance screen.
- **Repo placement:** core `packages/core/src/workspaces/terms.ts` (`new`), tests (`new`).
- **Dependencies:** TOU-001, INR-002, AUD-001.
- **Acceptance:**
  - [ ] Edits are new versions, never replacements.
  - [ ] The re-acceptance choice is stated and recorded.
  - [ ] Deadlines have a named consequence.
  - [ ] The screen stands alone.
- **Test plan:** a version test; a re-acceptance test; a standalone test.
- **Sources:** our design.
- **Baseline:** `[ ]` no versioning exists.
- **Arabic and RTL:** The choice labels are translated.

### TOU-003 The acceptance record answers "who accepted which version" and exports for the owner, and it never pretends to be legal advice

- **Parent / sub-features:** TOU-001. Children TOU-003.1 (the record's answers), TOU-003.2 (the honesty note).
- **What it does:** The owner can list acceptances by version and export the record; the settings screen states plainly that the record is evidence of a click on a text, and the text's enforceability is the owner's question, not the app's.
- **Rules and edge cases:**
  - 1. The record lists, per member, every version they accepted with times, and per version, every member who accepted it, because disputes ask the question from both directions.
  - 2. The record exports in the documented formats (XAR-002's readable-files rule) with the version text attached, because an export of timestamps without the text they point at is a puzzle, not evidence.
  - 3. The settings screen states once, in plain words, that the app records that an acceptance happened and says nothing about whether the terms bind, per the honesty discipline of 32's checklist, because a compliance-shaped feature that implies legal force sells false comfort.
  - 4. Members who joined before terms existed are listed as not-covered with their join dates, never backfilled, because a retroactive acceptance is a fabricated record, the one thing a record-keeper must never produce.
  - 5. A deactivated or removed member's acceptances stay in the record with their state marked (DAC-001's and ADM-002's families), because the record's job is history, and departed members' history is exactly what disputes ask about.
  - 6. A test exports and asserts the record, the version texts and the not-covered list.
  - 7. A test asserts pre-terms members are never backfilled.
  - 8. A test asserts departed members' rows persist with their marks.
- **Data:** the acceptance tables (TOU-001).
- **API and events:** the record read path and the export job (XAR-003's family). No new events.
- **UI:** the record view with its per-version and per-member lenses and the honesty note.
- **Repo placement:** core `packages/core/src/workspaces/terms.ts` (`new`), tests (`new`).
- **Dependencies:** TOU-001, XAR-002, XAR-003, DAC-001, ADM-002.
- **Acceptance:**
  - [ ] Both lenses: per member and per version.
  - [ ] Exports carry the version texts.
  - [ ] The not-legal-advice note is on the screen.
  - [ ] No backfilling, ever.
- **Test plan:** an export test; a no-backfill test; a persistence test.
- **Sources:** our design.
- **Baseline:** `[ ]` no acceptance record exists.
- **Arabic and RTL:** The note and the list labels are translated.

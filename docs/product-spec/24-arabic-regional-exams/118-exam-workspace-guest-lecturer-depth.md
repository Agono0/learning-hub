# 24.118 Exam workspace guest lecturer depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-816+). Anchors: workspace roles ARE-540, authoring ARE-216, grading ARE-360, announcements ARE-738.

### ARE-816 Guest role scope

- **Parent / sub-features:** ARE-540.
- **What it does:** a workspace can invite a guest lecturer: a time-bounded role that can author exams and post announcements but never manages members or settings.
- **Rules and edge cases:**
  1. The guest role can: author and edit their own exams, post announcements (ARE-738), and view attempt counts on their own exams; nothing else.
  2. Guests cannot: manage members, change workspace settings, see learner-level results of others' exams, or export workspace data, enforced.
  3. The role has an expiry date set at invitation; the invite states it plainly.
  4. The member list shows guests with a guest label and their expiry, tested.
  5. The role definition lists in the workspace help with exact capabilities.
- **Data:** Guest role rows with expiry.
- **API and events:** Workspace routes.
- **UI:** Invite flow; member list.
- **Repo placement:** Workspace settings; member list.
- **Dependencies:** ARE-540, ARE-738.
- **Acceptance:**
  - [ ] Capability boundaries (unit tests).
  - [ ] Member list labeling (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Role labels and invite text localize.

### ARE-817 Guest invitation flow

- **Parent / sub-features:** ARE-816.
- **What it does:** workspace admins invite guests by the standard invite channel; the invitation names the role, scope and expiry before acceptance.
- **Rules and edge cases:**
  1. The invite names the role, what the guest can do, and the expiry date, tested.
  2. Accepting requires the invitee to see the capability list, tested.
  3. The inviter picks the expiry at invite time with a documented maximum duration, tested.
  4. Invites revoke cleanly before acceptance; the invitee sees a clear revoked state, tested.
  5. The invite log records inviter, invitee handle, role and expiry for the workspace (ARE-540 log rules).
- **Data:** Invite rows.
- **API and events:** Workspace routes.
- **UI:** Invite screens.
- **Repo placement:** Workspace settings.
- **Dependencies:** ARE-540, ARE-816.
- **Acceptance:**
  - [ ] Invite content (UI test).
  - [ ] Revocation (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Invite strings localize; dates follow locale formats.

### ARE-818 Guest authoring boundaries

- **Parent / sub-features:** ARE-816.
- **What it does:** guest-authored exams behave like any workspace exam for learners; ownership marks clearly and editing rights stay with the guest and admins.
- **Rules and edge cases:**
  1. Guest exams show the guest's name as author in the workspace exam list, tested.
  2. The guest edits only their own exams; admins can edit or retire any exam per the workspace rules, documented.
  3. Publishing a guest exam follows the same validation and versioning rules as any exam (ARE-378), enforced.
  4. The guest cannot publish to other workspaces or export questions out of the workspace (ARE-417 export rules respect role), enforced.
  5. When the guest role expires, their exams stay with the workspace and show the guest as past author, tested.
- **Data:** Exam ownership rows.
- **API and events:** Exam routes.
- **UI:** Exam list; editor.
- **Repo placement:** Workspace; exam editor.
- **Dependencies:** ARE-378, ARE-417, ARE-816.
- **Acceptance:**
  - [ ] Edit boundaries (unit tests).
  - [ ] Post-expiry display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Author labels localize.

### ARE-819 Guest grading visibility

- **Parent / sub-features:** ARE-816.
- **What it does:** guests grade their own exams' attempts; they see class aggregates on their exams but never the wider workspace's learner data.
- **Rules and edge cases:**
  1. The grading queue for a guest shows attempts on their own exams only, enforced.
  2. Aggregates on their own exams follow the stats rules (ARE-585); small-class honesty lines apply.
  3. Guests cannot open learner profiles, message learners, or see other exams' results, enforced.
  4. Grading actions by a guest log with their role label (ARE-360 log rules).
  5. Learners see the grader's display name as usual; the guest label does not show to learners, documented.
- **Data:** Existing attempt rows, role-scoped.
- **API and events:** Exam routes.
- **UI:** Grading queue.
- **Repo placement:** Teacher board (guest scope).
- **Dependencies:** ARE-360, ARE-585, ARE-816.
- **Acceptance:**
  - [ ] Scope enforcement (unit tests).
  - [ ] Log labeling (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Queue labels localize.

### ARE-820 Guest expiry and offboarding

- **Parent / sub-features:** ARE-816.
- **What it does:** at expiry the guest loses access automatically; the workspace sees what happens to their exams and grading queue items.
- **Rules and edge cases:**
  1. At expiry the guest's sessions end and the role converts to past-guest; they keep no access, enforced.
  2. Open grading queue items on their exams flag to the admins with counts, tested.
  3. The member list shows past guests for a documented period with their contribution summary, then archives.
  4. Admins can extend the expiry before it lapses; extensions log, documented.
  5. Offboarding never deletes guest-authored content; ownership transfers to the workspace, stated.
- **Data:** Role rows; queue flags.
- **API and events:** Workspace routes.
- **UI:** Member list; admin notices.
- **Repo placement:** Workspace settings; teacher board.
- **Dependencies:** ARE-816, ARE-818, ARE-819.
- **Acceptance:**
  - [ ] Automatic expiry (unit test).
  - [ ] Queue flagging (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Notice text localizes.

### ARE-821 Guest announcements labeling

- **Parent / sub-features:** ARE-816.
- **What it does:** announcements posted by guests label as such for learners; the label builds honest expectations about who speaks.
- **Rules and edge cases:**
  1. Announcements from a guest show a guest lecturer label beside the author name (ARE-738 display rules), tested.
  2. The label disappears from past announcements when the role expires; author name remains, tested.
  3. Guests cannot pin announcements workspace-wide; pinning stays an admin capability, enforced.
  4. The digest (ARE-780) includes guest announcements with the same label, tested.
  5. The docs explain the label to learners in one line in help.
- **Data:** Announcement rows with role label.
- **API and events:** Workspace routes.
- **UI:** Announcement surfaces.
- **Repo placement:** Workspace home; digest.
- **Dependencies:** ARE-738, ARE-780, ARE-816.
- **Acceptance:**
  - [ ] Label rendering (UI tests).
  - [ ] Pin restriction (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label text localizes.

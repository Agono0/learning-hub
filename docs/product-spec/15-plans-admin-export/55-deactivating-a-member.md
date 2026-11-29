# 15.55 Deactivating a member

Header: repo read at branch head `d24e5a05` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the reversible middle state between member and ex-member: access off, data and history kept, return possible. Removing a member is ADM-002's family (with its transfer-or-archive rule); SSO-driven deprovisioning is `29-single-sign-on-for-a-workspace.md`; suspension of a whole workspace is `19-suspension-and-legal-hold.md`.

Read in the tree before writing:

- ADM-002's family owns removal, which is permanent-shaped: content transfers or archives by explicit choice. Deactivation is the choice for "on leave," "contract paused," "let them back later," and this file keeps the two one menu apart with their consequences named.
- The audit view (AUD-001) records both directions with actor and time, per every admin action's discipline.
- A deactivated member is not a seat freed silently: the plan counts members (02's file), and this file states what deactivation does to the count.

### DAC-001 An owner can deactivate a member: sign-in stops, data stays, and the state is named everywhere

- **Parent / sub-features:** root of 15.55. Children DAC-002 (what the member and the workspace see), DAC-003 (the seat and the bill).
- **What it does:** The owner deactivates a member from the member list; the member can no longer sign in or be reached inside the workspace, while their content, history and membership record stay exactly as they were.
- **Rules and edge cases:**
  - 1. Deactivation stops access and only access: every session ends (DVC-003's family power, applied to one member), invitations and mentions stop reaching them, and nothing they made is moved, hidden or deleted, because deactivation is a door closing, not a truck leaving.
  - 2. The member list shows the state plainly with its date, and the member's byline on existing content stays readable, marked as deactivated, because history with erased names is history rewritten (contrast ADM-002's removal, which is the other choice).
  - 3. Deactivation is owner-only, writes the audit view with actor, time and the stated reason field (free text, optional), because "who turned off access and when" is the first question every workplace asks later.
  - 4. The action confirms with the consequences named: access ends now, data stays, reactivation restores, removal is a different button, because the irreversible-looking button and the reversible one must never share a face.
  - 5. A deactivated member's own data request rights (17's file) survive: they can still ask for their data through the stated channel, because losing access to the app is not losing rights to one's data.
  - 6. A test deactivates and asserts access ends, content is untouched and the byline carries the mark.
  - 7. A test asserts the audit entry with actor and time.
  - 8. A test asserts the data-request channel still answers.
- **Data:** `members.deactivated_at, members.deactivated_by, members.deactivation_reason` (`new` columns, nullable), migration number placeholder.
- **API and events:** the member write path. Events `member.deactivated`.
- **UI:** the member list's state column and the deactivation confirm.
- **Repo placement:** core `packages/core/src/admin/members.ts` (`existing`), tests (`new`).
- **Dependencies:** ADM-002, DVC-003, AUD-001.
- **Acceptance:**
  - [ ] Access ends; content and history stay.
  - [ ] Bylines stay readable with the mark.
  - [ ] Audited with an optional stated reason.
  - [ ] The confirm names all four consequences.
- **Test plan:** an access test; a byline test; an audit test.
- **Sources:** our design.
- **Baseline:** `[ ]` no deactivation exists; removal (ADM-002's family) is the only exit.
- **Arabic and RTL:** The state and the confirm are translated.

### DAC-002 The member is told their access ended, once, in plain words, and the workspace sees the state without a scene

- **Parent / sub-features:** DAC-001. Children DAC-002.1 (the notice), DAC-002.2 (the quiet).
- **What it does:** The deactivated member gets one plain message that their access to the named workspace ended and who to ask; the workspace sees the state only where it matters, with no announcement.
- **Rules and edge cases:**
  - 1. The message goes to the member's sign-in address, states the workspace's name, that access ended, and that their data rights survive with the stated channel (17's file), and it never names the reason or the actor, because that letter belongs to the workplace, not to our mail.
  - 2. The message sends once per deactivation through the ordinary mail path (MLG-001's family states apply), because a membership change is a fact to state once, not a campaign.
  - 3. Inside the workspace there is no banner and no announcement: members see the state only where it matters (a greyed mention, a marked byline, the member list for owners), per ANC-001's discipline that announcements are deliberate, because a departure made into a broadcast is a humiliation feature.
  - 4. Content the member owned keeps its shared state: shared pages stay shared, published sites stay published, and their ongoing behavior is the owner's to change through each surface's own rules, because a deactivation that unpublished a site would be a removal in disguise.
  - 5. A test deactivates and asserts the one plain message and its contents.
  - 6. A test asserts no announcement surfaces and shared content is untouched.
- **Data:** the mail state columns follow MLG-001's family pattern (`new` columns on the member row), migration number placeholder.
- **API and events:** the member write path and the mail path. Events covered by `member.deactivated`.
- **UI:** the greyed mention and the marked byline.
- **Repo placement:** core `packages/core/src/admin/members.ts` (`existing`), mail templates (`new`), tests (`new`).
- **Dependencies:** DAC-001, MLG-001, ANC-001.
- **Acceptance:**
  - [ ] One plain message, no reason, no actor.
  - [ ] Data rights named with their channel.
  - [ ] No in-workspace announcement.
  - [ ] Shared content is untouched.
- **Test plan:** a message test; a quiet test.
- **Sources:** our design.
- **Baseline:** `[ ]` no deactivation notice exists.
- **Arabic and RTL:** The message is translated.

### DAC-003 Reactivation restores the member as they were, and the seat count states what deactivation does to it

- **Parent / sub-features:** DAC-001. Children DAC-003.1 (the return), DAC-003.2 (the count).
- **What it does:** The owner can reactivate a deactivated member, restoring their sign-in and their place exactly; the plan's member count states whether deactivated members count, in one written rule.
- **Rules and edge cases:**
  - 1. Reactivation restores the member's access, roles and ownership exactly as they were, because the record was never touched (DAC-001 rule 1) and there is nothing to rebuild; the member signs in and is home.
  - 2. Reactivation writes the audit view like the deactivation, and the member gets the same style of single plain message, because a door reopening is a fact to state once, too.
  - 3. The plan's member count (02's file) states one rule in writing: whether a deactivated member counts against the seat limit, and the member list's count and the billing screen agree with that rule to the digit, because a seat rule that differs between two screens is a billing dispute with our name on it.
  - 4. Invitations to a deactivated member's address are refused with a stated note pointing at reactivation, because an invite that silently reactivates skips the owner's choice and the audit trail.
  - 5. A member deactivated for longer than a stated period shows a gentle marker on the member list, with the date, because a long-deactivated row is a removal decision nobody has made yet (ADM-002's family is the path when the answer is no).
  - 6. A test reactivates and asserts the exact restoration and the audit entries both ways.
  - 7. A test asserts the count rule is stated and both screens agree.
  - 8. A test invites a deactivated address and asserts the refusal.
- **Data:** the deactivation columns (DAC-001); no new tables.
- **API and events:** the member write path. Events `member.reactivated`.
- **UI:** the reactivate action, the count rule note, the long-deactivated marker.
- **Repo placement:** core `packages/core/src/admin/members.ts` (`existing`), tests (`new`).
- **Dependencies:** DAC-001, ADM-002, AUD-001.
- **Acceptance:**
  - [ ] Reactivation restores exactly.
  - [ ] Both directions are audited and messaged.
  - [ ] One written seat rule, both screens agreeing.
  - [ ] Invites to deactivated addresses are refused with the note.
- **Test plan:** a restore test; a count test; an invite test.
- **Sources:** our design.
- **Baseline:** `[ ]` no reactivation path exists.
- **Arabic and RTL:** The actions and notes are translated.

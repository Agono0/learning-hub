# 11.101 Settings copied to a new workspace

A person starts a second workspace and wants the first one's setup. These entries say what a copy carries.

### PRM-1050 A template copies settings and never people

- **Parent / sub-features:** children PRM-1051 (copy), PRM-1056 (record), PRM-1059 (limits)
- **What it does:** A new workspace can be created from an existing workspace's settings, and no member, guest, item, or grant is copied.
- **Rules and edge cases:**
  - 1. The copy carries roles and their permissions, folder structure and names, approval rules, notice settings, and the shared device policy default.
  - 2. It carries no member, no guest, no item, no comment, and no grant.
  - 3. A test asserts that a copied workspace has one member, which is its creator.
  - 4. The copy carries the folder structure without the items, so a new workspace starts organized and empty.
  - 5. The copy names the source workspace on the new workspace's settings screen, so the origin is visible.
  - 6. A source workspace that has been merged or removed cannot be a template, with a stated line (PRM-1040).
  - 7. The limits say that a copy is a starting point and the two workspaces are separate from then on.
- **Data:** the template source on the new workspace.
- **API and events:** the workspace created from template event.
- **UI:** The template choice at creation.
- **Repo placement:** `packages/core/src/permissions/template.ts` (new).
- **Dependencies:** PRM-010, PRM-430, PRM-1051.
- **Acceptance:**
  - [ ] Settings are copied.
  - [ ] People and items are not.
  - [ ] The one member test exists.
  - [ ] Folders copy without items.
  - [ ] The source is named.
  - [ ] A removed source is refused.
  - [ ] The starting point limit is stated.
- **Test plan:** a copy test, a member count test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/permissions/index.ts` has no template model.
- **Arabic and RTL:** The screen is Arabic.

### PRM-1051 A role that cannot be copied

- **Parent / sub-features:** parent PRM-1050
- **What it does:** The owner role is not copied as a role definition, since the owner role is fixed, and a custom role that names the owner's powers is refused.
- **Rules and edge cases:**
  - 1. The owner role is fixed in every workspace and is not part of a copy (PRM-1005).
  - 2. A source custom role that includes the transfer or delete power is refused at copy time with a stated line, since those powers are the owner's alone.
  - 3. A test asserts that a role naming the delete power is refused.
  - 4. Every other custom role copies with its permissions unchanged.
  - 5. A copied role keeps its name and its description, and its id is new.
  - 6. A role name that collides with the target's fixed role names is renamed with a stated suffix.
  - 7. The limits say that a copy can fail on one role, and the screen names it rather than copying something weaker.
- **Data:** none new.
- **API and events:** none.
- **UI:** The refusal.
- **Repo placement:** `packages/core/src/permissions/template.ts` (new).
- **Dependencies:** PRM-1050, PRM-1005, PRM-430.
- **Acceptance:**
  - [ ] The owner role is not copied.
  - [ ] A power naming role is refused.
  - [ ] The refusal test exists.
  - [ ] Other roles copy.
  - [ ] Ids are new and names kept.
  - [ ] A collision is renamed.
  - [ ] The fail on one limit is stated.
- **Test plan:** a refusal test, a collision test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The refusal is Arabic.

### PRM-1052 A template that carries a notice setting

- **Parent / sub-features:** parent PRM-1050
- **What it does:** The copy carries the workspace's notice settings, and it does not carry any person's own mute.
- **Rules and edge cases:**
  - 1. The workspace's notice defaults copy, such as which events send a notice.
  - 2. A person's per workspace mute does not copy, since it belongs to a person and a workspace (PRM-998).
  - 3. A test asserts that a mute does not copy.
  - 4. The digest time copies as a workspace default, and each member can change it for themselves.
  - 5. The copy screen shows the notice defaults, so a creator sees what they will get.
  - 6. A source workspace with notices turned off entirely copies that state.
  - 7. The limits say that a copy can start a workspace quietly, and the creator sees the state before creating.
- **Data:** none new.
- **API and events:** none.
- **UI:** The notice section of the copy screen.
- **Repo placement:** `packages/core/src/permissions/template.ts` (new).
- **Dependencies:** PRM-1050, PRM-998, PRM-520.
- **Acceptance:**
  - [ ] Defaults copy.
  - [ ] A mute does not copy.
  - [ ] The mute test exists.
  - [ ] The digest time copies.
  - [ ] The defaults are shown.
  - [ ] A fully off source copies.
  - [ ] The quiet start limit is stated.
- **Test plan:** a defaults test, a mute test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The section is Arabic.

### PRM-1053 A template that carries a folder tree

- **Parent / sub-features:** parent PRM-1050
- **What it does:** The copy creates the folder tree with names and nesting and no grants, and every new folder is readable by the workspace's members by default.
- **Rules and edge cases:**
  - 1. The tree copies with its names, nesting, and order.
  - 2. No folder grant copies, since a grant names people who are not there.
  - 3. A test asserts that a copied folder has no grant rows.
  - 4. Each copied folder starts with the workspace's default folder grant, which is members read.
  - 5. A folder whose name is empty in the source is named Untitled with a number, since an empty name is not allowed (PRM-987).
  - 6. The copy screen shows the folder count before creating.
  - 7. The limits say that a copied folder tree is a shape and not a security design, and the creator sets the grants.
- **Data:** none new.
- **API and events:** none.
- **UI:** The folder count on the screen.
- **Repo placement:** `packages/core/src/permissions/template.ts` (new).
- **Dependencies:** PRM-1050, PRM-987, PRM-050.
- **Acceptance:**
  - [ ] Names, nesting and order copy.
  - [ ] No grants copy.
  - [ ] The no grant test exists.
  - [ ] Default grants apply.
  - [ ] Empty names are replaced.
  - [ ] The count is shown.
  - [ ] The shape limit is stated.
- **Test plan:** a tree test, a grant test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The count uses Arabic digits.

### PRM-1054 A template used by a person who cannot read it

- **Parent / sub-features:** parent PRM-1050
- **What it does:** A person can use a template only from a workspace they can read, and the copy shows only the settings their grants allow them to see.
- **Rules and edge cases:**
  - 1. The template list offers workspaces where the person holds the member management grant, since settings are administrative.
  - 2. A person without that grant sees no template list and can create an empty workspace.
  - 3. A test asserts that a person without the grant sees no templates.
  - 4. The copy does not reveal a folder name from a workspace the person cannot read, since they cannot be in the list.
  - 5. A guest cannot use a template, since a guest holds no workspace role (PRM-800).
  - 6. The refusal names the grant that is missing (PRM-040).
  - 7. The limits say that a template is administrative data, and the grant is the gate.
- **Data:** none new.
- **API and events:** none.
- **UI:** The template list.
- **Repo placement:** `packages/core/src/permissions/template.ts` (new).
- **Dependencies:** PRM-1050, PRM-410, PRM-800.
- **Acceptance:**
  - [ ] The grant is required.
  - [ ] A person without it sees nothing.
  - [ ] The grant test exists.
  - [ ] No unreadable name appears.
  - [ ] Guests are excluded.
  - [ ] The refusal names the grant.
  - [ ] The administrative data limit is stated.
- **Test plan:** a grant test, a guest test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The list is Arabic.

### PRM-1055 A template that changes after the copy

- **Parent / sub-features:** parent PRM-1050
- **What it does:** A copy is a snapshot, and a later change to the source does not reach the new workspace.
- **Rules and edge cases:**
  - 1. The copy records the source's settings at the copy time, and no link remains.
  - 2. A change to the source afterwards changes nothing in the copy.
  - 3. A test asserts that a source change does not reach the copy.
  - 4. The new workspace's settings screen says when it was copied and from where, so a person knows it may be stale.
  - 5. The product offers no sync between a template and its copy, since a workspace's settings are its own.
  - 6. A person can copy the same source twice and get two independent workspaces.
  - 7. The limits say that a copy is a moment and not a subscription, and the line on the settings screen is why.
- **Data:** the copy time and source id.
- **API and events:** none.
- **UI:** The settings screen line.
- **Repo placement:** `packages/core/src/permissions/template.ts` (new).
- **Dependencies:** PRM-1050, PRM-1053, PRM-430.
- **Acceptance:**
  - [ ] The snapshot is recorded.
  - [ ] A later change does not reach it.
  - [ ] The snapshot test exists.
  - [ ] The line appears on settings.
  - [ ] No sync exists.
  - [ ] Two copies are independent.
  - [ ] The moment limit is stated.
- **Test plan:** a snapshot test, a line test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The line is Arabic.

### PRM-1056 The record of a copy

- **Parent / sub-features:** parent PRM-1050
- **What it does:** The record keeps the source, the creator, the time, and what was copied, and the new workspace's admins can read it.
- **Rules and edge cases:**
  - 1. The record has the source id and name, the creator, the time, the role count, and the folder count.
  - 2. The new workspace's admins read it, and the creator reads it.
  - 3. A test asserts that the record names the source after the source is removed.
  - 4. The audit log gets one line in the new workspace and none in the source, since the source changed nothing (PRM-460).
  - 5. The record is removed with the new workspace.
  - 6. The record holds no folder names, only counts, so a removed source's names do not linger.
  - 7. The limits say that the record tells a reviewer where a workspace's shape came from, and the counts are enough for that.
- **Data:** the copy record.
- **API and events:** none.
- **UI:** The record view.
- **Repo placement:** `packages/core/src/permissions/template.ts` (new).
- **Dependencies:** PRM-1050, PRM-460, PRM-1055.
- **Acceptance:**
  - [ ] Five facts are recorded.
  - [ ] Two audiences can read it.
  - [ ] The source name test exists.
  - [ ] One audit line appears.
  - [ ] Removal follows the workspace.
  - [ ] No folder names are stored.
  - [ ] The reviewer limit is stated.
- **Test plan:** a record test, an audit test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The view is Arabic.

### PRM-1057 A template for a workspace with a paid plan

- **Parent / sub-features:** parent PRM-1050
- **What it does:** The copy does not carry a plan, a payment method, or a billing history, and the new workspace starts on the free plan.
- **Rules and edge cases:**
  - 1. The plan and the payment method do not copy, since a method belongs to an account and not a workspace (PRM-1003).
  - 2. The new workspace starts free and shows what the free plan allows.
  - 3. A test asserts that no payment method is attached after a copy.
  - 4. A setting that only a paid plan offers is copied as a value and shown as inactive with a stated line.
  - 5. The creator sees the plan state on the copy screen before creating.
  - 6. An unpaid balance in the source does not follow the creator, since it belongs to the source's owner.
  - 7. The limits say that a copy can start a workspace that needs an upgrade to match its settings, and the screen says which settings.
- **Data:** none new.
- **API and events:** none.
- **UI:** The plan section.
- **Repo placement:** `packages/core/src/permissions/template.ts` (new).
- **Dependencies:** PRM-1050, PRM-1003, PRM-1010.
- **Acceptance:**
  - [ ] No plan or method copies.
  - [ ] The new workspace starts free.
  - [ ] The no method test exists.
  - [ ] Paid settings show as inactive.
  - [ ] The plan state is shown first.
  - [ ] No balance follows.
  - [ ] The upgrade limit is stated.
- **Test plan:** a plan test, an inactive test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The section is Arabic.

### PRM-1058 A copy that the creator cancels

- **Parent / sub-features:** parent PRM-1050
- **What it does:** A copy can be cancelled before the workspace exists, and a cancelled copy leaves nothing.
- **Rules and edge cases:**
  - 1. The copy runs in one step and takes seconds, so the cancel is offered only while it runs.
  - 2. A cancel removes the partial workspace and its folder tree.
  - 3. A test asserts that a cancelled copy leaves no workspace.
  - 4. A copy that finished cannot be cancelled, and the creator deletes the workspace instead (ENC-926).
  - 5. The cancel is recorded as a failed copy with the time.
  - 6. A cancelled copy does not count against the creator's workspace limit.
  - 7. The limits say that a copy is quick, and a cancel is a narrow window rather than a real review step.
- **Data:** none new.
- **API and events:** the copy cancelled event.
- **UI:** The cancel action.
- **Repo placement:** `packages/core/src/permissions/template.ts` (new).
- **Dependencies:** PRM-1050, ENC-926, PRM-1056.
- **Acceptance:**
  - [ ] The cancel is offered while it runs.
  - [ ] A partial workspace is removed.
  - [ ] The no workspace test exists.
  - [ ] A finished copy needs a delete.
  - [ ] The cancel is recorded.
  - [ ] No limit is consumed.
  - [ ] The narrow window limit is stated.
- **Test plan:** a cancel test, a limit test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The action is Arabic.

### PRM-1059 What a template cannot promise

- **Parent / sub-features:** parent PRM-1050
- **What it does:** The limits are stated, because a copy feels like a duplicate.
- **Rules and edge cases:**
  - 1. It cannot copy people, items, comments, grants, or vault content.
  - 2. It cannot copy the owner role or a role that names the owner's powers.
  - 3. It cannot stay linked to its source, and a later source change does not reach it.
  - 4. It cannot carry a plan, a payment method, or a balance.
  - 5. It cannot carry a person's own mute or their personal notice settings.
  - 6. It cannot reproduce a folder's security design, since a folder's grants name people.
  - 7. Nothing here weakens a permission check, and a conflict between a quick copy and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the template help.
- **Repo placement:** `packages/core/src/permissions/template.ts` (new).
- **Dependencies:** PRM-1050, PRM-1053, PRM-1057.
- **Acceptance:**
  - [ ] The people limit is stated.
  - [ ] The role limit is stated.
  - [ ] The no link limit is stated.
  - [ ] The billing limit is stated.
  - [ ] The personal settings limit is stated.
  - [ ] The grants limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.

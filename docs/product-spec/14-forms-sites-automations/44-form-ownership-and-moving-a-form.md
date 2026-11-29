# 14.44 Form ownership and moving a form

Header: repo read at branch head `4802f0b1` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns who a form belongs to and what happens when that changes: handing a form to another member, and moving one to another workspace. Forms are `02-form-builder-and-fields.md` (FFM-001's family); members and roles are area 15's `04-admin-and-workspace-controls.md` (ADX-001); copying a form inside the builder is FFM-008; removing a member's things is ADX-003's family.

Read in the tree before writing:

- A form's responses, settings, automations and published links travel with it; FOW-001 lists the cargo and FOW-002 states what never travels.
- Copying (FFM-008) already exists; moving is not copying, and the menu keeps them one gloss apart, per the same rule the card menus follow (RTD-002's family).
- ADX-003's removal flow names what happens to a departing member's pages; FOW-003 hands forms a place in that flow.

### FOW-001 An owner can hand a form to another member, with the cargo listed first

- **Parent / sub-features:** root of 14.44. Children FOW-002 (moving to another workspace), FOW-003 (the member-removal flow).
- **What it does:** The form's settings offer transfer; the owner names the receiving member; the confirm lists what travels: responses, settings, automations, published links and the draft state.
- **Rules and edge cases:**
  - 1. The receiver must be a member with a role that can own forms (PRM-005's family), and the confirm names them, because a form handed to the wrong colleague is a data event, not a typo.
  - 2. The cargo is stated: all responses with their history, the form's settings and languages, its automations, its published links and any in-flight drafts by respondents (21's file).
  - 3. The transfer is one transaction with an audit row (AUD-001) naming both members, because a half-moved form is a support ticket with teeth.
  - 4. The original owner keeps editor access unless they say otherwise on the confirm, because transferring ownership and leaving the room are two decisions.
  - 5. Published links are unchanged by the transfer, because a respondent's link must never notice an internal handover.
  - 6. A test transfers and asserts the cargo list, the audit row and the unchanged links.
  - 7. A test transfers to an ineligible member and asserts refusal with the role rule named.
  - 8. A test asserts the keep-editor choice both ways.
- **Data:** the form's owner field write; no new tables.
- **API and events:** `POST /api/forms/:id/transfer` (`new`). Events `form.transferred` with both member ids.
- **UI:** the transfer action with its cargo confirm.
- **Repo placement:** core `packages/core/src/forms/ownership.ts` (`new`), tests (`new`).
- **Dependencies:** FFM-001, ADX-001, PRM-005, AUD-001.
- **Acceptance:**
  - [ ] Eligible receivers only, named.
  - [ ] The cargo is listed before the act.
  - [ ] One transaction, one audit row.
  - [ ] Editor access is a separate stated choice.
  - [ ] Links never change.
- **Test plan:** a transfer test; an eligibility test; an access-choice test.
- **Sources:** our design.
- **Baseline:** `[ ]` no transfer exists.
- **Arabic and RTL:** The confirm is translated.

### FOW-002 Moving a form to another workspace carries responses or not, by the owner's stated choice

- **Parent / sub-features:** FOW-001. Children FOW-002.1 (the move), FOW-002.2 (what never crosses).
- **What it does:** The owner can move a form to a workspace they also administer; the confirm asks whether responses travel, states that automations and published links do not, and names the consequences.
- **Rules and edge cases:**
  - 1. The mover must administer both workspaces, because a form crossing a boundary the mover does not control on both sides is a data hand-off, not a move.
  - 2. Responses travel only if the owner ticks it; the default is structure only, because responses are about people, and moving them across workspaces is a choice that deserves its own tick.
  - 3. Published links do not survive the move: the public URL dies with the stated clean page, and the confirm says so, because a link that silently serves from another workspace is a trust leak.
  - 4. Automations do not cross: they reference workspace objects by id, and the moved form's settings list which automations were left behind, so the owner re-creates them knowingly.
  - 5. The move checks the target workspace's plan limits (ENT-001's family) before running, with the failing meter named, like any cross-workspace copy.
  - 6. The audit logs in both workspaces record the move, because a form that crosses a boundary owes both sides a line.
  - 7. A test moves with and without responses and asserts each outcome.
  - 8. A test asserts links die cleanly and automations are listed as left behind.
  - 9. A test moves into a limited plan and asserts the named refusal.
- **Data:** the form row's workspace field write; no new tables.
- **API and events:** `POST /api/forms/:id/move` (`new`). Events `form.moved` with both workspace ids.
- **UI:** the move confirm with its response tick and consequence list.
- **Repo placement:** core `packages/core/src/forms/ownership.ts` (`new`), tests (`new`).
- **Dependencies:** FOW-001, FFM-008, ENT-001, AUD-001.
- **Acceptance:**
  - [ ] Both-side administration required.
  - [ ] Responses travel only by explicit tick, default off.
  - [ ] Links die cleanly, stated.
  - [ ] Automations are left behind, listed.
  - [ ] Limits are checked first, meter named.
  - [ ] Both audit logs record it.
- **Test plan:** a both-ways move test; a link-death test; a limit test.
- **Sources:** our design.
- **Baseline:** `[ ]` no cross-workspace move exists.
- **Arabic and RTL:** The confirm is translated.

### FOW-003 When a member leaves, their forms get a named home, never a silent one

- **Parent / sub-features:** FOW-001. Children FOW-003.1 (the removal flow), FOW-003.2 (the orphan case).
- **What it does:** Removing a member (ADX-003's family) lists their owned forms and asks for each one's destination: transfer to a named member or close the form; nothing is deleted by default.
- **Rules and edge cases:**
  - 1. The removal flow lists the departing member's forms with their response counts, because deciding blind is how live forms get orphaned.
  - 2. Each form gets an explicit choice: transfer to a named member, following FOW-001, or close the form (FRS-008's family) with the member's departure noted as the reason.
  - 3. Deletion of a form is never the removal flow's default and requires the ordinary per-form delete with its own confirm, matching ADM-002's nothing-deleted-by-default rule.
  - 4. A form nobody chooses stays with the workspace in a closed state, listed for the remaining owners, because a closed form can be reopened and a deleted one cannot.
  - 5. The removal's audit row names each form's destination, so a later "where did the signup form go" has an answer with a date.
  - 6. A test removes a member with three forms and asserts the per-form choices and their audit trail.
  - 7. A test leaves a form unchosen and asserts the closed-and-listed outcome.
- **Data:** no new tables; the form's owner and state writes.
- **API and events:** part of the removal route (ADX-003's family). Events per FOW-001 and FRS-008.
- **UI:** the removal flow's form list.
- **Repo placement:** core `packages/core/src/forms/ownership.ts` (`new`), admin removal flow (exists, touched), tests (`new`).
- **Dependencies:** FOW-001, ADX-003, FRS-008.
- **Acceptance:**
  - [ ] The departing member's forms are listed with counts.
  - [ ] Each form gets an explicit destination.
  - [ ] Deletion is never the default.
  - [ ] Unchosen forms close and stay listed.
  - [ ] The audit row names every destination.
- **Test plan:** a removal test; an orphan test.
- **Sources:** our design; ADM-002's default rule was read in the lane file.
- **Baseline:** `[ ]` no form handling exists in the removal flow.
- **Arabic and RTL:** The flow is translated; form names keep their direction.

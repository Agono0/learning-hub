# 15.110 A deleted workspace's public face

Header: repo read at branch head `a050bb99` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns what the outside world sees when a workspace is being deleted: its published sites, its live forms, its join links. The delete itself is `04-admin-and-workspace-controls.md` (ADX-006); the suspension analogue is `19-suspension-and-legal-hold.md` (SUS-001), whose "public serving stops" rule this file follows; the not-found equivalence is PUB-022; the join link's death is `100-joining-by-a-shared-link.md` (JLN-001's family).

### DPF-001 Public surfaces stop when deletion starts, and a restore brings back exactly what went down

- **Parent / sub-features:** ADX-006's family. Children DPF-001.1 (the stop), DPF-001.2 (the restore).
- **What it does:** The moment an owner confirms the first delete step, the workspace's published sites, live forms and join links stop serving with the same not-found response an unpublished page gives, and a cancel during the grace period restores every surface to its prior visibility state, because collecting a respondent's answers into a workspace scheduled for deletion is a promise made to nobody.
- **Rules and edge cases:**
  - 1. The stop is immediate at step one, per SUS-001's public-serving rule applied to the stronger state; the delete confirm names this consequence in one line, since the owner is choosing it for strangers too.
  - 2. The response is the not-found shape, never a "this workspace is being deleted" page, per PUB-022's equivalence: a deletion banner would confirm the workspace existed, which is the exact leak the equivalence exists against.
  - 3. A submission already in flight when the stop lands is refused with the same not-found, and nothing is half-written, per FRS-004's atomic-submit rule.
  - 4. A cancel during grace restores each surface to its recorded prior state - the sites that were public are public again, the forms that were open are open - because a cancel that returns a different workspace than it took is a second, quieter deletion.
  - 5. A completed (post-grace) deletion serves not-found forever, and no surface, archive route or download link from that workspace resolves again, including IDO-001's family of unexpired export links.
  - 6. Join links die at step one like every other surface; JLN-001's landing page returns the same not-found, so a dying workspace cannot gain members.
- **Data:** each surface's prior visibility state is recorded at step one (`new` columns on the delete record), migration placeholder 127.
- **API and events:** none new; the stop and restore ride the delete flow's events.
- **UI:** the delete confirm's consequence line; nothing public.
- **Repo placement:** the delete flow (`edit`), the public route's workspace-state check (`edit`), tests (`new`).
- **Dependencies:** ADX-006; SUS-001; PUB-022; FRS-004; JLN-001's family; IDO-001's family.
- **Acceptance:**
  - [ ] Step one stops every public surface with the not-found shape.
  - [ ] A cancel restores each surface to its prior state.
  - [ ] After completion, nothing from the workspace resolves, including old export links.
- **Test plan:** a step-one stop test per surface kind; an in-flight submit test; a cancel-restore parity test; a post-completion link test.
- **Sources:** our design; ADX-006's two-step flow, SUS-001's public-serving rule and PUB-022's equivalence read in the tree.
- **Baseline:** `[ ]` the prior-state record and the route check are new; the not-found shape and the delete flow exist.
- **Arabic and RTL:** The consequence line is translated like every other destructive-confirm string.

### DPF-002 Members and respondents are never told through the public surface

- **Parent / sub-features:** DPF-001. Children: none.
- **What it does:** The public stop tells visitors nothing beyond not-found; members learn of the deletion through the product's own channels, and respondents are never contacted, because a platform mailing strangers about an owner's delete would be a disclosure machine wearing a courtesy hat.
- **Rules and edge cases:**
  - 1. No mail, banner or page names the deletion to a respondent or a visitor, per the not-found equivalence; the form's owner may tell their own audience through their own channels.
  - 2. Members see the workspace's deleting state inside the app with the grace dates (ADX-006's read-only grace), stated once, since they may need their own export (17's family) while restore is still possible.
  - 3. The member notice never blames and never explains beyond the state and dates, because the reason is the owner's to give or keep.
- **Data:** none new.
- **API and events:** none new; the member-facing state rides ADX-006's banner.
- **UI:** the member banner's two facts: the state, the dates.
- **Repo placement:** the delete flow's member notice (`edit`).
- **Dependencies:** ADX-006; 17's family.
- **Acceptance:**
  - [ ] No respondent-facing message exists on any path.
  - [ ] The member banner names state and dates and nothing else.
- **Test plan:** a public-path inspection test; a banner copy test.
- **Sources:** our design; RRM-001's minimization stance applied to the outbound direction.
- **Baseline:** `[x]` by construction today - no such notice exists; this entry keeps it that way.
- **Arabic and RTL:** The member banner mirrors and localizes like every other workspace banner.

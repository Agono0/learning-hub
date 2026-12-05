# 11.79 A template someone else can use

A template is an item that makes more items. These entries say who may use it, what it carries, and where its reach stops.

### PRM-830 Using a template does not open its contents

- **Parent / sub-features:** children PRM-831 (use), PRM-836 (editing), PRM-839 (limits)
- **What it does:** A person with use access can create an item from a template without reading the template's own item or its history.
- **Rules and edge cases:**
  - 1. The template has two separate permissions: use, and read.
  - 2. Use creates a new item with the template's structure and default text, and it does not copy comments, history, or shares.
  - 3. A use only person sees the template's name and description and not its body, since the body may hold a filled example.
  - 4. A test asserts that a use only person cannot open the template item.
  - 5. The new item is owned by the person who used it, and the template's owner gets no share on it.
  - 6. The new item records the template id in its own history, so a later reader knows where it came from.
  - 7. The limits say that a template body is copied at use time, so a later change to the template does not change items already made.
- **Data:** the two permission rows.
- **API and events:** the template used event.
- **UI:** The template card with a use action.
- **Repo placement:** `packages/core/src/permissions/template.ts` (new).
- **Dependencies:** PRM-010, PRM-040, PRM-831.
- **Acceptance:**
  - [ ] Use and read are separate.
  - [ ] Use copies structure and default text only.
  - [ ] A use only person sees name and description.
  - [ ] The no open test exists.
  - [ ] The user owns the new item.
  - [ ] The template id is recorded.
  - [ ] The snapshot limit is stated.
- **Test plan:** a use test, a read denial test, an ownership test.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/permissions/index.ts` has `PERMISSION_IDS` with no template permissions.
- **Arabic and RTL:** The card is Arabic and the template name keeps its direction.

### PRM-831 What a template carries into a new item

- **Parent / sub-features:** parent PRM-830
- **What it does:** A template carries structure, default text, and a folder suggestion, and it never carries shares, people, or permissions.
- **Rules and edge cases:**
  - 1. The carried parts are a title pattern, a body, an optional checklist, and an optional folder suggestion.
  - 2. Shares are never carried, so a new item starts with no one else on it.
  - 3. A mention or an assignee in the template body is turned into plain text, so a new item does not notify anyone.
  - 4. A test asserts that a new item from a template with a mention sends no notification.
  - 5. The folder suggestion is applied only when the person can write in that folder, and otherwise the item goes to their own space.
  - 6. The title pattern can include a date placeholder, which is filled at use time from the reference time.
  - 7. The limits say that a template cannot set a permission, and a person who needs the same sharing each time must share after creating.
- **Data:** the template parts.
- **API and events:** none.
- **UI:** The carried parts in the template editor.
- **Repo placement:** `packages/core/src/permissions/template.ts` (new).
- **Dependencies:** PRM-830, PRM-040, PRM-010.
- **Acceptance:**
  - [ ] Four carried parts are named.
  - [ ] No shares are carried.
  - [ ] Mentions become text.
  - [ ] The no notification test exists.
  - [ ] The folder suggestion is permission checked.
  - [ ] The date placeholder is filled.
  - [ ] The no permission limit is stated.
- **Test plan:** a carry test, a mention test, a folder test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The title pattern is Arabic and the date uses Arabic digits.

### PRM-832 A template that is shared with a group

- **Parent / sub-features:** parent PRM-830; children PRM-580
- **What it does:** A template shared with a group is usable by current and future members, and the template list shows the group.
- **Rules and edge cases:**
  - 1. The share follows the group rule, so a member added later can use the template.
  - 2. The template list marks the template with the group name, so a person knows why they can see it.
  - 3. A group share grants use only and not read, unless the sharer adds read separately.
  - 4. A test asserts that a later group member can use a group shared template.
  - 5. Removing the group share stops use at the next request, and items already made stay.
  - 6. A person who leaves the group loses use, and their made items stay theirs.
  - 7. The limits say that a template shared with a large group is a template anyone in that group can copy, and the product does not count uses against a cap.
- **Data:** the group share on the template.
- **API and events:** none.
- **UI:** The group name on the template row.
- **Repo placement:** `packages/core/src/permissions/template.ts` (new).
- **Dependencies:** PRM-830, PRM-580, PRM-040.
- **Acceptance:**
  - [ ] Later members can use it.
  - [ ] The group is shown on the row.
  - [ ] Use only is the default grant.
  - [ ] The later member test exists.
  - [ ] Removal stops use and keeps items.
  - [ ] A leaving member keeps their items.
  - [ ] The no cap limit is stated.
- **Test plan:** a group share test, a removal test, a leave test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The group name keeps its direction and the row is Arabic.

### PRM-833 A template that is out of date

- **Parent / sub-features:** parent PRM-830
- **What it does:** The template owner can see how many items came from a template and mark it out of date, and marking does not change existing items.
- **Rules and edge cases:**
  - 1. The template page shows a use count and the date of the last use.
  - 2. Marking out of date adds one line to the template card saying a newer one may exist, and the card stays usable.
  - 3. The mark does not touch items already made, since each carries its own copy.
  - 4. A test asserts that marking a template leaves existing items unchanged.
  - 5. The owner can point the card at a replacement template, and the card shows a link to it.
  - 6. The use count is a number and not a list of people, so the template does not become a usage report.
  - 7. The limits say that a person may keep using an out of date template, and the product does not block it.
- **Data:** the use count, the last use, the out of date mark.
- **API and events:** the template marked event.
- **UI:** The card line and the replacement link.
- **Repo placement:** `packages/core/src/permissions/template.ts` (new).
- **Dependencies:** PRM-830, PRM-831, PRM-040.
- **Acceptance:**
  - [ ] The count and last use are shown.
  - [ ] The mark adds one line and keeps use.
  - [ ] Existing items are unchanged.
  - [ ] The unchanged test exists.
  - [ ] A replacement link can be set.
  - [ ] The count is a number only.
  - [ ] The keep using limit is stated.
- **Test plan:** a count test, a mark test, a replacement test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The card line is Arabic.

### PRM-834 A template in a workspace the person is leaving

- **Parent / sub-features:** parent PRM-830
- **What it does:** A template owned by a departing person is offered for adoption, so a useful template does not disappear with its owner.
- **Rules and edge cases:**
  - 1. The departure screen lists templates the person owns, with a count.
  - 2. An admin can adopt a template, which makes the admin the owner and keeps its shares.
  - 3. A template that is not adopted stays with the removed person's row and becomes unusable, since its owner cannot maintain it.
  - 4. A test asserts that an adopted template keeps its existing shares.
  - 5. The adoption is recorded with the actor and the time, and the shares are not re-sent.
  - 6. A template with a use only group share keeps working after adoption, since the share did not change.
  - 7. The limits say that an unusable template is not deleted, so it can be adopted later by an admin.
- **Data:** the owner field.
- **API and events:** the template adopted event.
- **UI:** The departure screen list.
- **Repo placement:** `packages/core/src/permissions/template.ts` (new).
- **Dependencies:** PRM-830, PRM-781, PRM-040.
- **Acceptance:**
  - [ ] The departure screen lists templates.
  - [ ] Adoption keeps shares.
  - [ ] An unadopted template becomes unusable.
  - [ ] The share test exists.
  - [ ] The adoption is recorded.
  - [ ] A group share keeps working.
  - [ ] The late adoption limit is stated.
- **Test plan:** an adoption test, a share test, a departure test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen is Arabic.

### PRM-835 A template used by someone outside the workspace

- **Parent / sub-features:** parent PRM-830
- **What it does:** A guest can be given use access to a template, and an item they make from it lives in their own guest space and is not visible to the workspace.
- **Rules and edge cases:**
  - 1. The guest use grant is a share with the use permission and no read.
  - 2. An item made by a guest belongs to the guest account and is not in any workspace folder.
  - 3. The workspace cannot read the guest's item, since it was never shared.
  - 4. A test asserts that a guest's item from a workspace template is not visible in the workspace.
  - 5. The guest's item counts against the guest's own storage and not the workspace's.
  - 6. The workspace's template use count includes the guest's use, since it is a count and not a directory.
  - 7. The limits say that a guest can keep a copy of a template's structure, and use access is a grant of that structure.
- **Data:** none new.
- **API and events:** none.
- **UI:** The guest template card.
- **Repo placement:** `packages/core/src/permissions/template.ts` (new).
- **Dependencies:** PRM-830, PRM-800, PRM-040.
- **Acceptance:**
  - [ ] The grant is use without read.
  - [ ] A guest item is in the guest space.
  - [ ] The workspace cannot read it.
  - [ ] The invisibility test exists.
  - [ ] Storage is the guest's.
  - [ ] The use count includes guests.
  - [ ] The structure copy limit is stated.
- **Test plan:** a guest use test, an invisibility test, a count test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The card is Arabic.

### PRM-836 Editing a template that people use

- **Parent / sub-features:** parent PRM-830
- **What it does:** An edit to a template applies to future uses only, and the template keeps a version list so an old structure can be recovered.
- **Rules and edge cases:**
  - 1. Each save of a template is a version, and the version list shows the time and the editor.
  - 2. A new use takes the current version, and items made earlier keep the version they used.
  - 3. An owner can restore an old version as a new version, which is a forward change.
  - 4. A test asserts that restoring an old version does not change items already made.
  - 5. The version list is visible to the owner and to anyone with read access to the template.
  - 6. A version cannot be deleted while a person has use access, since an old structure may be the only record of what an item was based on.
  - 7. The limits say that an item does not store the whole template version, only its structure at use time, and the help says so.
- **Data:** the template version rows.
- **API and events:** the template version saved event.
- **UI:** The version list with a restore action.
- **Repo placement:** `packages/core/src/permissions/template.ts` (new).
- **Dependencies:** PRM-830, PRM-831, PRM-380.
- **Acceptance:**
  - [ ] Each save is a version.
  - [ ] New uses take the current version.
  - [ ] Restoring is a forward change.
  - [ ] The restore test exists.
  - [ ] The version list is readable.
  - [ ] A version cannot be deleted while in use.
  - [ ] The structure limit is stated.
- **Test plan:** a version test, a restore test, a deletion refusal test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The version list is Arabic.

### PRM-837 A template gallery

- **Parent / sub-features:** parent PRM-830
- **What it does:** A workspace can keep a gallery of templates, and adding one to the gallery is a share with the workspace and not a copy.
- **Rules and edge cases:**
  - 1. The gallery lists templates shared with the workspace, with name and description and no body preview.
  - 2. Adding to the gallery grants use to the workspace, and read only when the owner adds it.
  - 3. Removing from the gallery removes that grant and leaves other shares alone.
  - 4. A test asserts that a gallery template shows no body preview to a use only member.
  - 5. The gallery is filtered by the person's own access, so a template shared with a group they are not in does not appear.
  - 6. The gallery sorts by name and by last use, and it does not sort by use count, which would rank people's work.
  - 7. The limits say that a gallery is a view and not a permission, and removing a template from it does not revoke a direct share.
- **Data:** the gallery grant.
- **API and events:** the gallery changed event.
- **UI:** The gallery list with two sorts.
- **Repo placement:** `packages/core/src/permissions/template.ts` (new).
- **Dependencies:** PRM-830, PRM-832, PRM-040.
- **Acceptance:**
  - [ ] The list shows name and description only.
  - [ ] Adding grants use.
  - [ ] Removing removes that grant only.
  - [ ] The no preview test exists.
  - [ ] The gallery respects the person's access.
  - [ ] Two sorts exist and no count sort.
  - [ ] The view limit is stated.
- **Test plan:** a gallery test, a preview test, a filter test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The gallery is Arabic and names keep their direction.

### PRM-838 A template that produces items with shares

- **Parent / sub-features:** parent PRM-830
- **What it does:** A person can save their own post-creation steps as a reminder on a template, and the steps are text the new item shows and nothing more.
- **Rules and edge cases:**
  - 1. The reminder is a short list of steps the owner writes, shown on the new item's first open.
  - 2. The steps do not run, do not share, and do not notify, since a template cannot act.
  - 3. The reminder is dismissed once and does not reappear, and the person can reopen it from the item's help.
  - 4. A test asserts that a reminder with a share step creates no share.
  - 5. The reminder is carried into the new item as text, so a later template edit does not change it.
  - 6. A template can have at most 5 steps, and each is at most 120 characters.
  - 7. The limits say that a reminder is easy to skip, and the product does not check that the steps were done.
- **Data:** the reminder steps on the template.
- **API and events:** none.
- **UI:** The reminder on first open.
- **Repo placement:** `packages/core/src/permissions/template.ts` (new).
- **Dependencies:** PRM-830, PRM-831, PRM-040.
- **Acceptance:**
  - [ ] The reminder shows on first open.
  - [ ] Nothing runs.
  - [ ] Dismissal is once.
  - [ ] The no share test exists.
  - [ ] The reminder is copied as text.
  - [ ] Limits of 5 steps and 120 characters.
  - [ ] The skip limit is stated.
- **Test plan:** a reminder test, a no share test, a bounds test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The steps are Arabic and each is on its own line.

### PRM-839 What a template cannot promise

- **Parent / sub-features:** parent PRM-830
- **What it does:** The limits are stated, because a template looks like a controlled way to make items.
- **Rules and edge cases:**
  - 1. It cannot set a permission or a share on the items it makes.
  - 2. It cannot keep a person from copying its structure once they have use access.
  - 3. It cannot update items already made, since each holds its own copy.
  - 4. It cannot check that a person followed its steps.
  - 5. It cannot keep an out of date template from being used.
  - 6. It cannot tell whether an item came from a template after the item is edited, beyond the id it recorded at creation.
  - 7. Nothing here weakens a permission check, and a conflict between a more capable template and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the templates help.
- **Repo placement:** `packages/core/src/permissions/template.ts` (new).
- **Dependencies:** PRM-830, PRM-838, PRM-836.
- **Acceptance:**
  - [ ] The permission limit is stated.
  - [ ] The structure copy limit is stated.
  - [ ] The no update limit is stated.
  - [ ] The steps limit is stated.
  - [ ] The out of date limit is stated.
  - [ ] The provenance limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.

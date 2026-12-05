# 14.112 Linking to a single response

Header: repo read at branch head `6d880ca6` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the address of one response: a member with response access can copy a link that lands a colleague on that exact row. The response detail is `03-form-publishing-and-responses.md` (FRS-001's family); the respondent's own submission lookup is `52-a-respondents-submission-lookup.md`, which is the public side and shares nothing with this file.

Read in the tree before writing:

- `03-form-publishing-and-responses.md` (FRS-001) for the response record and its access rules

### RLK-001 A response link is a workspace-internal address that re-checks access on every open

- **Parent / sub-features:** FRS-001. Children RLK-001.1 (the link), RLK-001.2 (the refusal).
- **What it does:** The response detail offers "copy link"; opening the link lands on that response for anyone whose account may read the form's responses, and on a plain refusal for everyone else.
- **Rules and edge cases:**
  - 1. The link carries the response id and nothing else: no token, no embedded permission, because a link that grants access is a share link, and responses have no public share link, ever (the refusal is stated here so nobody files it as a missing feature).
  - 2. Opening the link runs the ordinary permission check against the live workspace membership, so a former member's saved link dies with their access, and a link pasted in a chat leaks nothing to someone without the role.
  - 3. The refusal for a member without response access is a plain "you do not have access to this response" with the form never named beyond what their role already shows them, because a refusal that describes what it hides is a leak with manners.
  - 4. A deleted response's link resolves to the ordinary not-found state of the responses view, never a tombstone, because the deletion rules (FRS-001's family, RTN-001) mean gone, and a marker that says "something was here" keeps it partly here.
  - 5. The link survives filter and sort preferences: it opens the detail directly, not a filtered table, because a link that lands on a table row only when the stars of the filter align is a broken link half the time.
  - 6. Copying the link is not audited; opening one is not either, because reads inside one's own permission are ordinary work (PRM-040's scope stays as written).
  - 7. The respondent never sees or receives this link shape; their lookup (52's family) is the only respondent-side address, and the two share no code path.
  - 8. A test opens the link as a permitted member, a member without response access, and a signed-out visitor, and asserts the three outcomes.
- **Data:** none; the link is a route over the existing response id.
- **API and events:** the detail route already exists; the copy affordance composes the URL client-side (`new` helper). No events.
- **UI:** the copy-link action on the response detail.
- **Repo placement:** the route guard with the response detail (`apps/web`, existing surface, `new` guard test); the copy affordance (`new` button).
- **Dependencies:** FRS-001's family; RTN-001; PRM-040's scope.
- **Acceptance:**
  - [ ] The link is permission-checked at open and grants nothing by itself.
  - [ ] Deleted responses return the plain not-found; no public variant exists.
- **Test plan:** the three-outcome test; a deleted-response test.
- **Sources:** our design; internal deep links with live access checks are ordinary practice.
- **Baseline:** [ ] verify the response detail route's current guard before composing links to it.
- **Arabic and RTL:** the refusal line localizes; the link itself is locale-free.

### RLK-002 The link never travels into exports, receipts or automations as an access path

- **Parent / sub-features:** RLK-001.
- **What it does:** Wherever a response id appears in a shareable artifact (an export row, an automation message), it appears as an id or not at all, never as a clickable workspace link, because a link in a spreadsheet invites the reader to try it and the refusal teaches nothing.
- **Rules and edge cases:**
  - 1. Exports (FRS-007, XLS-001) carry the response id as a plain value, because the id is the join key a colleague needs and the click is the part that misleads.
  - 2. Automation messages (05's family) may include the link when the message's audience is workspace members, stated per template, because a digest among colleagues is exactly where the link is useful.
  - 3. No artifact aimed outside the workspace ever carries the link, because an outside reader can only fail it.
- **Data:** none.
- **API and events:** none.
- **UI:** none new.
- **Repo placement:** the template guidance beside the automation actions (`new` copy note).
- **Dependencies:** RLK-001; FRS-007, XLS-001; 05's family.
- **Acceptance:**
  - [ ] Exports carry ids, never links; member-audience messages may carry links.
- **Test plan:** an export-content test.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** no new surface.

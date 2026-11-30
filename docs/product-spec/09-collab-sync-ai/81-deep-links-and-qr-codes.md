# 09.81 Deep links and QR codes for shared items

Repo facts checked at commit 37105ab against COL-034 (invite link security) and COL-453 (shared page on a device with no session). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. A member can get a link or a QR code for a deck, page or session. A link never grants access by itself.

### COL-840 One link per item

- **Parent / sub-features:** parent COL-034, children COL-840.1 to COL-840.2
- **What it does:** Every shareable item has a stable link.
- **Rules and edge cases:**
  1. The link holds only an item id and a type, never a title.
  2. A link to an item the viewer cannot read shows a request-access screen or a no-access page (COL-770).
  3. Links keep working after a rename.
  4. Links to deleted items show a not found page.
  5. Links to archived items show a read-only note.
  6. A test asserts that titles are absent.
- **Data:** none.
- **API and events:** route `/open/:type/:id`.
- **UI:** a copy link action.
- **Repo placement:** `packages/core/src/links/deep.ts` (new).
- **Dependencies:** COL-034, COL-770
- **Acceptance:**
  - [ ] Ids only.
  - [ ] Rename keeps links.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No deep link scheme exists.
- **Arabic and RTL:** Links are direction neutral.

### COL-841 Opening on a device

- **Parent / sub-features:** parent COL-840, children COL-841.1 to COL-841.2
- **What it does:** States how the link opens.
- **Rules and edge cases:**
  1. On a device with the app the link opens the item in the app.
  2. With no app the web page opens.
  3. A signed-out viewer signs in first and then returns to the item.
  4. The return target survives the sign-in for 10 minutes (proposal).
  5. A link never signs a viewer in.
  6. A test asserts the return target expiry.
- **Data:** a short-lived return target.
- **API and events:** none.
- **UI:** a sign-in screen with the return.
- **Repo placement:** `packages/core/src/links/open.ts` (new).
- **Dependencies:** COL-840, COL-453
- **Acceptance:**
  - [ ] App and web paths.
  - [ ] No sign-in by link.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No open flow exists.
- **Arabic and RTL:** None.

### COL-842 QR codes

- **Parent / sub-features:** parent COL-840, children COL-842.1 to COL-842.2
- **What it does:** A QR code encodes the same link.
- **Rules and edge cases:**
  1. The code encodes the deep link only, with no token.
  2. It is generated on the device from the link, with no server call.
  3. The code has a plain text caption with the item name for the sharer only.
  4. A printed code stays valid as long as the item exists.
  5. Codes are black on white at a size big enough to scan.
  6. A test asserts the code holds no token.
- **Data:** none.
- **API and events:** none.
- **UI:** a QR view and a save as image action.
- **Repo placement:** `packages/core/src/links/qr.ts` (new).
- **Dependencies:** COL-840
- **Acceptance:**
  - [ ] No token in code.
  - [ ] Device-local generation.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No QR code exists.
- **Arabic and RTL:** The caption keeps its direction.

### COL-843 Session links

- **Parent / sub-features:** parent COL-840, children COL-843.1 to COL-843.2
- **What it does:** States links to a live room.
- **Rules and edge cases:**
  1. A session link opens the room only while it is open.
  2. A closed room shows a closed page with the record link if the viewer can read it.
  3. A full room (50, COL-082) shows room full.
  4. A session link does not carry the host's rights.
  5. Joining by link still passes the room join checks.
  6. A test asserts that no host rights come from a link.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/links/session.ts` (new).
- **Dependencies:** COL-840, COL-082
- **Acceptance:**
  - [ ] Closed and full states.
  - [ ] No host rights.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No session link exists.
- **Arabic and RTL:** The page is Arabic-ready.

### COL-844 Link safety

- **Parent / sub-features:** parent COL-840, children COL-844.1 to COL-844.2
- **What it does:** States abuse protection.
- **Rules and edge cases:**
  1. A link to a private item reveals nothing in a preview card, including title or image.
  2. Preview cards show only the app name.
  3. A rate limit applies to link opens per viewer (proposal 60 per minute).
  4. A link to a blocked requester shows the generic no-access page (COL-773).
  5. Share targets such as chat apps receive the link only.
  6. A test asserts that previews reveal nothing.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/links/safety.ts` (new).
- **Dependencies:** COL-840, COL-773
- **Acceptance:**
  - [ ] Private previews are blank.
  - [ ] Rate limit holds.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No preview rule exists.
- **Arabic and RTL:** None.

### COL-845 Link lifecycle

- **Parent / sub-features:** parent COL-840, children COL-845.1 to COL-845.2
- **What it does:** States what ends a link.
- **Rules and edge cases:**
  1. A link has no expiry by itself.
  2. Deleting the item makes it not found; restoring from trash makes it work again.
  3. Moving an item inside a workspace keeps the link.
  4. Moving it to another workspace breaks the old link with a pointer note if the viewer can read both.
  5. Owners can see how many times a link was opened, as a total only.
  6. A test asserts that moves keep links inside a workspace.
- **Data:** an open counter per item.
- **API and events:** none.
- **UI:** an opens total for owners.
- **Repo placement:** `packages/core/src/links/lifecycle.ts` (new).
- **Dependencies:** COL-840, HIS-311
- **Acceptance:**
  - [ ] Moves keep links.
  - [ ] Totals only.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No link lifecycle exists.
- **Arabic and RTL:** Numbers use Western digits.

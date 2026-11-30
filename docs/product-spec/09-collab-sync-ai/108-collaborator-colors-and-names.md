# 09.108 Collaborator colors and names

Repo facts checked at commit 37105ab against COL-010 (real-time co-editing). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. Color is never the only signal.

### COL-1110 Collaborator color

- **Parent / sub-features:** parent COL-010, children COL-1110.1 to COL-1110.2
- **What it does:** Gives each active member a color for cursors and marks.
- **Rules and edge cases:**
  1. The palette has 12 colors that keep contrast in light and dark themes (proposal).
  2. A member keeps the same color in a workspace across sessions.
  3. Two active members never share a color while the palette has a free one.
  4. With more than 12 active members colors repeat in order of joining.
  5. Color is never the only signal; a name label is also shown.
  6. A test asserts that no two of the first 12 members share a color.
- **Data:** color index per member; new migration, number assigned at implementation.
- **API and events:** none.
- **UI:** colored cursors and avatars.
- **Repo placement:** `packages/core/src/presence/color.ts` (new)
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] Stable color.
  - [ ] Unique within 12.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No color assignment exists.
- **Arabic and RTL:** Name labels sit on the logical start side.

### COL-1111 Display name in a workspace

- **Parent / sub-features:** parent COL-1110, children COL-1111.1 to COL-1111.2
- **What it does:** States the name others see.
- **Rules and edge cases:**
  1. A member can set a workspace display name of 1 to 40 characters (proposal).
  2. The default is the account name.
  3. Names need not be unique; the avatar color helps tell them apart.
  4. A change shows to others within 5 seconds.
  5. Names pass the content safety filter in packages/core/src/online/index.ts.
  6. A test asserts the 40 character cap.
- **Data:** display name column; new migration, number assigned at implementation.
- **API and events:** `PATCH /api/workspaces/:id/me`.
- **UI:** a name field.
- **Repo placement:** `packages/core/src/presence/name.ts` (new)
- **Dependencies:** COL-1110
- **Acceptance:**
  - [ ] Cap holds.
  - [ ] Filter runs.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] filterContentSafety exists; no workspace names.
- **Arabic and RTL:** Names keep their own direction and may mix scripts.

### COL-1112 Avatar fallback

- **Parent / sub-features:** parent COL-1110, children COL-1112.1 to COL-1112.2
- **What it does:** Shows an avatar when no picture exists.
- **Rules and edge cases:**
  1. The fallback shows the first letter of the name on the member color.
  2. A name that starts with a symbol uses the first letter or digit.
  3. An emoji name start uses a generic person shape.
  4. Pictures are optional and cropped to a circle.
  5. Pictures larger than 1 MB are refused (proposal).
  6. A test asserts the 1 MB refusal.
- **Data:** none.
- **API and events:** error code `avatar_too_large`.
- **UI:** an avatar circle.
- **Repo placement:** `packages/core/src/presence/avatar.ts` (new)
- **Dependencies:** COL-1110
- **Acceptance:**
  - [ ] Fallback shown.
  - [ ] Size refused.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No avatar exists.
- **Arabic and RTL:** The first letter is taken in logical order, so Arabic letters are not reversed.

### COL-1113 Color change request

- **Parent / sub-features:** parent COL-1110, children COL-1113.1 to COL-1113.2
- **What it does:** Lets a member pick another color.
- **Rules and edge cases:**
  1. A member can pick any free color.
  2. A color in use by an active member is shown as taken.
  3. The pick is kept for that workspace only.
  4. Reset returns to the automatic color.
  5. Young members can pick only from the first 6 colors.
  6. A test asserts the young limit.
- **Data:** none.
- **API and events:** `PATCH /api/workspaces/:id/me` field `color`.
- **UI:** a color picker.
- **Repo placement:** `packages/core/src/presence/color-pick.ts` (new)
- **Dependencies:** COL-1110
- **Acceptance:**
  - [ ] Taken shown.
  - [ ] Young limit holds.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No color pick exists.
- **Arabic and RTL:** Picker order flips in RTL.

### COL-1114 Color and contrast

- **Parent / sub-features:** parent COL-1110, children COL-1114.1 to COL-1114.2
- **What it does:** Keeps marks readable.
- **Rules and edge cases:**
  1. Cursor and selection colors reach a contrast ratio of 3 to 1 against the page background (proposal).
  2. Selection fill uses 25 percent opacity.
  3. High contrast theme uses solid outlines.
  4. Dark theme uses a lighter variant of each color.
  5. Variants are fixed, not computed per user.
  6. A test asserts the 3 to 1 ratio for every color in both themes.
- **Data:** none.
- **API and events:** none.
- **UI:** theme variants.
- **Repo placement:** `packages/core/src/presence/contrast.ts` (new)
- **Dependencies:** COL-1110
- **Acceptance:**
  - [ ] Ratio met.
  - [ ] High contrast works.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No contrast rule exists.
- **Arabic and RTL:** None.

### COL-1115 Name and color sync

- **Parent / sub-features:** parent COL-1110, children COL-1115.1 to COL-1115.2
- **What it does:** States how changes move.
- **Rules and edge cases:**
  1. Name and color sync as small member rows.
  2. A change on one device shows on the member's other devices.
  3. Offline changes apply on reconnect, last writer wins.
  4. A removed member's name shows as Former member.
  5. Old names are not kept after a change.
  6. A test asserts that old names are not kept.
- **Data:** none.
- **API and events:** member row ops in the sync batch.
- **UI:** none.
- **Repo placement:** `packages/core/src/presence/name-sync.ts` (new)
- **Dependencies:** COL-1110
- **Acceptance:**
  - [ ] Last writer wins.
  - [ ] Old names gone.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No name sync exists.
- **Arabic and RTL:** None.

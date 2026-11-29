# 09.118 Mixed direction shared editing

Repo facts checked at commit 37105ab against COL-010 and apps/worker/src/validation.ts. Marks: `[x]` exists, `[~]` partial, `[ ]` not built. All positions are logical offsets.

### COL-1210 Block direction in shared editing

- **Parent / sub-features:** parent COL-010, children COL-1210.1 to COL-1210.2
- **What it does:** Sets text direction per block so Arabic and English mix cleanly.
- **Rules and edge cases:**
  1. Each block has a direction: auto, ltr or rtl.
  2. Auto picks the direction from the first strong letter.
  3. A direction change is a normal edit that merges by last writer.
  4. A new block copies the direction of the one before it.
  5. Lists and tables follow the block direction.
  6. A test asserts that auto picks rtl for a block starting with Arabic.
- **Data:** direction field on blocks; new migration, number assigned at implementation.
- **API and events:** `PATCH /api/blocks/:id` field `dir`.
- **UI:** a direction toggle.
- **Repo placement:** `packages/core/src/editor/direction.ts` (new)
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] Auto works.
  - [ ] Merge by last writer.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No per block direction exists.
- **Arabic and RTL:** This entry is the direction rule itself.

### COL-1211 Remote cursors in mixed text

- **Parent / sub-features:** parent COL-1210, children COL-1211.1 to COL-1211.2
- **What it does:** Places other members' cursors correctly.
- **Rules and edge cases:**
  1. A cursor position is a logical offset, not a screen position.
  2. The cursor label sits on the logical start side of the caret.
  3. At a direction boundary the caret is drawn on the side of the typed character.
  4. Two cursors at one offset are drawn 2 pixels apart.
  5. Labels hide after 3 seconds of no movement (proposal).
  6. A test asserts that positions are logical offsets.
- **Data:** none; live state only.
- **API and events:** presence message `cursor`.
- **UI:** labeled carets.
- **Repo placement:** `packages/core/src/editor/remote-cursor.ts` (new)
- **Dependencies:** COL-1210, COL-010
- **Acceptance:**
  - [ ] Logical offsets.
  - [ ] Boundary caret right.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No remote cursor layer for mixed text exists.
- **Arabic and RTL:** Cursors are checked in mixed Arabic and English lines.

### COL-1212 Selection and highlight in mixed text

- **Parent / sub-features:** parent COL-1210, children COL-1212.1 to COL-1212.2
- **What it does:** Draws ranges across direction runs.
- **Rules and edge cases:**
  1. A logical range can draw as several visual pieces.
  2. Each piece is filled with the same color.
  3. Copy takes the logical range, not the visual one.
  4. Offsets in comments and highlights stay logical.
  5. A range ending at a boundary is drawn on the correct side.
  6. A test asserts that copy uses the logical range.
- **Data:** none.
- **API and events:** none.
- **UI:** split selection pieces.
- **Repo placement:** `packages/core/src/editor/selection-bidi.ts` (new)
- **Dependencies:** COL-1210
- **Acceptance:**
  - [ ] Pieces drawn.
  - [ ] Copy logical.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No bidi selection rule exists.
- **Arabic and RTL:** Directly about mixed direction selection.

### COL-1213 Numerals and punctuation

- **Parent / sub-features:** parent COL-1210, children COL-1213.1 to COL-1213.2
- **What it does:** Keeps numbers and punctuation readable.
- **Rules and edge cases:**
  1. Digits are stored as typed, Latin or Arabic Indic.
  2. Display may show digits in the member's chosen style without changing stored text.
  3. Search matches both digit styles.
  4. Trailing punctuation stays at the logical end.
  5. Parentheses and quotes mirror in rtl runs.
  6. A test asserts that search matches both digit styles.
- **Data:** none.
- **API and events:** none.
- **UI:** a digit style setting.
- **Repo placement:** `packages/core/src/editor/numerals.ts` (new)
- **Dependencies:** COL-1210
- **Acceptance:**
  - [ ] Both styles match.
  - [ ] Mirror right.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No digit style rule exists.
- **Arabic and RTL:** Arabic Indic digits are stored as typed.

### COL-1214 Diacritics and shaping

- **Parent / sub-features:** parent COL-1210, children COL-1214.1 to COL-1214.2
- **What it does:** Handles Arabic marks and joining.
- **Rules and edge cases:**
  1. Diacritics stay attached to their letter in edits.
  2. Deleting one diacritic does not delete the letter.
  3. Search can ignore diacritics by default.
  4. A zero width joiner is kept as typed.
  5. Offsets count code points, not glyphs.
  6. A test asserts that deleting a diacritic keeps the letter.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/editor/shaping.ts` (new)
- **Dependencies:** COL-1210
- **Acceptance:**
  - [ ] Letter kept.
  - [ ] Search ignores marks.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No shaping rule exists.
- **Arabic and RTL:** This entry is the Arabic shaping rule.

### COL-1215 Mixed direction in comments and chat

- **Parent / sub-features:** parent COL-1210, children COL-1215.1 to COL-1215.2
- **What it does:** Applies the same rules outside the page.
- **Rules and edge cases:**
  1. Comments pick direction per message by the first strong letter.
  2. Room chat messages do too.
  3. Names inside a message keep their own direction.
  4. A mention chip keeps the name direction.
  5. Room chat keeps at most 500 characters of text (COL-1300), counted as string length.
  6. A test asserts that mention chips keep the name direction.
- **Data:** none.
- **API and events:** none.
- **UI:** message bubbles.
- **Repo placement:** `packages/core/src/editor/message-direction.ts` (new)
- **Dependencies:** COL-1210
- **Acceptance:**
  - [ ] Per message.
  - [ ] Chips right.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] WS_MAX_MESSAGE_CHARS exists in apps/worker/src/validation.ts; no direction rule.
- **Arabic and RTL:** Bubble side follows message direction.

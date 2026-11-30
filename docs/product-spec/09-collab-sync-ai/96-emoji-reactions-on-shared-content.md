# 09.96 Emoji reactions on shared content

Repo facts checked at commit 37105ab against COL-010 (real-time co-editing). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. Members react to blocks without writing a comment.

### COL-990 Emoji reaction on a block

- **Parent / sub-features:** parent COL-010, children COL-990.1 to COL-990.2
- **What it does:** A member adds a small emoji reaction to a block of a shared page.
- **Rules and edge cases:**
  1. A reaction stores block id, member id and an emoji code point sequence.
  2. One member can add up to 5 distinct reactions per block (proposal).
  3. Adding the same emoji twice removes it.
  4. The picker offers 8 default emoji; the full set opens on request.
  5. Reactions work on read-only pages.
  6. A test asserts that the second tap removes the reaction.
- **Data:** reaction rows; new migration, number assigned at implementation.
- **API and events:** `PUT /api/blocks/:id/reactions/:emoji`.
- **UI:** a reaction chip row under the block.
- **Repo placement:** `packages/core/src/reactions/model.ts` (new)
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] Add and remove work.
  - [ ] Limit of 5 holds.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No reaction model exists.
- **Arabic and RTL:** Emoji are code points, so they do not flip in RTL text.

### COL-991 Reaction counts and who reacted

- **Parent / sub-features:** parent COL-990, children COL-991.1 to COL-991.2
- **What it does:** States how counts show.
- **Rules and edge cases:**
  1. A chip shows the emoji and the count.
  2. Pressing and holding a chip lists member names.
  3. The list shows up to 20 names, then a count of the rest.
  4. Members who left the workspace are shown as 'Former member'.
  5. Counts never include removed reactions.
  6. A test asserts the 20 name cap.
- **Data:** none.
- **API and events:** `GET /api/blocks/:id/reactions`.
- **UI:** a names popover.
- **Repo placement:** `packages/core/src/reactions/summary.ts` (new)
- **Dependencies:** COL-990
- **Acceptance:**
  - [ ] Counts match rows.
  - [ ] Cap applies.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No summary exists.
- **Arabic and RTL:** Chip order follows the page direction.

### COL-992 Reactions and young mode

- **Parent / sub-features:** parent COL-990, children COL-992.1 to COL-992.2
- **What it does:** States limits for young members.
- **Rules and edge cases:**
  1. Young mode members see only the default 8 emoji.
  2. Names of reactors are hidden from young members unless they are in the same group.
  3. A teacher role can turn reactions off per page.
  4. When off, existing reactions stay stored but hidden.
  5. Turning reactions back on shows them again.
  6. A test asserts hidden reactions return when re-enabled.
- **Data:** page setting flag; new migration, number assigned at implementation.
- **API and events:** `PATCH /api/pages/:id` field `reactions_enabled`.
- **UI:** a page toggle.
- **Repo placement:** `packages/core/src/reactions/policy.ts` (new)
- **Dependencies:** COL-990
- **Acceptance:**
  - [ ] Young limit holds.
  - [ ] Toggle is reversible.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No policy exists.
- **Arabic and RTL:** Toggle label is translated.

### COL-993 Reaction sync and merge

- **Parent / sub-features:** parent COL-990, children COL-993.1 to COL-993.2
- **What it does:** States how two devices merge reactions.
- **Rules and edge cases:**
  1. Each reaction is a set element keyed by block, member and emoji.
  2. Add wins over a concurrent remove from another device of the same member only if its timestamp is later.
  3. Offline adds queue and send on reconnect.
  4. A reaction on a deleted block is dropped on merge and counted.
  5. The sync payload carries only changed keys.
  6. A test asserts the later timestamp rule.
- **Data:** none.
- **API and events:** reaction ops in the sync batch.
- **UI:** none.
- **Repo placement:** `packages/core/src/reactions/merge.ts` (new)
- **Dependencies:** COL-990, COL-010
- **Acceptance:**
  - [ ] Merge is deterministic.
  - [ ] Offline adds survive.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No reaction merge exists.
- **Arabic and RTL:** None.

### COL-994 Reaction notifications

- **Parent / sub-features:** parent COL-990, children COL-994.1 to COL-994.2
- **What it does:** States when an author hears about reactions.
- **Rules and edge cases:**
  1. A reaction on your block raises one batched notice per 10 minutes (proposal).
  2. The notice lists counts, not names, by default.
  3. A member can mute reactions per workspace.
  4. Your own reactions never notify you.
  5. Reactions on blocks you did not write notify nobody.
  6. A test asserts batching into one notice.
- **Data:** mute flag; new migration, number assigned at implementation.
- **API and events:** none.
- **UI:** a notification setting.
- **Repo placement:** `packages/core/src/reactions/notify.ts` (new)
- **Dependencies:** COL-990
- **Acceptance:**
  - [ ] Batching works.
  - [ ] Mute works.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No reaction notice exists.
- **Arabic and RTL:** Counts use the locale digits.

### COL-995 Reaction limits and abuse

- **Parent / sub-features:** parent COL-990, children COL-995.1 to COL-995.2
- **What it does:** States how a page stops reaction floods.
- **Rules and edge cases:**
  1. A page holds at most 500 reactions in total (proposal).
  2. A member can add at most 30 reactions per minute (proposal).
  3. Over the limit returns a plain error with a retry time.
  4. A page owner can clear all reactions on a block.
  5. Clearing is logged in page history.
  6. A test asserts the 30 per minute cap.
- **Data:** none.
- **API and events:** error code `reaction_rate_limited`.
- **UI:** an inline error.
- **Repo placement:** `packages/core/src/reactions/limits.ts` (new)
- **Dependencies:** COL-990
- **Acceptance:**
  - [ ] Caps enforced.
  - [ ] Clear is logged.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No reaction limit exists.
- **Arabic and RTL:** Error text is translated.

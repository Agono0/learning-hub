# 09.65 Study pairs

Repo facts checked at commit 37105ab against `apps/worker/src/validation.ts` (`ROOM_MAX_PARTICIPANTS=50`, `WS_MAX_MESSAGE_CHARS=4096`). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. Two members agree to nudge each other. This is private to the pair.

### COL-680 Forming a pair

- **Parent / sub-features:** parent COL-164, children COL-680.1 to COL-680.2
- **What it does:** Two members agree to be study partners.
- **Rules and edge cases:**
  1. One member invites one other; both must accept.
  2. A member has at most 3 pairs (proposal).
  3. Pairing needs a shared workspace.
  4. Either side can end the pair at any time without telling the other why.
  5. Ending removes shared state on both sides.
  6. A test asserts mutual acceptance and the pair cap.
- **Data:** pair rows; new migration, number assigned at implementation.
- **API and events:** `POST /api/pairs`; event `pair.formed`.
- **UI:** a pair action on a member card.
- **Repo placement:** `packages/core/src/pairs/model.ts` (new).
- **Dependencies:** COL-164
- **Acceptance:**
  - [ ] Both accept.
  - [ ] Cap is 3.
  - [ ] Either can end.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No pairs exist.
- **Arabic and RTL:** None.

### COL-681 What a pair shares

- **Parent / sub-features:** parent COL-680, children COL-681.1 to COL-681.2
- **What it does:** States exactly what each partner sees.
- **Rules and edge cases:**
  1. A partner sees whether the other studied today, as yes or no.
  2. No counts, decks or cards are shown.
  3. A partner can turn their yes or no off, and the other sees nothing instead.
  4. Owners cannot see pair data.
  5. Pair data is excluded from workspace bundles (COL-441).
  6. A test asserts the yes or no limit.
- **Data:** none.
- **API and events:** none.
- **UI:** a status dot.
- **Repo placement:** `packages/core/src/pairs/share.ts` (new).
- **Dependencies:** COL-680, COL-441
- **Acceptance:**
  - [ ] Only yes or no.
  - [ ] Owners see nothing.
  - [ ] Off is possible.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No pair sharing exists.
- **Arabic and RTL:** The dot is direction neutral.

### COL-682 Nudges

- **Parent / sub-features:** parent COL-680, children COL-682.1 to COL-682.2
- **What it does:** A partner can send a short nudge.
- **Rules and edge cases:**
  1. A nudge is a fixed choice of 5 preset messages (proposal), no free text.
  2. A member can send at most 2 nudges per day to one partner (proposal).
  3. Quiet hours and focus hold nudges (COL-092, COL-621).
  4. A muted partner receives none and the sender is not told.
  5. Preset text is localized.
  6. A test asserts the preset-only rule and daily cap.
- **Data:** nudge rows.
- **API and events:** `POST /api/pairs/:id/nudge`.
- **UI:** a nudge menu.
- **Repo placement:** `packages/core/src/pairs/nudge.ts` (new).
- **Dependencies:** COL-680, COL-092
- **Acceptance:**
  - [ ] Presets only.
  - [ ] Cap is 2 a day.
  - [ ] Mutes are silent.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No nudge exists.
- **Arabic and RTL:** Presets exist in Arabic and English.

### COL-683 Pair chat

- **Parent / sub-features:** parent COL-680, children COL-683.1 to COL-683.2
- **What it does:** Optional short messages between the pair.
- **Rules and edge cases:**
  1. Messages are at most 4,096 characters, the same limit as room messages (`WS_MAX_MESSAGE_CHARS`).
  2. History keeps the last 200 messages (proposal).
  3. Content safety filtering applies.
  4. Either side can clear their own view.
  5. Ending the pair deletes the chat for both.
  6. A test asserts the limit and deletion.
- **Data:** message rows.
- **API and events:** `POST /api/pairs/:id/messages`.
- **UI:** a chat panel.
- **Repo placement:** `packages/core/src/pairs/chat.ts` (new).
- **Dependencies:** COL-680
- **Acceptance:**
  - [ ] Limit is 4,096.
  - [ ] Chat deletes on end.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] `WS_MAX_MESSAGE_CHARS` exists for rooms; pair chat does not.
- **Arabic and RTL:** Messages keep their own direction.

### COL-684 Pairs and removal from a workspace

- **Parent / sub-features:** parent COL-680, children COL-684.1 to COL-684.2
- **What it does:** States what happens when workspaces change.
- **Rules and edge cases:**
  1. A pair ends when no shared workspace remains.
  2. The remaining member sees the pair as ended, with no reason.
  3. Leaving one of several shared workspaces keeps the pair.
  4. A removed member cannot form new pairs there.
  5. Blocks end pairs at once.
  6. A test asserts the end with no shared workspace.
- **Data:** none.
- **API and events:** event `pair.ended`.
- **UI:** an ended state.
- **Repo placement:** `packages/core/src/pairs/membership.ts` (new).
- **Dependencies:** COL-680
- **Acceptance:**
  - [ ] Pairs end without shared workspaces.
  - [ ] No reason is shown.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No pair lifecycle exists.
- **Arabic and RTL:** None.

### COL-685 Pairs on several devices

- **Parent / sub-features:** parent COL-680, children COL-685.1 to COL-685.2
- **What it does:** States sync.
- **Rules and edge cases:**
  1. Pair state follows the member to all devices.
  2. Nudges arrive once per member, not per device.
  3. An offline device shows the last known state with an age note.
  4. Ending on one device ends everywhere on sync.
  5. Clock skew uses server time.
  6. A test asserts one nudge per member.
- **Data:** none.
- **API and events:** sync path.
- **UI:** an age note.
- **Repo placement:** `packages/core/src/pairs/sync.ts` (new).
- **Dependencies:** COL-680, HIS-034
- **Acceptance:**
  - [ ] One nudge per member.
  - [ ] End syncs.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No pair sync exists.
- **Arabic and RTL:** The note is Arabic-ready.

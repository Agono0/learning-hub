# 09.128 Channel invite tokens

Repo facts checked at commit 37105ab by reading packages/core/src/share-channels/engine.ts (INVITE_TOKEN_PREFIX, issueInviteToken, verifyInviteToken, canSubscribe). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. Tokens are computed, never stored.

### COL-1310 Invite token format

- **Parent / sub-features:** parent COL-010, children COL-1310.1 to COL-1310.2
- **What it does:** Pins the token a creator gives to invite someone to a channel.
- **Rules and edge cases:**
  1. A token is the prefix lh2. followed by exactly 22 base64url characters.
  2. The 22 characters are the first 16 bytes of an HMAC-SHA256 over the text lh-invite/v2: plus the channel id, keyed by the invite secret.
  3. The token depends on the channel id, so a token for one channel fails on another.
  4. Tokens are trimmed of surrounding spaces before checking.
  5. Tokens made before this format are refused with a re-issue message.
  6. A test asserts that a token for channel A fails for channel B.
- **Data:** none; tokens are computed, not stored.
- **API and events:** issueInviteToken and verifyInviteToken in the engine.
- **UI:** an invite token field with a copy action.
- **Repo placement:** `packages/core/src/share-channels/engine.ts`
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] Format exact.
  - [ ] Channel bound.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] engine.ts issues and verifies tokens in this format; no UI shows them.
- **Arabic and RTL:** The token is Latin text and is always shown left to right.

### COL-1311 Invite secret length

- **Parent / sub-features:** parent COL-1310, children COL-1311.1 to COL-1311.2
- **What it does:** Sets the shortest secret.
- **Rules and edge cases:**
  1. MIN_INVITE_SECRET_LENGTH is 8 characters.
  2. issueInviteToken throws an error when the secret is shorter.
  3. verifyInviteToken returns false for a short secret and does not throw.
  4. The HTTP and MCP schemas already require min 8, so the engine matches them.
  5. The UI refuses a short secret before calling the engine.
  6. A test asserts that verify returns false for a 7 character secret.
- **Data:** none.
- **API and events:** error text: invite secret must be at least 8 characters.
- **UI:** a secret field with a length hint.
- **Repo placement:** `packages/core/src/share-channels/engine.ts`
- **Dependencies:** COL-1310
- **Acceptance:**
  - [ ] Throw on issue.
  - [ ] False on verify.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] engine.ts enforces 8; no UI check exists.
- **Arabic and RTL:** The hint is translated and counts characters, not bytes.

### COL-1312 Link versus invite channels

- **Parent / sub-features:** parent COL-1310, children COL-1312.1 to COL-1312.2
- **What it does:** States the two visibility modes.
- **Rules and edge cases:**
  1. Visibility is link or invite.
  2. A link channel lets anyone holding the manifest subscribe.
  3. An invite channel needs a valid token.
  4. The visibility is set when the channel is created or migrated.
  5. Content type is deck or course.
  6. A test asserts that a link channel needs no token.
- **Data:** visibility field on the manifest.
- **API and events:** none.
- **UI:** a visibility choice.
- **Repo placement:** `packages/core/src/share-channels/engine.ts`
- **Dependencies:** COL-1310
- **Acceptance:**
  - [ ] Two modes.
  - [ ] Link open.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] ChannelVisibilitySchema allows link and invite; no UI.
- **Arabic and RTL:** Labels are translated.

### COL-1313 Refusal messages for invites

- **Parent / sub-features:** parent COL-1310, children COL-1313.1 to COL-1313.2
- **What it does:** Specifies the four refusal texts.
- **Rules and edge cases:**
  1. No token on an invite channel: the channel is invite-only and the person should ask the creator for a token.
  2. A token not in the lh2. format: older tokens stopped working, ask the creator to re-issue.
  3. A token that fails the check: it does not match this channel, and may predate the format change.
  4. Each message is a plain sentence and names the next step.
  5. A channel that allows the subscription returns no reason.
  6. A test asserts that each of the three refusals returns a different reason.
- **Data:** none.
- **API and events:** canSubscribe returns allowed and reason.
- **UI:** an inline reason under the token field.
- **Repo placement:** `packages/core/src/share-channels/engine.ts`
- **Dependencies:** COL-1310
- **Acceptance:**
  - [ ] Three reasons.
  - [ ] Next step named.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] canSubscribe returns these reasons in English; no UI.
- **Arabic and RTL:** The reasons are translated, with the token kept as Latin text.

### COL-1314 Subscriber side check

- **Parent / sub-features:** parent COL-1310, children COL-1314.1 to COL-1314.2
- **What it does:** States what a subscriber device can check alone.
- **Rules and edge cases:**
  1. A subscriber without the creator's secret can check only that a token is present and in format.
  2. In that case canSubscribe allows the subscription and leaves real verification to the creator.
  3. The creator device verifies with the secret and the channel id.
  4. A format error is caught on the subscriber device before any network call.
  5. The subscriber is not told that real verification is pending (proposal: tell them).
  6. A test asserts that a well formed token is allowed without a secret.
- **Data:** none.
- **API and events:** none.
- **UI:** a pending check note.
- **Repo placement:** `packages/core/src/share-channels/engine.ts`
- **Dependencies:** COL-1310
- **Acceptance:**
  - [ ] Format caught early.
  - [ ] Note shown.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] canSubscribe allows a well formed token without a secret; no note exists.
- **Arabic and RTL:** Note text is translated.

### COL-1315 Constant time comparison

- **Parent / sub-features:** parent COL-1310, children COL-1315.1 to COL-1315.2
- **What it does:** Keeps token checks safe from timing.
- **Rules and edge cases:**
  1. verifyInviteToken compares with constantTimeEqual.
  2. The comparison is on the full token text.
  3. A wrong token takes the same time as a near match.
  4. Verification never logs the token.
  5. A refused check does not reveal which part was wrong.
  6. A test asserts that the compare helper is used.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/share-channels/engine.ts`
- **Dependencies:** COL-1310
- **Acceptance:**
  - [ ] Constant time used.
  - [ ] No token in logs.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] engine.ts uses constantTimeEqual in verifyInviteToken.
- **Arabic and RTL:** None.

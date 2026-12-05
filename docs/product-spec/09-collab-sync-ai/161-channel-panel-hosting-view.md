# 09.161 Channel panel hosting view

Repo facts checked at commit 37105ab by reading apps/web/src/components/ShareChannelsPanel.tsx lines 900 to 1117. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### COL-1640 Hosted channel row

- **Parent / sub-features:** parent COL-1630, children COL-1640.1 to COL-1640.2
- **What it does:** States the buttons on a hosted channel.
- **Rules and edge cases:**
  1. Each hosted row shows the title, the channel id and the version.
  2. The buttons are Browse, Invite, Analytics, Proposals and Unhost.
  3. Browse is a link to the shared detail page with the channel id encoded in the query.
  4. Invite toggles the invite panel for that row and clears any shown token.
  5. The hosting tab lists a short note that hosted channels can be fetched over HTTP and accept proposals.
  6. A test asserts the encoded link.
- **Data:** hosted list.
- **API and events:** ShareChannelsPanel.
- **UI:** a row.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`
- **Dependencies:** COL-1630
- **Acceptance:**
  - [ ] Five buttons.
  - [ ] Encoded link.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the hosting tab renders this.
- **Arabic and RTL:** Button order follows the reading direction.

### COL-1641 Invite panel

- **Parent / sub-features:** parent COL-1640, children COL-1641.1 to COL-1641.2
- **What it does:** States the invite token form.
- **Rules and edge cases:**
  1. The panel asks for an invite secret of at least 8 characters.
  2. The text says rotating the secret invalidates every outstanding token.
  3. Issue token shows the token, wrapped for long text.
  4. A note says to copy it now because it is not stored.
  5. The secret is cleared after a token is issued.
  6. A test asserts the clear and the note.
- **Data:** none stored.
- **API and events:** action invite.
- **UI:** a token.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`
- **Dependencies:** COL-1640
- **Acceptance:**
  - [ ] Not stored.
  - [ ] Secret cleared.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] issueInvite and the panel do this; the rotation claim is the panel's own text.
- **Arabic and RTL:** The token is Latin text.

### COL-1642 Invite button on every channel

- **Parent / sub-features:** parent COL-1641, children COL-1642.1 to COL-1642.2
- **What it does:** States a mismatch with the visibility.
- **Rules and edge cases:**
  1. The Invite button shows on every hosted row, even for link channels.
  2. The panel text says it is for invite-only channels.
  3. A token for a link channel is accepted but not needed.
  4. The hosted list row has no visibility field, so the panel could not hide the button without a new field.
  5. Showing the button only for invite channels is proposed.
  6. A test documents that a link channel shows the button.
- **Data:** hosted list.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`
- **Dependencies:** COL-1641
- **Acceptance:**
  - [ ] Always shown.
  - [ ] No visibility field.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] HostedChannel has no visibility and the button is unconditional.
- **Arabic and RTL:** None.

### COL-1643 Analytics block

- **Parent / sub-features:** parent COL-1640, children COL-1643.1 to COL-1643.2
- **What it does:** States what the analytics view shows.
- **Rules and edge cases:**
  1. The first line shows the version, the item count, lifetime added, removed and changed, and churn as a whole percent.
  2. The second line shows proposal totals, open, accepted and declined.
  3. Top contributors are listed as handle with the accepted count, only when there are any.
  4. A failed load shows Could not load analytics for that channel.
  5. The block stays until the page reloads.
  6. A test asserts the percent rounding.
- **Data:** analytics.
- **API and events:** action host-analytics.
- **UI:** two lines.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`
- **Dependencies:** COL-1640
- **Acceptance:**
  - [ ] Rounded percent.
  - [ ] Top list optional.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the render is read; hostedChannelAnalytics returns an analytics field (checked in share-channel-analytics.ts).
- **Arabic and RTL:** Numbers follow the locale digits.

### COL-1644 Proposal inbox rows

- **Parent / sub-features:** parent COL-1640, children COL-1644.1 to COL-1644.2
- **What it does:** States what a proposal row shows.
- **Rules and edge cases:**
  1. The row shows the title, author handle, base version and the count of changes.
  2. An accepted one adds accepted as and the version.
  3. A note shows when present.
  4. A status badge shows open, accepted or declined, with the accent tone for open and success for accepted.
  5. Accept and Decline show only while the proposal is open.
  6. A test asserts the buttons by status.
- **Data:** proposals.
- **API and events:** ShareChannelsPanel.
- **UI:** a list.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`
- **Dependencies:** COL-1640
- **Acceptance:**
  - [ ] By status.
  - [ ] Note optional.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the inbox renders this.
- **Arabic and RTL:** Notes may be Arabic.

### COL-1645 Proposal form hints

- **Parent / sub-features:** parent COL-1640, children COL-1645.1 to COL-1645.2
- **What it does:** States the form below the inbox.
- **Rules and edge cases:**
  1. The form has Your handle, Proposal title, Note and an operations JSON box.
  2. The label of the box shows an upsert and a remove example.
  3. An empty inbox says No proposals yet.
  4. The form shows under the open inbox only.
  5. Submit proposal runs COL-1622.
  6. A test asserts the example text.
- **Data:** form state.
- **API and events:** ShareChannelsPanel.
- **UI:** a form.
- **Repo placement:** `apps/web/src/components/ShareChannelsPanel.tsx`
- **Dependencies:** COL-1640
- **Acceptance:**
  - [ ] Examples shown.
  - [ ] Inbox only.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the proposal form renders this.
- **Arabic and RTL:** Inputs accept right to left text.

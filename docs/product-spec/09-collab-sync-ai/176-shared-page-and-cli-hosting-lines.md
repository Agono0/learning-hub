# 09.176 Shared page and CLI hosting lines

Repo facts checked at commit 37105ab by reading apps/web/app/shared/page.tsx and apps/cli/src/commands/share-channels.ts lines 470 to 790. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### COL-1790 The Shared Materials page

- **Parent / sub-features:** parent COL-1610, children COL-1790.1 to COL-1790.2
- **What it does:** States what the page holds.
- **Rules and edge cases:**
  1. The page has a header, the updates banner and the panel, in that order.
  2. The header says to publish decks and courses as versioned channels and that subscribers merge updates without losing their own notes.
  3. The banner renders nothing when no subscription has a host.
  4. The page comment says manifests move as pasted JSON and that storage is the browser until a sync transport lands.
  5. A sync transport has since landed in the server and CLI, but the page still uses the browser store, so that comment is out of date.
  6. A test asserts the order of the three parts.
- **Data:** none.
- **API and events:** /shared.
- **UI:** a page.
- **Repo placement:** `apps/web/app/shared/page.tsx`
- **Dependencies:** COL-1610
- **Acceptance:**
  - [ ] Three parts.
  - [ ] Old comment.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] page.tsx renders the three parts.
- **Arabic and RTL:** Header flips right to left.

### COL-1791 CLI host list and get

- **Parent / sub-features:** parent COL-1750, children COL-1791.1 to COL-1791.2
- **What it does:** States the host read commands.
- **Rules and edge cases:**
  1. host-list prints a header with the count and one line per channel with id, version and title.
  2. host-get needs --channel; without it the usage line and exit code 1.
  3. A channel not hosted prints channel not hosted here and exit code 1.
  4. host-get prints the manifest as JSON, compact with --json and indented by 2 otherwise.
  5. The JSON form of host-list is ok and the channels.
  6. A test asserts the indent rule.
- **Data:** hosted channels.
- **API and events:** host-list, host-get.
- **UI:** CLI.
- **Repo placement:** `apps/cli/src/commands/share-channels.ts`
- **Dependencies:** COL-1750
- **Acceptance:**
  - [ ] Indent by flag.
  - [ ] Exit 1 on miss.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the cases print this.
- **Arabic and RTL:** None.

### COL-1792 CLI host publish and unhost

- **Parent / sub-features:** parent COL-1791, children COL-1792.1 to COL-1792.2
- **What it does:** States the update commands.
- **Rules and edge cases:**
  1. host-publish needs --channel and items from --data or --file; the changelog flag is optional.
  2. A refusal prints the error and exit code 1.
  3. Success prints the channel and its new version; the JSON form returns ok and the version only.
  4. host-unhost needs --channel and prints that the channel is unhosted.
  5. The JSON form of unhost is ok true.
  6. A test asserts the version line.
- **Data:** hosted channels.
- **API and events:** host-publish, host-unhost.
- **UI:** CLI.
- **Repo placement:** `apps/cli/src/commands/share-channels.ts`
- **Dependencies:** COL-1791
- **Acceptance:**
  - [ ] Version only in JSON.
  - [ ] Exit 1 on refusal.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the cases print this.
- **Arabic and RTL:** None.

### COL-1793 CLI propose

- **Parent / sub-features:** parent COL-1791, children COL-1793.1 to COL-1793.2
- **What it does:** States the propose command.
- **Rules and edge cases:**
  1. It needs --channel, --author, --title and operations from --data or --file; the note is optional.
  2. A refusal prints the error and exit code 1.
  3. Success prints the proposal id, the channel and the base version.
  4. The JSON form returns ok and the proposal.
  5. The author is typed, not checked.
  6. A test asserts the success line.
- **Data:** proposals.
- **API and events:** propose.
- **UI:** CLI.
- **Repo placement:** `apps/cli/src/commands/share-channels.ts`
- **Dependencies:** COL-1791
- **Acceptance:**
  - [ ] Author typed.
  - [ ] Id printed.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the propose case prints this.
- **Arabic and RTL:** None.

### COL-1794 CLI proposal list

- **Parent / sub-features:** parent COL-1791, children COL-1794.1 to COL-1794.2
- **What it does:** States the list lines.
- **Rules and edge cases:**
  1. It needs --channel; --status may be open, accepted or declined.
  2. The status value is cast without a check, so another value matches no rows.
  3. The header shows the channel and the count.
  4. Each line shows the status, the first 8 characters of the id, the base version, the author and the title.
  5. A short id cannot be passed back to proposal-decide, which needs the full id.
  6. A test asserts the short id line.
- **Data:** proposals.
- **API and events:** proposals.
- **UI:** CLI.
- **Repo placement:** `apps/cli/src/commands/share-channels.ts`
- **Dependencies:** COL-1791
- **Acceptance:**
  - [ ] Short id.
  - [ ] No status check.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the proposals case prints this.
- **Arabic and RTL:** None.

### COL-1795 CLI decide

- **Parent / sub-features:** parent COL-1791, children COL-1795.1 to COL-1795.2
- **What it does:** States the decision command.
- **Rules and edge cases:**
  1. It needs --proposal and --decision of accept or decline; anything else prints the usage line and exit code 1.
  2. A refusal prints the error and exit code 1.
  3. An accept prints the new channel version.
  4. A decline prints Proposal declined.
  5. The JSON form returns ok and the proposal.
  6. A test asserts the two lines.
- **Data:** proposals.
- **API and events:** proposal-decide.
- **UI:** CLI.
- **Repo placement:** `apps/cli/src/commands/share-channels.ts`
- **Dependencies:** COL-1791
- **Acceptance:**
  - [ ] Two words.
  - [ ] Full id.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the proposal-decide case prints this.
- **Arabic and RTL:** None.

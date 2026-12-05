# 09.172 Channel CLI outputs

Repo facts checked at commit 37105ab by reading apps/cli/src/commands/share-channels.ts lines 200 to 470. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### COL-1750 CLI invite command

- **Parent / sub-features:** parent COL-1650, children COL-1750.1 to COL-1750.2
- **What it does:** States the rules of the CLI invite.
- **Rules and edge cases:**
  1. It needs --channel and --secret; a missing one prints the usage line and sets exit code 1.
  2. A secret shorter than 8 characters prints a message and sets exit code 1.
  3. The token is printed with the channel id.
  4. A note says to rotate the secret to revoke every token.
  5. With --json it prints ok, the channel id and the token.
  6. A test asserts the 8 character rule.
- **Data:** none.
- **API and events:** share-channels invite.
- **UI:** CLI.
- **Repo placement:** `apps/cli/src/commands/share-channels.ts`
- **Dependencies:** COL-1650
- **Acceptance:**
  - [ ] 8 chars.
  - [ ] Rotate note.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the invite case does this.
- **Arabic and RTL:** None.

### COL-1751 CLI status text

- **Parent / sub-features:** parent COL-1750, children COL-1751.1 to COL-1751.2
- **What it does:** States the status output.
- **Rules and edge cases:**
  1. With an update pending it says Update available with the local and channel versions and how many behind.
  2. Otherwise it says Up to date at the local version.
  3. The count is the channel version minus the local version.
  4. The JSON form has ok, pending and both versions.
  5. Input is a manifest, a channel id and the local version.
  6. A test asserts the behind count.
- **Data:** none.
- **API and events:** share-channels status.
- **UI:** CLI.
- **Repo placement:** `apps/cli/src/commands/share-channels.ts`
- **Dependencies:** COL-1750
- **Acceptance:**
  - [ ] Subtraction.
  - [ ] Two forms.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the status case does this.
- **Arabic and RTL:** None.

### COL-1752 CLI describe output

- **Parent / sub-features:** parent COL-1750, children COL-1752.1 to COL-1752.2
- **What it does:** States the describe lines.
- **Rules and edge cases:**
  1. It prints the title and id, then type, author, visibility, current version and created time.
  2. Then one line per version with the version, publish time, item count and changelog.
  3. The JSON form returns the whole manifest, unlike the server describe which returns a summary.
  4. The manifest is checked by the schema first.
  5. A bad manifest throws.
  6. A test asserts the version lines.
- **Data:** none.
- **API and events:** share-channels describe.
- **UI:** CLI.
- **Repo placement:** `apps/cli/src/commands/share-channels.ts`
- **Dependencies:** COL-1750
- **Acceptance:**
  - [ ] Version lines.
  - [ ] Full JSON.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the describe case does this.
- **Arabic and RTL:** Times shown as stored.

### COL-1753 CLI subscriptions list

- **Parent / sub-features:** parent COL-1750, children COL-1753.1 to COL-1753.2
- **What it does:** States the roster output.
- **Rules and edge cases:**
  1. The header shows the number of subscriptions.
  2. Each line shows the channel id, the local version, the title or (untitled) and the author handle or a question mark.
  3. A pending one adds how many updates wait, from the seen version minus the local version.
  4. The JSON form returns the roster rows.
  5. The list is the database roster, not the browser one.
  6. A test asserts the untitled fallback.
- **Data:** roster.
- **API and events:** share-channels subscriptions.
- **UI:** CLI.
- **Repo placement:** `apps/cli/src/commands/share-channels.ts`
- **Dependencies:** COL-1750
- **Acceptance:**
  - [ ] Fallbacks.
  - [ ] db roster.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the subscriptions case does this.
- **Arabic and RTL:** Handles may be Arabic.

### COL-1754 CLI host output

- **Parent / sub-features:** parent COL-1750, children COL-1754.1 to COL-1754.2
- **What it does:** States what host prints.
- **Rules and edge cases:**
  1. The data is read from --data, --file or stdin, checked by the manifest schema.
  2. A refused host prints the error and sets exit code 1.
  3. Success prints that the channel is hosted at its version.
  4. The JSON form prints only ok true, not the manifest.
  5. The same call does not check checksums (COL-1690).
  6. A test asserts the JSON body.
- **Data:** hosted channels.
- **API and events:** share-channels host.
- **UI:** CLI.
- **Repo placement:** `apps/cli/src/commands/share-channels.ts`
- **Dependencies:** COL-1690
- **Acceptance:**
  - [ ] Short JSON.
  - [ ] No checksum.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the host case does this.
- **Arabic and RTL:** None.

### COL-1755 CLI library publish limits

- **Parent / sub-features:** parent COL-1750, children COL-1755.1 to COL-1755.2
- **What it does:** States what the CLI cannot do.
- **Rules and edge cases:**
  1. The flags are channel, author, deck or course, visibility, title and changelog.
  2. The visibility defaults to link and is cast without a check.
  3. A deck id or course id must be a whole number of at least 1.
  4. There is no manifest flag, so the CLI cannot publish an update of a deck channel.
  5. There is no description flag.
  6. A test asserts the default visibility.
- **Data:** library.
- **API and events:** share-channels publish-from-library.
- **UI:** CLI.
- **Repo placement:** `apps/cli/src/commands/share-channels.ts`
- **Dependencies:** COL-1750
- **Acceptance:**
  - [ ] No update path.
  - [ ] No description.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the case builds only the create calls.
- **Arabic and RTL:** None.

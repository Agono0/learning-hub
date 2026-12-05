# 12.105 Channel CLI history lines

Repo facts checked at commit 37105ab by reading apps/cli/src/commands/share-channels.ts lines 200 to 470 and 620 to 680 by case names. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### HIS-1110 CLI subscribe output

- **Parent / sub-features:** parent HIS-1100, children HIS-1110.1 to HIS-1110.2
- **What it does:** States what the CLI subscribe prints.
- **Rules and edge cases:**
  1. Success prints the channel id and title, then the version with the item count.
  2. The host line shows only when a host was given.
  3. The JSON form has the subscription and the item count, without the local version field the server adds.
  4. Failures go to stderr with exit code 1.
  5. The three failure texts match the server texts.
  6. A test asserts the JSON fields.
- **Data:** subscription.
- **API and events:** share-channels subscribe.
- **UI:** CLI.
- **Repo placement:** `apps/cli/src/commands/share-channels.ts`
- **Dependencies:** HIS-1100
- **Acceptance:**
  - [ ] Same texts.
  - [ ] JSON smaller.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the subscribe case prints this.
- **Arabic and RTL:** None.

### HIS-1111 CLI import output

- **Parent / sub-features:** parent HIS-1110, children HIS-1111.1 to HIS-1111.2
- **What it does:** States the import lines.
- **Rules and edge cases:**
  1. A course import prints the course slug.
  2. A deck import prints the deck name, new count and updated count.
  3. A failed import prints the error and sets exit code 1.
  4. The unchanged cards are not counted in the line.
  5. A re-import with no change prints 0 new, 0 updated.
  6. A test asserts the zero line.
- **Data:** none.
- **API and events:** share-channels import.
- **UI:** CLI.
- **Repo placement:** `apps/cli/src/commands/share-channels.ts`
- **Dependencies:** HIS-1110
- **Acceptance:**
  - [ ] Two forms.
  - [ ] Zero line.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the import case prints this.
- **Arabic and RTL:** None.

### HIS-1112 CLI publish output

- **Parent / sub-features:** parent HIS-1110, children HIS-1112.1 to HIS-1112.2
- **What it does:** States the publish lines.
- **Rules and edge cases:**
  1. The line shows the channel id, the version and the item count of the first version.
  2. A skipped note shows how many cards were not transportable.
  3. The skipped card ids are only in the JSON form.
  4. The manifest is printed only with --json.
  5. Without --json the member has no manifest to copy (proposal: write to a file).
  6. A test asserts the note.
- **Data:** none.
- **API and events:** share-channels publish-from-library.
- **UI:** CLI.
- **Repo placement:** `apps/cli/src/commands/share-channels.ts`
- **Dependencies:** HIS-1110
- **Acceptance:**
  - [ ] Manifest in JSON only.
  - [ ] Skip count.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the publish case prints this.
- **Arabic and RTL:** None.

### HIS-1113 Failure messages match the server

- **Parent / sub-features:** parent HIS-1110, children HIS-1113.1 to HIS-1113.2
- **What it does:** States the shared texts.
- **Rules and edge cases:**
  1. The CLI prints the same error texts as the server routes for subscribe.
  2. So an agent, a script and the app see one wording.
  3. A rename in one place needs a rename in all.
  4. Codes are not shared (proposal: add them).
  5. A test compares the texts across surfaces (proposal).
  6. Until then the match is by hand.
- **Data:** none.
- **API and events:** CLI, server.
- **UI:** error text.
- **Repo placement:** `apps/cli/src/commands/share-channels.ts`
- **Dependencies:** HIS-1110
- **Acceptance:**
  - [ ] Same wording.
  - [ ] By hand.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] read in the CLI and in routes/share-channels.ts.
- **Arabic and RTL:** None.

### HIS-1114 Roster pending text

- **Parent / sub-features:** parent HIS-1110, children HIS-1114.1 to HIS-1114.2
- **What it does:** States how waiting updates are told.
- **Rules and edge cases:**
  1. The CLI roster says how many updates wait only when the pending flag is set.
  2. The count is the seen version minus the local version.
  3. The seen version comes from the last check of the host.
  4. A channel never checked shows no waiting count.
  5. A sync-all run is what refreshes the seen version.
  6. A test asserts no count without a check.
- **Data:** roster.
- **API and events:** share-channels subscriptions.
- **UI:** CLI.
- **Repo placement:** `apps/cli/src/commands/share-channels.ts`
- **Dependencies:** HIS-1110
- **Acceptance:**
  - [ ] Seen minus local.
  - [ ] Needs a check.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the subscriptions case and the roster fields show this.
- **Arabic and RTL:** None.

### HIS-1115 Collections have no CLI import

- **Parent / sub-features:** parent HIS-1110, children HIS-1115.1 to HIS-1115.2
- **What it does:** States a surface gap.
- **Rules and edge cases:**
  1. The CLI has collection save, list, get and delete.
  2. It has no command that subscribes to every channel of a collection.
  3. Only the browser panel does that.
  4. The plan helper exists in core but has no caller.
  5. A collection-subscribe command is proposed.
  6. A test documents the gap.
- **Data:** none.
- **API and events:** CLI.
- **UI:** none.
- **Repo placement:** `apps/cli/src/commands/share-channels.ts`
- **Dependencies:** HIS-1110
- **Acceptance:**
  - [ ] Panel only.
  - [ ] Helper unused.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the case list and the grep for the helper show this.
- **Arabic and RTL:** None.

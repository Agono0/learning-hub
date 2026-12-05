# 09.177 Channel CLI sync commands

Repo facts checked at commit 37105ab by reading apps/cli/src/commands/share-channels.ts lines 676 to 790. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### COL-1800 CLI sync routing

- **Parent / sub-features:** parent COL-1750, children COL-1800.1 to COL-1800.2
- **What it does:** States how sync commands are dispatched.
- **Rules and edge cases:**
  1. The commands sync, sync-all and sync-records go to a separate async handler.
  2. Every other subcommand goes to the synchronous handler.
  3. The registry usage line lists sync, sync-all and sync-records but not the host, proposal or collection commands.
  4. An unknown sync subcommand prints unknown subcommand and exit code 1.
  5. The command description says create, publish, apply, verify only.
  6. A test asserts the routing list.
- **Data:** none.
- **API and events:** registry.
- **UI:** CLI.
- **Repo placement:** `apps/cli/src/commands/share-channels.ts`
- **Dependencies:** COL-1750
- **Acceptance:**
  - [ ] Two handlers.
  - [ ] Short usage.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] shareChannelCommands routes this way.
- **Arabic and RTL:** None.

### COL-1801 CLI sync one channel

- **Parent / sub-features:** parent COL-1800, children COL-1801.1 to COL-1801.2
- **What it does:** States the one channel sync.
- **Rules and edge cases:**
  1. It needs the channel id as the second word.
  2. It refuses when there is no local subscription, with exit code 1.
  3. The host is the --host flag, else the recorded host, else none.
  4. The transport options of COL-1650 are not passed.
  5. The JSON form returns ok as not failed and the record.
  6. A test asserts the host order.
- **Data:** sync log.
- **API and events:** share-channels sync.
- **UI:** CLI.
- **Repo placement:** `apps/cli/src/commands/share-channels.ts`
- **Dependencies:** COL-1800
- **Acceptance:**
  - [ ] --host flag.
  - [ ] No options.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] shareChannelsSyncCommand does this.
- **Arabic and RTL:** None.

### COL-1802 CLI sync result lines and exit code

- **Parent / sub-features:** parent COL-1801, children COL-1802.1 to COL-1802.2
- **What it does:** States the result text and the exit code.
- **Rules and edge cases:**
  1. An updated sync prints the channel and the two versions.
  2. An already current one prints that it is current at the version.
  3. A failed one prints Sync failed with the error message.
  4. A failed sync does not set exit code 1, so a script sees success.
  5. A non zero exit on failure is proposed.
  6. A test asserts exit code 0 on a failed sync today.
- **Data:** sync log.
- **API and events:** share-channels sync.
- **UI:** CLI.
- **Repo placement:** `apps/cli/src/commands/share-channels.ts`
- **Dependencies:** COL-1801
- **Acceptance:**
  - [ ] Exit stays 0.
  - [ ] Three lines.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] only the text branch differs; no exitCode set.
- **Arabic and RTL:** None.

### COL-1803 CLI sync all

- **Parent / sub-features:** parent COL-1800, children COL-1803.1 to COL-1803.2
- **What it does:** States the all channels sync.
- **Rules and edge cases:**
  1. It syncs every roster row and prints a summary line with checked, updated, current and failed counts.
  2. It lists each channel that was not already current, with its outcome.
  3. The JSON form returns ok true, the summary and the records.
  4. Exit code stays 0 even when channels failed.
  5. Channels without a host are handled inside the helper (not read).
  6. A test asserts the summary line.
- **Data:** sync log.
- **API and events:** share-channels sync-all.
- **UI:** CLI.
- **Repo placement:** `apps/cli/src/commands/share-channels.ts`
- **Dependencies:** COL-1800
- **Acceptance:**
  - [ ] Summary line.
  - [ ] Exit 0.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] the command code is read; the helper handling of hostless rows was not.
- **Arabic and RTL:** None.

### COL-1804 CLI sync records

- **Parent / sub-features:** parent COL-1800, children COL-1804.1 to COL-1804.2
- **What it does:** States the history lines.
- **Rules and edge cases:**
  1. The header shows the channel and the number of records.
  2. Each line shows the time, outcome, from and to versions and the error message in brackets when there is one.
  3. The CLI passes no limit, so the helper's default of 20 applies.
  4. The JSON form returns ok and the records.
  5. No filter by outcome exists.
  6. A test asserts the line format.
- **Data:** sync log.
- **API and events:** share-channels sync-records.
- **UI:** CLI.
- **Repo placement:** `apps/cli/src/commands/share-channels.ts`
- **Dependencies:** COL-1800
- **Acceptance:**
  - [ ] Default 20.
  - [ ] No filter.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the sync-records branch prints this.
- **Arabic and RTL:** Times shown as stored.

### COL-1805 CLI flags are not validated

- **Parent / sub-features:** parent COL-1800, children COL-1805.1 to COL-1805.2
- **What it does:** States the thin checks.
- **Rules and edge cases:**
  1. The visibility flag of library publish is cast without a check.
  2. The status flag of proposals is cast without a check.
  3. The decision flag is checked.
  4. Numeric flags use the shared number helper with integer and minimum rules.
  5. A bad value should name the allowed values (proposal).
  6. A test asserts that a bad status returns an empty list today.
- **Data:** none.
- **API and events:** CLI.
- **UI:** CLI.
- **Repo placement:** `apps/cli/src/commands/share-channels.ts`
- **Dependencies:** COL-1800
- **Acceptance:**
  - [ ] Two casts.
  - [ ] Two checked.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the casts and checks are read.
- **Arabic and RTL:** None.

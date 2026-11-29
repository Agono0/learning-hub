# 12.107 Channel history across surfaces

Repo facts checked at commit 37105ab by reading the CLI sync and proposal commands and apps/web/app/shared/page.tsx. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### HIS-1130 CLI history text

- **Parent / sub-features:** parent HIS-1120, children HIS-1130.1 to HIS-1130.2
- **What it does:** States the history the CLI can print.
- **Rules and edge cases:**
  1. sync-records prints the last records with time, outcome and versions.
  2. proposals prints the inbox with status and base version.
  3. describe prints every version with time, item count and changelog.
  4. There is no command to print the changes between two versions as ids except diff.
  5. diff needs a manifest and two versions.
  6. A test asserts that describe lists every version.
- **Data:** none.
- **API and events:** CLI.
- **UI:** CLI.
- **Repo placement:** `apps/cli/src/commands/share-channels.ts`
- **Dependencies:** HIS-1120
- **Acceptance:**
  - [ ] Three views.
  - [ ] Diff separate.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the three commands print these.
- **Arabic and RTL:** Times shown as stored.

### HIS-1131 A failed sync leaves exit code 0

- **Parent / sub-features:** parent HIS-1130, children HIS-1131.1 to HIS-1131.2
- **What it does:** States the effect on scripts.
- **Rules and edge cases:**
  1. A cron job running sync sees success after a failed sync.
  2. The failure is in the log row and in the text.
  3. A script must read the JSON ok field to know.
  4. A non zero exit is proposed.
  5. sync-all behaves the same.
  6. A test documents the exit code.
- **Data:** sync log.
- **API and events:** share-channels sync.
- **UI:** none.
- **Repo placement:** `apps/cli/src/commands/share-channels.ts`
- **Dependencies:** HIS-1130
- **Acceptance:**
  - [ ] Script blind.
  - [ ] JSON ok works.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] no exitCode is set on the failure branch.
- **Arabic and RTL:** None.

### HIS-1132 Short proposal ids

- **Parent / sub-features:** parent HIS-1130, children HIS-1132.1 to HIS-1132.2
- **What it does:** States the id display limit.
- **Rules and edge cases:**
  1. The list shows the first 8 characters of a proposal id.
  2. The decide command needs the whole id.
  3. A member must read the whole id from the JSON form.
  4. Accepting a short id prefix is proposed.
  5. The id is a random value, so a prefix is unique in practice but not checked.
  6. A test asserts that a short id is refused.
- **Data:** proposals.
- **API and events:** proposals, proposal-decide.
- **UI:** none.
- **Repo placement:** `apps/cli/src/commands/share-channels.ts`
- **Dependencies:** HIS-1130
- **Acceptance:**
  - [ ] 8 chars shown.
  - [ ] Full needed.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the list slices the id and the decide takes it as given.
- **Arabic and RTL:** Ids stay Latin.

### HIS-1133 Page copy that is out of date

- **Parent / sub-features:** parent HIS-1130, children HIS-1133.1 to HIS-1133.2
- **What it does:** States a stale comment.
- **Rules and edge cases:**
  1. The page comment says storage is the browser until a sync transport lands.
  2. A transport and the sync log exist in the server, the CLI and the MCP tools.
  3. The web page uses none of them for subscriptions.
  4. The comment should say that web subscriptions are browser only by choice or by gap.
  5. This is documentation only, not a code change.
  6. A test is not needed.
- **Data:** none.
- **API and events:** page.
- **UI:** none.
- **Repo placement:** `apps/web/app/shared/page.tsx`
- **Dependencies:** HIS-1130
- **Acceptance:**
  - [ ] Stale.
  - [ ] Doc only.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] page.tsx header comment read.
- **Arabic and RTL:** None.

### HIS-1134 Header promise versus behavior

- **Parent / sub-features:** parent HIS-1130, children HIS-1134.1 to HIS-1134.2
- **What it does:** States how the page header holds up.
- **Rules and edge cases:**
  1. The header says subscribers merge updates without losing their own notes.
  2. The banner path keeps learner state through the merge.
  3. The paste subscribe tab resets it for an existing channel (HIS-1040).
  4. The update tab drops the host and token (HIS-1041).
  5. So the promise holds for the banner path only.
  6. A test asserts the banner path keeps learner state.
- **Data:** none.
- **API and events:** page.
- **UI:** none.
- **Repo placement:** `apps/web/app/shared/page.tsx`
- **Dependencies:** HIS-1130
- **Acceptance:**
  - [ ] Promise partly true.
  - [ ] Banner path ok.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] read across the page, banner and panel.
- **Arabic and RTL:** None.

### HIS-1135 One view of all history in one place

- **Parent / sub-features:** parent HIS-1130, children HIS-1135.1 to HIS-1135.2
- **What it does:** States a gap across surfaces.
- **Rules and edge cases:**
  1. Sync history is in the database log.
  2. Version history is in the manifest and the detail page.
  3. Proposal history is in the proposals table and the inbox.
  4. Import has no history (HIS-1070).
  5. A single channel timeline joining them is proposed.
  6. A test is not possible until the timeline exists.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/app/shared/page.tsx`
- **Dependencies:** HIS-1130
- **Acceptance:**
  - [ ] Four stores.
  - [ ] No timeline.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] derived from the entries above, all read.
- **Arabic and RTL:** None.

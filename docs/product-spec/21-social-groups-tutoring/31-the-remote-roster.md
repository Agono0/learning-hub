# 21.31 The remote league roster

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/leagues/remote-roster.ts` (148 lines, header and first part read): a read model for a remote league's public state, shared by the web panel and the CLI; the reply comes from another server and is treated as untrusted: parsed with a strict schema, names cleaned and capped, anything unexpected gives null instead of a throw; members are listed alphabetically, never ranked; points are local activity scoring from signed mutations, not a skill measure; `MAX_ROSTER_ROWS` 200, `MAX_MOD_ROWS` 20, name cap 40; a player has a handle up to 64, season points up to 10 million, duels won and lost; league title 1 to 200 characters; at most 1000 players parsed; `cleanName` (line 75), `parseRemoteRoster` (line 87), `describeRosterLines` (line 125).

### SOC-2443 Alphabetical, never ranked

- **Parent / sub-features:** SOC-2419 area 21.
- **What it does:** A roster lists members in alphabetical order and shows no position.
- **Rules and edge cases:**
  - 1. 1. The roster is sorted by handle.
  - 2. 2. No rank number or medal is shown.
  - 3. 3. Points are shown as activity points, not as skill.
  - 4. 4. The help says points are local activity scoring from signed actions.
  - 5. 5. Sorting by points is not offered.
  - 6. 6. Sorting is case-insensitive and stable.
  - 7. 7. Arabic handles sort by the learner's locale, `[unverified]` locale handling in the code.
  - 8. 8. A test with three handles asserts alphabetical order regardless of points.
- **Data:** none stored.
- **API and events:** none.
- **UI:** a member list.
- **Repo placement:** `packages/core/src/leagues/remote-roster.ts:87`.
- **Dependencies:** SOC-2419.
- **Acceptance:**
  - [ ] No rank is shown.
  - [ ] Order is alphabetical.
- **Test plan:** an order test; a no-rank test; a locale test.
- **Sources:** `packages/core/src/leagues/remote-roster.ts:1` to `:9`.
- **Baseline:** `[x]` stated by the header, locale `[unverified]`.
- **Arabic and RTL:** Sorting uses the interface language collation.

### SOC-2444 A reply from another server is untrusted

- **Parent / sub-features:** SOC-2443.
- **What it does:** The roster parser treats the reply as hostile data.
- **Rules and edge cases:**
  - 1. 1. The reply is parsed with a strict schema.
  - 2. 2. Anything unexpected gives null and not an exception.
  - 3. 3. A string field has length caps: handle 64, title 200, name 40.
  - 4. 4. Numbers are non-negative integers, season points up to 10,000,000.
  - 5. 5. The list of players is capped at 1000 at parse and 200 rows when shown.
  - 6. 6. Extra fields are ignored.
  - 7. 7. Reply text is never run and never shown as markup.
  - 8. 8. A test feeds a 1001 player reply and a negative points reply and asserts null for each.
- **Data:** none.
- **API and events:** none.
- **UI:** a could not read this league message on null.
- **Repo placement:** `packages/core/src/leagues/remote-roster.ts:87`.
- **Dependencies:** SOC-2443.
- **Acceptance:**
  - [ ] Bad replies give null.
  - [ ] Text is never markup.
- **Test plan:** a 1001 test; a negative test; a markup test.
- **Sources:** `packages/core/src/leagues/remote-roster.ts:12` to `:40`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The message is bilingual.

### SOC-2445 Cleaning names

- **Parent / sub-features:** SOC-2443.
- **What it does:** Display names are cleaned and capped before they are shown.
- **Rules and edge cases:**
  - 1. 1. `cleanName` removes characters that could break the display, `[unverified]` exact set.
  - 2. 2. Names are capped at 40.
  - 3. 3. An empty result after cleaning falls back to the handle.
  - 4. 4. Control characters and direction override characters are removed, `proposal`, so a name cannot reorder a line.
  - 5. 5. Cleaning is applied once at parse.
  - 6. 6. Names are shown as text only.
  - 7. 7. Cleaning keeps Arabic letters.
  - 8. 8. A test feeds a name with a right to left override and a 60 character name and asserts both are cleaned.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/leagues/remote-roster.ts:75`.
- **Dependencies:** SOC-2443.
- **Acceptance:**
  - [ ] Names are capped.
  - [ ] Direction overrides are removed.
- **Test plan:** an override test; a cap test; an Arabic test.
- **Sources:** `packages/core/src/leagues/remote-roster.ts:75`.
- **Baseline:** `[x]` exists, override handling `[unverified]`.
- **Arabic and RTL:** Arabic letters survive cleaning.

### SOC-2446 Moderation rows

- **Parent / sub-features:** SOC-2443.
- **What it does:** A short list of moderation notes is shown, capped at 20.
- **Rules and edge cases:**
  - 1. 1. Moderation rows are capped at 20.
  - 2. 2. A row has a handle and a short reason code, `[unverified]` fields.
  - 3. 3. A row is shown in words.
  - 4. 4. Moderation rows are shown to league members only.
  - 5. 5. A row never shows the reporter.
  - 6. 6. A member can see whether they are listed, and the reason in words.
  - 7. 7. Rows older than 30 days are hidden, `proposal`.
  - 8. 8. A test feeds 25 rows and asserts 20 shown.
- **Data:** none.
- **API and events:** none.
- **UI:** a moderation list.
- **Repo placement:** `packages/core/src/leagues/remote-roster.ts:13`.
- **Dependencies:** SOC-2443.
- **Acceptance:**
  - [ ] Twenty rows are shown at most.
  - [ ] The reporter is never shown.
- **Test plan:** a cap test; a reporter test; an age test.
- **Sources:** `packages/core/src/leagues/remote-roster.ts:13` and `:52`.
- **Baseline:** `[x]` the cap exists, fields `[unverified]`.
- **Arabic and RTL:** The list mirrors.

### SOC-2447 Roster lines for the command line

- **Parent / sub-features:** SOC-2443.
- **What it does:** The same roster prints as plain lines for the CLI and screen readers.
- **Rules and edge cases:**
  - 1. 1. `describeRosterLines` returns an array of strings.
  - 2. 2. The first line holds the league title and the round.
  - 3. 3. Each member line has the handle and the points, with no rank.
  - 4. 4. Lines are plain text without markup.
  - 5. 5. A screen reader reads the same lines, `proposal`.
  - 6. 6. A league with no members returns one line saying so.
  - 7. 7. The function is pure.
  - 8. 8. A test builds a two-member roster and asserts three lines.
- **Data:** none.
- **API and events:** none.
- **UI:** a text version of the roster.
- **Repo placement:** `packages/core/src/leagues/remote-roster.ts:125`.
- **Dependencies:** SOC-2443.
- **Acceptance:**
  - [ ] Lines have no rank.
  - [ ] An empty league has a message.
- **Test plan:** a three-line test; an empty test; a no-rank test.
- **Sources:** `packages/core/src/leagues/remote-roster.ts:125`.
- **Baseline:** `[x]` exists, content `[unverified]`.
- **Arabic and RTL:** Lines are English in code, Arabic lines are a gap.

### SOC-2448 Duels won and lost are private enough

- **Parent / sub-features:** SOC-2443.
- **What it does:** The roster carries duel counts and the spec limits how they show.
- **Rules and edge cases:**
  - 1. 1. Players carry duelsWon and duelsLost.
  - 2. 2. The roster view shows points and not win rates.
  - 3. 3. A win-loss record is shown on a member's own card only.
  - 4. 4. A learner can hide their own record from others, `proposal`.
  - 5. 5. No sort uses the record.
  - 6. 6. No page lists best records.
  - 7. 7. Counts are exact integers.
  - 8. 8. A test asserts the roster view model has no win rate field.
- **Data:** none.
- **API and events:** none.
- **UI:** a member card.
- **Repo placement:** `packages/core/src/leagues/remote-roster.ts:20`.
- **Dependencies:** SOC-2443.
- **Acceptance:**
  - [ ] No win rate is shown.
  - [ ] Own record is private by default.
- **Test plan:** a view-model test; a hide test; a sort test.
- **Sources:** `packages/core/src/leagues/remote-roster.ts:20` to `:26`.
- **Baseline:** `[~]` the data is parsed, display rules are `[ ]` as constraints.
- **Arabic and RTL:** The card mirrors.

# 22.43 Remote leagues panel tests

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `apps/web/tests/remote-leagues-panel.test.ts` (247 lines, fully read). The components (`RemoteLeaguesPanel`) and `parseRemoteRoster` were not read and the tests were not run, so each entry states what the test asserts. Findings: all tests render to a string, so clicks and fetches are not covered; the timestamp format is fixed UTC English text; tests check for ranking and ban words only by a word list.

### REL-2720 Panel visibility and framing tests

- **Parent / sub-features:** REL-2674
- **What it does:** Tests show when the remote leagues panel shows and how it frames itself.
- **Rules and edge cases:**
  - 1. With no answer yet, or with the flag disabled, the panel renders an empty string.
  - 2. An enabled panel with no links shows the panel id, the words Practice only, local activity scoring and an empty state.
  - 3. Each link renders a row with a test id.
  - 4. A link with a status of ok shows Up to date and one with no status shows Not synced yet.
  - 5. The sync time shows as date, time and UTC.
  - 6. The output must not contain the words leaderboard or competitive-ready.
  - 7. A word list test cannot prove no ranking, a finding.
  - 8. A proposal asserts the absence of any numeric rank by pattern too.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/tests/remote-leagues-panel.test.ts`:`:15` to `:50`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a test that mirrors the asserted case; a mutation check; a repeat run.
- **Sources:** `apps/web/tests/remote-leagues-panel.test.ts`:`:15` to `:50`
- **Baseline:** `[x]` tests exist. Components not read.
- **Arabic and RTL:** The framing text is English only here; it needs Arabic text.

### REL-2721 Panel key leak test

- **Parent / sub-features:** REL-2674
- **What it does:** A test shows extra fields on a link never reach the page.
- **Rules and edge cases:**
  - 1. A link object carries an extra private key field.
  - 2. The rendered page must not contain that value.
  - 3. The test casts the object past its type, so it models a bad API reply.
  - 4. The panel must read only a fixed set of fields, an inference from the pass.
  - 5. Only one field name is tried, a gap.
  - 6. A server URL is shown, so the URL itself must hold no credentials, an open check.
  - 7. The panel holds no key by design, the claim to confirm in the code.
  - 8. A proposal tries several field names such as token and secret.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/tests/remote-leagues-panel.test.ts`:`:52` to `:58`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a test that mirrors the asserted case; a mutation check; a repeat run.
- **Sources:** `apps/web/tests/remote-leagues-panel.test.ts`:`:52` to `:58`
- **Baseline:** `[x]` test exists, more names `[ ]`. Components not read.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2722 Link status and time helper tests

- **Parent / sub-features:** REL-2674
- **What it does:** Tests show status codes and times become plain text.
- **Rules and edge cases:**
  - 1. The code bad_seq mentions the sequence.
  - 2. The code bad_timestamp mentions the clock.
  - 3. The code network mentions a retry.
  - 4. An unknown code reads Last result followed by the code, so odd text from a server shows as is, a finding.
  - 5. A missing status reads Not synced yet.
  - 6. A null or unparseable time reads never.
  - 7. A number time gives date, time and UTC.
  - 8. A test asserts every known code, which only three are shown to be covered.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/tests/remote-leagues-panel.test.ts`:`:61` to `:75`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a test that mirrors the asserted case; a mutation check; a repeat run.
- **Sources:** `apps/web/tests/remote-leagues-panel.test.ts`:`:61` to `:75`
- **Baseline:** `[x]` tests exist, other codes `[ ]`. Helpers not read.
- **Arabic and RTL:** Status text is English; dates may follow the locale while UTC stays stated.

### REL-2723 Membership control test ids

- **Parent / sub-features:** REL-2674
- **What it does:** A test lists the controls every linked league row must carry.
- **Rules and edge cases:**
  - 1. Fourteen test ids are expected: alias, rename, invite code, join, invite uses, invite hours, new invite, revoke digest, revoke, leave, mod handle, remove member, unblock member and transfer founder.
  - 2. Each must appear in the rendered actions.
  - 3. The same actions appear in every linked row, shown by two leave buttons for two links.
  - 4. The initial view shows no code, no leave confirmation and no status message.
  - 5. The Leave league text is visible at the start.
  - 6. Ids are the contract for browser tests.
  - 7. The test does not check what each control does.
  - 8. A proposal adds a check that a control is hidden for a non founder, which needs the code.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/tests/remote-leagues-panel.test.ts`:`:77` to `:131`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a test that mirrors the asserted case; a mutation check; a repeat run.
- **Sources:** `apps/web/tests/remote-leagues-panel.test.ts`:`:77` to `:131`
- **Baseline:** `[x]` tests exist, role gating `[ ]`. Components not read.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2724 Invite form defaults test

- **Parent / sub-features:** REL-2674
- **What it does:** A test shows secrets stay out of autofill and invites default to one use for a day.
- **Rules and edge cases:**
  - 1. The invite code input has autocomplete off.
  - 2. The uses input starts at 1.
  - 3. The hours input starts at 24.
  - 4. The tests use patterns that allow either attribute order.
  - 5. A pattern match can pass on a wrong element order of text, a finding on test strength.
  - 6. The defaults match the room's own limits, which are not checked here.
  - 7. The shown code never appears in the first render.
  - 8. A proposal reads the max values too.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/tests/remote-leagues-panel.test.ts`:`:112` to `:122`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a test that mirrors the asserted case; a mutation check; a repeat run.
- **Sources:** `apps/web/tests/remote-leagues-panel.test.ts`:`:112` to `:122`
- **Baseline:** `[x]` test exists, max values `[ ]`. Components not read.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2725 Roster view tests

- **Parent / sub-features:** REL-2674
- **What it does:** Tests show the roster policy, sorting and a no-ranking note.
- **Rules and edge cases:**
  - 1. No roster renders nothing.
  - 2. An invite only roster shows Invite only and 1 live invite.
  - 3. Rows sort by alias, so Amy comes before Zed though the handle order is the reverse.
  - 4. The text states that the list is not a ranking.
  - 5. Two players give two rows.
  - 6. An empty league shows Open to join and an empty state.
  - 7. Points and duel counts are in the roster data but are not asserted on the page, a gap.
  - 8. A proposal asserts what the page shows for points, if anything.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/tests/remote-leagues-panel.test.ts`:`:133` to `:185`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a test that mirrors the asserted case; a mutation check; a repeat run.
- **Sources:** `apps/web/tests/remote-leagues-panel.test.ts`:`:133` to `:185`
- **Baseline:** `[x]` tests exist, points display `[ ]`. Components not read.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2726 Hostile name escape tests

- **Parent / sub-features:** REL-2674
- **What it does:** Tests show names are escaped in the roster and in the log.
- **Rules and edge cases:**
  - 1. A roster alias holding bold tags must show as escaped text.
  - 2. A log alias holding an image tag with an error handler must show as escaped text.
  - 3. The page must not contain a raw image tag.
  - 4. Escaping is the default of the string renderer, so the tests mostly guard against raw HTML injection later, a note.
  - 5. Aliases are chosen by other people, so this is the key input path.
  - 6. Only two shapes of attack are tried.
  - 7. The section start state shows a refresh button and no roster.
  - 8. A proposal adds an attribute breakout quote string.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/tests/remote-leagues-panel.test.ts`:`:161` to `:165`, `:176` to `:184` and `:225` to `:232`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a test that mirrors the asserted case; a mutation check; a repeat run.
- **Sources:** `apps/web/tests/remote-leagues-panel.test.ts`:`:161` to `:165`, `:176` to `:184` and `:225` to `:232`
- **Baseline:** `[x]` tests exist, more shapes `[ ]`. Components not read.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2727 Moderation log view tests

- **Parent / sub-features:** REL-2674
- **What it does:** Tests show the log lists newest first with the actor and times.
- **Rules and edge cases:**
  - 1. With no log and no blocked list the moderation section is absent.
  - 2. The heading reads Moderation, a dot and the blocked count.
  - 3. Rows show newest first, 11:30 before 10:00.
  - 4. Each row shows time, date and UTC, then the actor alias, an action phrase and a former member label.
  - 5. The phrases removed a former member, unblocked a former member and made founder are asserted.
  - 6. The page never contains leaderboard, banned or a rank with a digit.
  - 7. The blocked handle is not shown, only the count, an inference from the heading.
  - 8. A proposal tests a log of many entries, with a cap.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/tests/remote-leagues-panel.test.ts`:`:187` to `:247`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a test that mirrors the asserted case; a mutation check; a repeat run.
- **Sources:** `apps/web/tests/remote-leagues-panel.test.ts`:`:187` to `:247`
- **Baseline:** `[x]` tests exist, long log `[ ]`. Components not read.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

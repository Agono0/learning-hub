# 09.130 Room participant fields

Repo facts checked at commit 37105ab by reading apps/worker/src/validation.ts (ID_PATTERN, STATS_LIMITS, STATUSES, parseJoinParticipant) and apps/worker/src/study-room.ts. Marks: `[x]` exists, `[~]` partial, `[ ]` not built. The server never silently trusts a client id.

### COL-1330 Participant id rule

- **Parent / sub-features:** parent COL-010, children COL-1330.1 to COL-1330.2
- **What it does:** Pins what a participant id may be.
- **Rules and edge cases:**
  1. ID_PATTERN is 1 to 64 letters, digits, underscore or hyphen.
  2. A join body with any other id fails with the error name id.
  3. The id in a join body is replaced by the server's id before parsing, so a client value is never kept.
  4. Verified ids come from the key registry, anonymous ids start with anon_.
  5. The id is never shown to other members as text.
  6. A test asserts that a 65 character id fails.
- **Data:** none.
- **API and events:** parseJoinParticipant error `id`.
- **UI:** none.
- **Repo placement:** `apps/worker/src/validation.ts`
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] Pattern exact.
  - [ ] Id not shown.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] validation.ts enforces ID_PATTERN; study-room.ts overrides the id.
- **Arabic and RTL:** Ids are Latin only.

### COL-1331 Alias rule

- **Parent / sub-features:** parent COL-1330, children COL-1331.1 to COL-1331.2
- **What it does:** Pins the display name limits.
- **Rules and edge cases:**
  1. The alias must be a string with at least one non space character.
  2. Input longer than 200 characters fails with the error name alias.
  3. Valid input is trimmed, cut to 40 characters (STATS_LIMITS.alias) and passed through filterContentSafety.
  4. Silent cutting from 200 down to 40 is surprising, so the client must stop typing at 40.
  5. Alias text is not unique and not checked for look alikes.
  6. A test asserts that a 100 character alias is accepted and stored as 40.
- **Data:** none.
- **API and events:** parseJoinParticipant error `alias`.
- **UI:** an alias field with a counter at 40.
- **Repo placement:** `apps/worker/src/validation.ts`
- **Dependencies:** COL-1330
- **Acceptance:**
  - [ ] Cut at 40.
  - [ ] Counter shown.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] validation.ts accepts up to 200 and keeps 40; no counter exists.
- **Arabic and RTL:** The counter counts string length, so combined Arabic marks count one each.

### COL-1332 Avatar rule

- **Parent / sub-features:** parent COL-1330, children COL-1332.1 to COL-1332.2
- **What it does:** Pins the avatar field.
- **Rules and edge cases:**
  1. The avatar is optional.
  2. When present it must be a string of at most 16 characters.
  3. A longer or non string avatar fails with the error name avatar.
  4. The field is meant for a short symbol, not a link.
  5. The value is shown as text, never loaded as an address.
  6. A test asserts that a 17 character avatar fails.
- **Data:** none.
- **API and events:** parseJoinParticipant error `avatar`.
- **UI:** an avatar picker of short symbols.
- **Repo placement:** `apps/worker/src/validation.ts`
- **Dependencies:** COL-1330
- **Acceptance:**
  - [ ] Limit exact.
  - [ ] Never a link.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] validation.ts enforces 16; no picker is specified.
- **Arabic and RTL:** Emoji count as 2 or more units, so a 16 unit limit holds fewer emoji.

### COL-1333 Status values

- **Parent / sub-features:** parent COL-1330, children COL-1333.1 to COL-1333.2
- **What it does:** Lists the allowed status values.
- **Rules and edge cases:**
  1. STATUSES are studying, break and idle.
  2. A missing status becomes studying.
  3. Any other value fails with the error name status.
  4. The room's break phase and a participant's break status are separate things.
  5. A member can set their own status; the server does not derive it.
  6. A test asserts that away is refused today.
- **Data:** none.
- **API and events:** parseJoinParticipant error `status`.
- **UI:** a status choice.
- **Repo placement:** `apps/worker/src/validation.ts`
- **Dependencies:** COL-1330, COL-1120
- **Acceptance:**
  - [ ] Three values.
  - [ ] Default studying.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] validation.ts has the three values; automatic idle detection (COL-1120) does not exist.
- **Arabic and RTL:** Labels are translated.

### COL-1334 Streak and review count fields

- **Parent / sub-features:** parent COL-1330, children COL-1334.1 to COL-1334.2
- **What it does:** Pins the number limits in a join.
- **Rules and edge cases:**
  1. streak is an integer from 0 to STATS_LIMITS.streak (36,500).
  2. cardsReviewed is an integer from 0 to 1,000,000.
  3. Both default to 0 when missing.
  4. A non integer, negative or too large value fails with the error name numbers.
  5. The client sends these from its own data, so they are not proof of work.
  6. A test asserts that 36,501 fails.
- **Data:** none.
- **API and events:** parseJoinParticipant error `numbers`.
- **UI:** none.
- **Repo placement:** `apps/worker/src/validation.ts`
- **Dependencies:** COL-1330, COL-1280
- **Acceptance:**
  - [ ] Limits exact.
  - [ ] Defaults 0.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] validation.ts enforces both ranges; COL-1281 proposes a tighter bump rule.
- **Arabic and RTL:** Digits follow the locale.

### COL-1335 Join errors are silent

- **Parent / sub-features:** parent COL-1330, children COL-1335.1 to COL-1335.2
- **What it does:** States what the client sees for a bad participant body.
- **Rules and edge cases:**
  1. parseJoinParticipant returns ok false with an error name.
  2. study-room.ts treats a failed parse as ignore and sends nothing back.
  3. The socket stays open and unjoined.
  4. The client must therefore validate the same rules before sending.
  5. A proposal: send an error message with the error name instead.
  6. A test asserts that a failed parse sends no reply today.
- **Data:** none.
- **API and events:** error name in the proposed reply.
- **UI:** an inline field error.
- **Repo placement:** `apps/worker/src/study-room.ts`
- **Dependencies:** COL-1330, COL-1305
- **Acceptance:**
  - [ ] Client validates first.
  - [ ] Reply proposed.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] study-room.ts ignores a failed parse; no reply exists.
- **Arabic and RTL:** Field error text is translated.

# 28.01 Dialectic session and turn model

FINAL: Spec batch 1 closed. Documentation only, not implementation complete; grounding and unverified notes remain as stated.

Header: repo checked at commit e248f30 of `docs/product-spec-1`. Template: `../00-entry-template.md`. Grounded in `packages/db/src/schema.ts` (`dialectic_arena_debates`), `packages/core/src/dialectic/index.ts` (`debateTurnSchema`, `debateTopicSchema`, `DebateCase`), `packages/db/src/repos/dialectic.ts` and `apps/web/src/server/handlers/dialectic/arena/route.ts`. The studio is manual by design: a debate comes from a built-in case library whose fallacies are planted per turn, so grading is exact with no AI provider configured.

### DIA-101 A stored debate with a fixed transcript

- **Parent / sub-features:** area 28. Children DIA-102 (turns), DIA-107 (listing), DIA-108 (single read).
- **What it does:** Starting or importing a debate writes one row. The row holds the topic, the two agent roles, the whole turn transcript as one JSON document, the learner's ruling and score once given, and a creation time. Reading the row returns the same turns in the same order.
- **Rules and edge cases:**
  - 1. A row always has a topic, a thesis role and an antithesis role. An insert missing any of them fails instead of storing a partial debate.
  - 2. The transcript is one JSON array and defaults to empty, so a debate can exist before its first turn.
  - 3. Turn order is array order. There is no ordering column, so nothing may reorder the array on read or write.
  - 4. The creation time is an ISO string written at insert and never updated.
  - 5. The table is indexed on the creation time, and the list query reads newest first, so the index is the only ordering path.
  - 6. A debate is addressed by an integer id generated on insert and stable for the life of the row.
  - 7. There is no delete path in the repository. Retention is a separate decision and is not built.
  - 8. A transcript is only ever extended by appending, never rewritten in place, which is DIA-106.
- **Data:** `dialectic_arena_debates` (exists): id, topic, thesis_agent_role, antithesis_agent_role, transcript (JSON array), learner_verdict, learner_score, created_at, plus `dialectic_arena_debates_created_idx` on created_at. No migration needed.
- **API and events:** `GET /api/dialectic/arena` for the recent list, `GET /api/dialectic/arena?id=` for one debate. No events are emitted.
- **UI:** the debate view and the recent list on the arena page. Empty state is an empty list with the case library offered; error state is a 404 message when an id is unknown.
- **Repo placement:** `packages/db/src/repos/dialectic.ts` (exists), `apps/web/src/server/handlers/dialectic/arena/route.ts` (exists), page path `unknown` (not verified).
- **Dependencies:** none.
- **Acceptance:**
  - [ ] An insert without a topic writes no row and returns an error.
  - [ ] A stored transcript reads back in the order it was written.
  - [ ] A debate created with no turns reads back with an empty array, not null.
  - [ ] The list returns newest first.
- **Test plan:** repository round-trip test; handler test for the single read; a negative test for the missing role.
- **Sources:** repo verified at e248f30: `packages/db/src/schema.ts`, `packages/db/src/repos/dialectic.ts`.
- **Baseline:** `[x]` table and repository exist and are wired to the route.
- **Arabic and RTL:** topic and role text are user strings and render in the interface direction. No stored direction flag exists, so a mixed-direction topic depends on the browser's bidi handling.

### DIA-102 A turn, its speaker and its stable id

- **Parent / sub-features:** DIA-101. Children DIA-103 (topic), DIA-105 (custom transcripts).
- **What it does:** A turn is one statement in a debate, with a stable id, a speaker, the speaker's display name, the argument text, the fallacies planted in that turn and a timestamp. The turn id is what the interface uses when the learner flags a fallacy, so it must not change.
- **Rules and edge cases:**
  - 1. A turn id is a non-empty string and is unique within a debate. Two turns with the same id make a flag ambiguous and must be rejected.
  - 2. The speaker is one of three values: thesis agent, antithesis agent, or human judge. There is no free-text speaker field.
  - 3. The speaker name is a display string separate from the role, so the same role can be named differently across cases.
  - 4. The argument text is required and non-empty. An empty turn is rejected rather than stored.
  - 5. Planted fallacies are a list drawn from the six-value fallacy enumeration and default to empty, which is how a turn with no planted fallacy is represented.
  - 6. The timestamp is written when the transcript is created from a case, so all turns of one case share one timestamp. Order comes from the array, not from the timestamp.
  - 7. A turn is never edited after storage. Correcting a turn means starting a new debate, because the flag grading reads the stored planted fallacies.
- **Data:** the transcript JSON column stores an array of these objects. No separate table.
- **API and events:** turns travel inside the debate payload; there is no per-turn route.
- **UI:** the turn list with the flag control per turn.
- **Repo placement:** `packages/core/src/dialectic/index.ts` (`debateTurnSchema`, exists); storage through `packages/db/src/repos/dialectic.ts`.
- **Dependencies:** DIA-101.
- **Acceptance:**
  - [ ] A turn with an empty argument text is rejected.
  - [ ] A duplicate turn id inside one debate is rejected.
  - [ ] A turn with no planted fallacy stores an empty list, not null.
- **Test plan:** schema unit tests for each rejection; a round-trip test that the planted list survives storage.
- **Sources:** repo verified at e248f30: `debateTurnSchema` in `packages/core/src/dialectic/index.ts`.
- **Baseline:** `[x]` the schema exists and is enforced on custom transcripts.
- **Arabic and RTL:** argument text is user-visible and may be Arabic. The turn id and speaker values stay left-to-right, and the display name renders in the interface direction.

### DIA-103 Topic, roles and core concepts

- **Parent / sub-features:** DIA-101. Children DIA-104 (case library), DIA-801 (verdict scoring).
- **What it does:** A topic carries the motion, a domain label, the two role names, the opening statement for each side, and the core concepts a good ruling should touch. The core concepts are the vocabulary the ruling is later checked against, so they are content, not decoration.
- **Rules and edge cases:**
  - 1. The topic string is required. The domain defaults to a general label when a case does not set one.
  - 2. Both roles carry a name and an opening statement, and both are required.
  - 3. Core concepts are a list of short strings and default to empty. An empty list means the ruling check has nothing to match and scores on the other signals only.
  - 4. Concept matching is stem based and case insensitive, so a concept written in plural or gerund form still matches its base word.
  - 5. A concept containing several words must have all of its stems present in the ruling to count as covered.
  - 6. The topic is stored on the debate row as plain text, so a later change to a library case does not rewrite a stored debate.
  - 7. A stored debate is matched back to its library case by exact topic string. If a case's topic text changes, the match is lost and the stored debate keeps no case metadata.
- **Data:** topic and roles are columns on the debate row; core concepts live in the case library, not in the database.
- **API and events:** `GET` by id returns the case metadata beside the debate, including core concepts and the protege question.
- **UI:** the case header above the transcript.
- **Repo placement:** `packages/core/src/dialectic/index.ts` (`debateTopicSchema`, `DEBATE_CASE_LIBRARY`), route handler for the metadata.
- **Dependencies:** DIA-101, DIA-104.
- **Acceptance:**
  - [ ] A case without a domain reads back with the default label.
  - [ ] Changing a case's topic text leaves an existing stored debate unchanged.
  - [ ] A multi-word concept counts as covered only when every stem is present.
- **Test plan:** schema test for defaults; a concept-coverage unit test with a plural and a multi-word concept.
- **Sources:** repo verified at e248f30: `debateTopicSchema` and `conceptCoverage`.
- **Baseline:** `[x]` schema and library exist; the case match by topic string is the current mechanism.
- **Arabic and RTL:** the topic is a translated string per case; the domain label renders in the interface direction and no direction-specific layout is stored.

### DIA-104 Starting a debate from a library case

- **Parent / sub-features:** DIA-103. Children DIA-105 (custom debates), DIA-401 (answer key).
- **What it does:** A learner picks a case from the built-in library by its slug. The server copies that case's turns into a new stored debate and returns the debate with the case metadata, so the same case can be run many times without sharing state.
- **Rules and edge cases:**
  - 1. The slug is required and must match a library case. An unknown slug returns 404 and writes no row.
  - 2. Each start writes a new row. Running the same case twice produces two debates that do not affect each other.
  - 3. The case's turns are copied with one timestamp for the whole transcript, taken at start time.
  - 4. The case's planted fallacies travel into the stored transcript, because they are the answer key the flag grading uses.
  - 5. The library is additive: new cases may be appended, and existing slugs and turn ids are a stable contract because stored transcripts reference them.
  - 6. A slug that is removed from the library leaves existing debates readable but no longer matchable to case metadata.
  - 7. The start response returns 201 and includes the case metadata, so the page can render the concept list without a second request.
- **Data:** one row per start in `dialectic_arena_debates`. No new table.
- **API and events:** `POST /api/dialectic/arena` with action `start_case` and a slug. No events.
- **UI:** the case list, then the debate view. Loading state while the start request runs; 404 state for a stale slug.
- **Repo placement:** `apps/web/src/server/handlers/dialectic/arena/route.ts` (`start_case`), `packages/core/src/dialectic/index.ts` (`getDebateCase`, `debateCaseTranscript`).
- **Dependencies:** DIA-101, DIA-102, DIA-103.
- **Acceptance:**
  - [ ] Starting a valid slug returns 201 with a stored debate and its case metadata.
  - [ ] An unknown slug returns 404 and creates no row.
  - [ ] Starting the same case twice yields two independent debates.
- **Test plan:** handler tests for the three cases; a test that the stored transcript carries the planted fallacies.
- **Sources:** repo verified at e248f30: the `start_case` branch and the case library.
- **Baseline:** `[x]` implemented end to end for the two library cases.
- **Arabic and RTL:** case text is English content today; the debate view mirrors, and the role names render in the interface direction.

### DIA-105 A custom debate from a supplied transcript

- **Parent / sub-features:** DIA-102, DIA-104.
- **What it does:** A caller can store a debate that did not come from the library, by supplying a topic, two role names and a transcript. This is the path for imported or generated debates, and it is validated turn by turn before anything is written.
- **Rules and edge cases:**
  - 1. The topic is trimmed, required, and capped at 300 characters.
  - 2. Each role name is trimmed, required, and capped at 200 characters.
  - 3. The transcript is capped at 100 turns. A longer transcript is rejected rather than truncated.
  - 4. Every turn in the array is validated against the turn schema before the insert, so one bad turn rejects the whole debate and writes nothing.
  - 5. The transcript may be empty, which stores a debate with no turns.
  - 6. A custom debate has no case metadata, so the ruling check runs with an empty concept list unless concepts are supplied by another route.
  - 7. A custom debate carries no planted fallacies unless the caller supplies them, so flag grading on it can only confirm a flag the caller planted. This is why the library path is the default for graded practice.
- **Data:** one row, same table. No new columns.
- **API and events:** `POST /api/dialectic/arena` with action `create_debate`.
- **UI:** not exposed on the standard page today; the library path is the visible one.
- **Repo placement:** the `create_debate` branch of the arena handler; `recordDialecticDebate`.
- **Dependencies:** DIA-101, DIA-102.
- **Acceptance:**
  - [ ] A 101-turn transcript is rejected and writes no row.
  - [ ] A single invalid turn rejects the whole debate.
  - [ ] A 300-character topic is accepted and a 301-character one is rejected.
- **Test plan:** boundary tests at each cap; a test that a rejected array leaves the table unchanged.
- **Sources:** repo verified at e248f30: the request schema in the arena handler.
- **Baseline:** `[x]` implemented and validated.
- **Arabic and RTL:** an Arabic topic and Arabic turn text store as-is; no normalisation or direction flag is applied.

### DIA-106 Appending a turn to a stored debate

- **Parent / sub-features:** DIA-101, DIA-102.
- **What it does:** A turn can be appended to an existing debate, which is how a live or imported debate grows. The append reads the current transcript, adds the turn at the end, and writes the whole array back.
- **Rules and edge cases:**
  - 1. Appending to a debate that does not exist returns nothing and writes nothing.
  - 2. The appended turn is placed last. Nothing is inserted in the middle.
  - 3. The append is a read then write of the whole array, so two concurrent appends can lose one turn. A caller that needs safety must serialise appends per debate.
  - 4. The append does not change the creation time or the topic.
  - 5. The append does not validate that the new turn id is unique against the existing array, so a duplicate id can be stored through this path. The custom-transcript path validates the array as a whole and does not have this gap.
  - 6. An append after a ruling does not clear the ruling or the score.
  - 7. The append path is repository only today. No route calls it, so the interface cannot grow a debate after it is stored.
- **Data:** the transcript JSON column, rewritten in place.
- **API and events:** none wired.
- **UI:** none.
- **Repo placement:** `appendDialecticTurn` in `packages/db/src/repos/dialectic.ts` (exists, unused by the route).
- **Dependencies:** DIA-101, DIA-102.
- **Acceptance:**
  - [ ] Appending to a missing debate returns undefined and writes nothing.
  - [ ] An appended turn reads back last.
  - [ ] A ruling survives an append.
- **Test plan:** repository tests for the three cases, plus a test that documents the duplicate-id gap.
- **Sources:** repo verified at e248f30: `appendDialecticTurn`.
- **Baseline:** `[~]` the repository function exists; no route uses it and duplicate ids are not rejected.
- **Arabic and RTL:** no direction-specific behaviour; appended text renders in the interface direction.

### DIA-107 The recent debate list

- **Parent / sub-features:** DIA-101.
- **What it does:** The arena page shows the most recent debates, newest first, with a fixed limit, alongside the case library summary and the fallacy catalogue, so a learner can resume reading without an extra request.
- **Rules and edge cases:**
  - 1. The list is capped at 20 rows by default and the cap is applied through the shared row-limit helper, so a caller cannot request an unbounded list.
  - 2. Ordering is by creation time descending, using the index on that column.
  - 3. Every item in the list has its planted fallacies stripped, exactly as the single read does, so the answer key never leaves the server in a list payload.
  - 4. The list carries the case summary and the fallacy catalogue in the same response, which keeps the first paint to one request.
  - 5. An empty table returns an empty list with a 200, not a 404.
  - 6. The list has no pagination today. A learner with more than 20 debates cannot reach older ones from this endpoint.
- **Data:** read-only over `dialectic_arena_debates`.
- **API and events:** `GET /api/dialectic/arena` without an id.
- **UI:** the recent list with an empty state that offers the case library.
- **Repo placement:** `listDialecticDebates` plus the GET branch of the arena handler.
- **Dependencies:** DIA-101, DIA-401.
- **Acceptance:**
  - [ ] The list never returns more than 20 items.
  - [ ] No list item contains a planted fallacy list.
  - [ ] An empty table returns 200 with an empty list.
- **Test plan:** handler test with 25 seeded debates; a payload test that asserts the answer key is absent.
- **Sources:** repo verified at e248f30: the GET branch and `listDialecticDebates`.
- **Baseline:** `[x]` implemented, with no pagination.
- **Arabic and RTL:** the list renders newest first in both directions; dates use the reader's format and the topic renders in the interface direction.

### DIA-108 Reading one debate with its case metadata

- **Parent / sub-features:** DIA-101, DIA-103.
- **What it does:** Reading one debate by id returns the debate, the metadata of the library case it came from when one matches, and the fallacy catalogue the interface needs for the flag control.
- **Rules and edge cases:**
  - 1. An unknown id returns 404 with a plain message and no partial payload.
  - 2. The case metadata is matched by exact topic string and is null when nothing matches, which is the normal case for a custom debate.
  - 3. The metadata includes the slug, the core concepts, the protege concept and the first protege question generated for that concept.
  - 4. The planted fallacies are removed from every turn before the response is built, so the answer key is never sent to the client.
  - 5. The fallacy catalogue travels with the response so the flag control can label every option without a hard-coded list in the page.
  - 6. The response shape is the same for a library debate and a custom one, with the case field null in the second case.
- **Data:** read-only.
- **API and events:** `GET /api/dialectic/arena?id=`.
- **UI:** the debate view, with a case header when metadata exists.
- **Repo placement:** the GET branch, `caseForTopic`, `caseMeta`, `publicTranscript`.
- **Dependencies:** DIA-101, DIA-103, DIA-401.
- **Acceptance:**
  - [ ] An unknown id returns 404 with no body fields beyond the error.
  - [ ] No turn in the response carries a planted fallacy list.
  - [ ] A custom debate returns a null case field rather than an error.
- **Test plan:** handler tests for all three; a payload assertion that the key is stripped at both read paths.
- **Sources:** repo verified at e248f30: `publicDebate` and `caseMeta`.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** the view mirrors; the fallacy labels are translated strings and the fallacy keys stay left-to-right.

### DIA-109 What a debate session is, and what ends it

- **Parent / sub-features:** DIA-101. Children DIA-701 (verdict), DIA-801 (scoring).
- **What it does:** A debate session is one stored debate plus the learner's activity on it: flagging fallacies turn by turn, writing a closing ruling, and optionally answering the protege question. The session has no timer, no scoreboard and no opponent turn, because both sides are already in the stored transcript.
- **Rules and edge cases:**
  - 1. A session starts when a debate row is written, either from a case or from a custom transcript.
  - 2. A session ends when the learner submits a ruling, which is the only state that records a score.
  - 3. Flagging a fallacy does not end a session and can be repeated freely.
  - 4. The protege question is offered after the debate and does not change the debate's own score.
  - 5. A debate with no ruling stays open indefinitely. There is no expiry and no abandoned state.
  - 6. There is no resume marker: the stored debate does not record which turn the learner reached, so reopening a debate shows all turns.
  - 7. There is no live opponent, no matchmaking and no spectator path. The two agent sides are fixed content.
- **Data:** the ruling and score columns on the debate row; everything else is derived.
- **API and events:** the session's state changes through the POST actions described in 28.06. No events.
- **UI:** the debate view, the flag control, the ruling box and the protege panel.
- **Repo placement:** the arena handler as a whole; `dialectic_arena_debates`.
- **Dependencies:** DIA-101, DIA-104.
- **Acceptance:**
  - [ ] Submitting a ruling is the only action that writes a score.
  - [ ] Flagging a fallacy twice changes no stored score.
  - [ ] A debate with no ruling remains readable and unexpired.
- **Test plan:** handler test that walks a full session; a test that flags leave the score untouched.
- **Sources:** repo verified at e248f30: the POST action set and the table columns.
- **Baseline:** `[~]` the actions exist; there is no resume marker and no expiry.
- **Arabic and RTL:** the session view mirrors, and the ruling box accepts Arabic with the interface direction applied to the surrounding chrome.

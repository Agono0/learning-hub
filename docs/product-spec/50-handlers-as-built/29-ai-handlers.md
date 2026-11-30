# 50.29 AI handlers (AS-BUILT)

FINAL: Batch 1 final. As-built docs with code-read grounding; unverified notes remain as stated.

Header: read at origin/main `ada9df660bd5523b1b1ab20bf23e788acc38651b`. Template: `../00-entry-template.md`. Rules come from `apps/web/src/server/handlers/ai/**`. The family contract, repeated in every route: AI features degrade to `needsSetup` plus a `manualHint` when no provider is configured (never a dead end), provider failures surface as sanitized errors (raw upstream messages never reach the client), and the prompt-transport route (AIH-107) is the fully-offline path for every surface. No inventory entries in `26-local-sync-device-discovery/` (checked 215 to 232). Nothing here was run; every rule was read in code.

### AIH-101 Streaming tutor and Feynman chat

- **Parent / sub-features:** AIH (AI handlers). Children: AIH-102..107.
- **What it does:** `POST /api/ai/chat` streams a Socratic tutor or Feynman student conversation.
- **Rules and edge cases:**
  1. The body is `{ sessionId?, kind: 'tutor'|'feynman', contextType?, contextId?, messages }`; messages require at least one entry.
  2. RAG: the top-10 note snippets matching the student's last message inject into the system prompt (keyword query with a stop-word list).
  3. Sessions persist into `chat_sessions`; asking for a hint (the `HINT_ASK` pattern: hint, clue, stuck, don't know, no idea, just tell, give up, answer) increments `hintsUsed` as a mastery signal.
  4. Provider-agnostic: streams through the AIClient port's optional `streamChat`; providers that cannot stream (custom-endpoint) fall back to one `generateText` chunk. No AI SDK import here; the SDK lives in ai-adapters, imported once via `lib/ai`.
  5. History contract: the client sends its full transcript every time, but the server persists ONLY the suffix the session row lacks (`messages.slice(priorMessages.length)`); appending the whole transcript duplicated it O(n squared) across a session.
- **Data:** reads notes and lessons; writes `chat_sessions`.
- **API and events:** `POST /api/ai/chat` (streaming response). No events.
- **UI:** the tutor and Feynman pages.
- **Repo placement:** `apps/web/src/server/handlers/ai/chat/route.ts`; `createChatSession`, `getChatSession`, `updateChatSessionMessages` in `packages/db`; `SOCRATIC_SYSTEM`, `FEYNMAN_STUDENT` in `packages/core/ai`; `requireAI` in `apps/web/src/lib/ai.ts`.
- **Dependencies:** AIH-102, AIH-103, AIH-104.
- **Acceptance:**
  - [ ] Re-sending the same transcript never duplicates persisted messages.
  - [ ] A non-streaming provider still answers.
- **Test plan:** handler tests for the suffix persistence and the hint counter.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** messages pass through unchanged; the hint regex is English-only (flagged).

### AIH-102 Chat session history and rename

- **Parent / sub-features:** AIH. Parent AIH-101.
- **What it does:** `GET /api/ai/chat/sessions` lists the 20 most recent tutor sessions, or one full session with `?id=`; `POST` renames a session.
- **Rules and edge cases:**
  1. The list is `kind='tutor'` only, with id, title, createdAt and score.
  2. A bad `?id=` is 400 `id must be a positive integer`; an unknown id 404.
  3. Rename takes `{ id, title }` (1 to 120 chars); the title auto-set from the first message is only a default.
- **Data:** reads and writes `chat_sessions`.
- **API and events:** `GET` and `POST /api/ai/chat/sessions?id=`. No events.
- **UI:** the tutor history list.
- **Repo placement:** `apps/web/src/server/handlers/ai/chat/sessions/route.ts`; `listChatSessions`, `updateChatSessionTitle` in `packages/db`.
- **Dependencies:** AIH-101.
- **Acceptance:**
  - [ ] Feynman sessions never appear in the list.
- **Test plan:** handler tests for the kind filter and rename.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** titles pass through unchanged, Arabic included.

### AIH-103 Summarizing a tutor session

- **Parent / sub-features:** AIH. Parent AIH-101.
- **What it does:** `POST /api/ai/chat/summary` summarizes a session into understood topics and gaps, plus 2 to 5 starter flashcards for the gaps.
- **Rules and edge cases:**
  1. Drafts only: the client saves picked cards through the normal bulk cards path, so the learner stays the editor.
  2. `mode: 'manual'` (or no provider) returns the raw transcript excerpt (first 400 chars) with `needsSetup: true` and empty lists: manual mode works with no provider.
  3. An empty session is 400 `This session has no messages yet`; a missing session 404.
  4. The transcript renders as `LEARNER:` / `TUTOR:` lines for the prompt.
- **Data:** reads `chat_sessions`.
- **API and events:** `POST /api/ai/chat/summary`. No events.
- **UI:** the tutor page's summary action.
- **Repo placement:** `apps/web/src/server/handlers/ai/chat/summary/route.ts`; `TUTOR_SUMMARY_SYSTEM`, `tutorSessionSummarySchema`, `tutorSummaryPrompt` in `packages/core`.
- **Dependencies:** CDK (cards), AIH-101.
- **Acceptance:**
  - [ ] Nothing persists from this route itself.
- **Test plan:** handler tests for the manual fallback and the empty session.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** transcripts pass through unchanged, Arabic included.

### AIH-104 Grading a Feynman teach-back

- **Parent / sub-features:** AIH. Parent AIH-101.
- **What it does:** `POST /api/ai/feynman/grade` grades a teach-back session, saves the score, creates gap-cards and awards teach-back XP.
- **Rules and edge cases:**
  1. With no provider: 400 with `needsSetup` and a `manualHint` pointing at the self-assessment rubric on the Feynman page (same shape, no dead end).
  2. The grader sees the concept (session title or context type) and the transcript capped at 16000 chars.
  3. The score persists on the chat session; suggested gap-cards insert into the given `deckId` or a `Teach-backs` deck created on demand; teach-back XP awards through the canonical path.
- **Data:** reads `chat_sessions`; writes scores, cards, decks, XP.
- **API and events:** `POST /api/ai/feynman/grade`. No events.
- **UI:** the Feynman page.
- **Repo placement:** `apps/web/src/server/handlers/ai/feynman/grade/route.ts`; `FEYNMAN_GRADER`, `feynmanGradeSchema` in `packages/core`; `gradeChatSession`, `awardXp` in `packages/db`.
- **Dependencies:** AIH-101, CDK.
- **Acceptance:**
  - [ ] The Teach-backs deck is created at most once.
- **Test plan:** handler tests for the no-provider shape and the deck fallback.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** transcripts and generated cards pass through unchanged.

### AIH-105 One entry point for content generation

- **Parent / sub-features:** AIH. Parent AIH-101.
- **What it does:** `POST /api/ai/generate` generates cloze cards, a course, a podcast script or a study guide from one route.
- **Rules and edge cases:**
  1. `kind` is required: `cloze`, `course`, `podcast` or `summary`, each with its own payload.
  2. No provider: 400 with `needsSetup` and a `manualHint` pointing at the prompt-transport flow (AIH-107) and the hand-made paths.
  3. Cloze: requires `payload.text` and `payload.deckId`; generated cards (at most 20) insert in one atomic transaction.
  4. Course: parses through `parseGeneratedCourse` and inserts through the curriculum server helper.
  5. Provider failures return a sanitized 502: raw upstream messages never reach the client.
- **Data:** writes cards and curriculum rows.
- **API and events:** `POST /api/ai/generate`. No events.
- **UI:** the deck and course generation flows.
- **Repo placement:** `apps/web/src/server/handlers/ai/generate/route.ts`; generation prompts and schemas in `packages/core` and `packages/core/media`; `insertGeneratedCourse` in `apps/web/src/lib/curriculum-server.ts`.
- **Dependencies:** CDK, AIH-107.
- **Acceptance:**
  - [ ] A provider error never leaks its raw message.
  - [ ] More than 20 generated cards truncate to 20.
- **Test plan:** handler tests per kind plus the sanitize check.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** generated content passes through unchanged, Arabic included.

### AIH-106 The rubric coach for freetext answers

- **Parent / sub-features:** AIH. Parent AIH-101.
- **What it does:** `POST /api/ai/rubric` evaluates a written answer against an exercise's rubric checklist.
- **Rules and edge cases:**
  1. Never submits the exercise grade: the learner reviews the suggested ticks and keeps full manual control.
  2. The body caps: prompt 8000 chars, up to 20 rubric lines of 1000, the answer 12000, an optional model answer 8000.
  3. `criteriaMet` re-maps by INDEX against the request's rubric (a model returning fewer entries just yields false for the rest); `score` is the met fraction.
  4. No provider: 400 with `needsSetup` and a `manualHint` for manual ticking or the copy-envelope flow.
- **Data:** none (stateless).
- **API and events:** `POST /api/ai/rubric`. No events.
- **UI:** freetext practice exercises.
- **Repo placement:** `apps/web/src/server/handlers/ai/rubric/route.ts`; `FREETEXT_RUBRIC_SYSTEM`, `freetextRubricPrompt`, `freetextRubricResultSchema` in `packages/core/ai`.
- **Dependencies:** the curriculum exercise runner (separate family).
- **Acceptance:**
  - [ ] The response never writes a grade anywhere.
- **Test plan:** handler tests for the index mapping and the caps.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** answers pass through unchanged, Arabic included.

### AIH-107 Prompt transport: bring your own AI

- **Parent / sub-features:** AIH. Parent AIH-101.
- **What it does:** `GET /api/ai/transport?feature=<name>` returns the AI envelope (system, prompt, schema, manual mode) for a feature; `POST` validates a pasted reply with the same zod schema an in-process provider would satisfy.
- **Rules and edge cases:**
  1. Without a `feature` param the GET is discovery: `{ provider, configured, features }`.
  2. No provider is EVER contacted by this route: the user copies the envelope into any chatbot (or a human expert) and pastes the reply back; the app validates at the boundary.
  3. Prompt builders take query params only; DB lookups happen server-side (a note context resolves from `contextId`).
  4. `feynman-grader` without a sessionId is the offline path (the Feynman page asks on mount, before any session): the envelope invites the learner to paste their own teach-back and invents nothing. A supplied id must be decimal digits naming an existing session; sibling handlers accept looser `Number()` forms, this one does not (the code comment owns the difference).
- **Data:** reads notes, sessions, ideas, sources, journal entries for prompt context; writes nothing.
- **API and events:** `GET` and `POST /api/ai/transport`. No events.
- **UI:** every AI surface's manual mode.
- **Repo placement:** `apps/web/src/server/handlers/ai/transport/route.ts`; `AI_FEATURES`, `getAIFeature`, `getManualMode`, `parseAIEnvelopeResult` and the prompt builders in `packages/core/ai`.
- **Dependencies:** every other AIH entry (this is their offline fallback).
- **Acceptance:**
  - [ ] A pasted reply failing the schema is rejected with the parse error, never partially applied.
- **Test plan:** handler tests for discovery, the envelope shape and the sessionId strictness.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** envelopes carry the learner's text unchanged, Arabic included.

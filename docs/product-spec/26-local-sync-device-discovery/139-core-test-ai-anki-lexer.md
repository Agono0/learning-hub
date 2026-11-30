# Core test contracts: AI modules, registry, transport, AnkiConnect, RFC 4180 lexer

Grounded in `packages/core/tests/{ai-modules,ai-registry,ai-transport,anki-connect,anki}.test.ts` (read this session).

### DISC-573 AI JSON extraction contract

- **What it does:** tests/ai-modules.test.ts (78 lines) pins `extractJson`: pulling valid JSON out of model output.
- **Repo placement:** `packages/core/tests/ai-modules.test.ts` over the AI module.
- **Rules:**
  - Pure JSON object and array strings parse cleanly.
  - Fenced JSON (markdown code fences) and prose-wrapped JSON extract correctly; models rarely answer with bare JSON.
  - Invalid content fails descriptively, never with a raw parse crash.
  - Extraction is total: every model reply either yields JSON or a typed failure.
- **Acceptance:**
  - [ ] Fenced JSON parses to the right value.
  - [ ] Prose-wrapped JSON parses.
  - [ ] Garbage fails with a descriptive error.
- **Baseline:** [x] Implemented: `packages/core/tests/ai-modules.test.ts` shipped.
- **Dependencies:** PLAT-983 (AI surfaces).
- **Notes:** Model output parsing is where AI features meet reality; totality here keeps every caller's error path simple.

### DISC-574 AI registry contract

- **What it does:** tests/ai-registry.test.ts (108 lines) pins the provider plug-in point: registration, lookup, override, defaults, and the manual-mode invariant.
- **Repo placement:** `packages/core/tests/ai-registry.test.ts` over the AI registry.
- **Rules:**
  - The 'none' provider resolves to null: manual mode, no AI calls.
  - Registration, lookup, and override work; an unregistered provider name fails with a descriptive error.
  - `DEFAULT_MODELS` and `defaultModelFor` pin the default-model table per provider.
  - `assertEveryFeatureHasManualMode` is the invariant: every AI feature must work without a provider (the engine half of PLAT-1073).
- **Acceptance:**
  - [ ] 'none' yields null.
  - [ ] An unknown provider name errors descriptively.
  - [ ] The manual-mode invariant passes for every registered feature.
- **Baseline:** [x] Implemented: `packages/core/tests/ai-registry.test.ts` shipped.
- **Dependencies:** PLAT-1073, PLAT-1034.
- **Notes:** The invariant test is the guarantee that no AI feature can ever be provider-locked.

### DISC-575 AI prompt transport contract

- **What it does:** tests/ai-transport.test.ts (199 lines) pins the bring-your-own-AI path: envelope building, round trips, and result parsing against real-world model replies.
- **Repo placement:** `packages/core/tests/ai-transport.test.ts` over the AI transport.
- **Rules:**
  - `buildAIEnvelope` builds the versioned envelope (`ENVELOPE_VERSION`) carrying the feature id from `AI_FEATURES` and the prompt payload.
  - `parseAIEnvelopeResult` accepts fenced JSON, prose-wrapped JSON, and bare arrays; invalid replies and schema violations fail descriptively.
  - The envelope round-trips: what one side builds, the other parses.
  - The feature registry contract is pinned here too: `AI_FEATURES` is the closed feature list.
- **Acceptance:**
  - [ ] A built envelope parses back.
  - [ ] Each real-world reply shape parses.
  - [ ] A schema-violating reply fails descriptively.
- **Baseline:** [x] Implemented: `packages/core/tests/ai-transport.test.ts` shipped.
- **Dependencies:** DISC-573, DISC-574.
- **Notes:** BYO-AI means the transport sees arbitrary providers; liberal parsing with strict validation is the documented posture.

### DISC-576 AnkiConnect protocol contract

- **What it does:** tests/anki-connect.test.ts (50 lines) pins the AnkiConnect request builders and the hub-card to Anki-note mapping.
- **Repo placement:** `packages/core/tests/anki-connect.test.ts` over `src/anki-connect.ts`.
- **Rules:**
  - `buildAnkiVersionRequest`, `buildFindCardsRequest`, and `buildAddNoteRequest` build the exact AnkiConnect action payloads (`action: 'version'`, and so on); the protocol shape is pinned.
  - `mapHubCardToAnkiNote` maps a hub card to the Anki note shape; field mapping is exact and lossless for supported card kinds.
  - Request building is pure; no network in the builders.
  - Unsupported card kinds refuse through the typed error path rather than producing malformed notes.
- **Acceptance:**
  - [ ] Each builder produces its documented payload.
  - [ ] A card round-trips through the mapping with fields intact.
- **Baseline:** [x] Implemented: `packages/core/tests/anki-connect.test.ts` shipped.
- **Dependencies:** DISC-547 (import sibling).
- **Cross-references:** Test-side pair of DISC-838 (canonical implementation entry).
- **Notes:** AnkiConnect is the live-sync counterpart to file import; both pin their protocol shapes against the same upstream behavior.

### DISC-577 Anki RFC 4180 lexer contract

- **What it does:** tests/anki.test.ts (201 lines) pins the delimited-row lexer and its siblings: `parseDelimitedRows` as an RFC 4180 lexer, plus decks, tags, cloze expansion, and HTML sanitization.
- **Repo placement:** `packages/core/tests/anki.test.ts` over `src/anki.ts`.
- **Rules:**
  - `parseDelimitedRows` tokenizes TSV/CSV per RFC 4180: quoted fields, embedded delimiters, escaped quotes, and embedded newlines all tokenize correctly.
  - `parseAnkiDecks` assembles decks from parsed rows; `parseTags` splits and normalizes tag fields.
  - `expandClozeCard` and `sanitizeAnkiHtml` behavior matches the fuzz suite's pinned cases (DISC-557).
  - The lexer never throws on malformed rows; bad rows report and skip.
- **Acceptance:**
  - [ ] Quoted fields with embedded delimiters tokenize.
  - [ ] Embedded newlines inside quotes survive.
  - [ ] A malformed row skips with a report.
- **Baseline:** [x] Implemented: `packages/core/tests/anki.test.ts` shipped.
- **Dependencies:** DISC-557, DISC-553.
- **Notes:** Real exports contain quoted monsters; a naive split-on-tab importer would corrupt them, which is why the lexer is its own pinned unit.

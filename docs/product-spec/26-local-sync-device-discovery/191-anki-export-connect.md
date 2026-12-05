# Core contracts: anki export and connect (formats, protocol, sync modes)

**Status:** reachable - `packages/core/src/anki-connect/index.ts` exists and the import graph reaches it; `packages/core/tests/anki-export-math.test.ts` imports it; not driven in a browser.

Grounded in `packages/core/src/anki-export.ts` and `packages/core/src/anki-connect/index.ts` (read this session).

### DISC-837 Anki export format contract

- **What it does:** anki-export.ts (170 lines) exports decks two ways: Anki-importable tab-separated text and the app's own lossless JSON deck schema.
- **Repo placement:** `packages/core/src/anki-export.ts`, a pure module (zod only) safe for client bundles.
- **Rules:**
  - formatAnkiTxt emits Anki-importable TSV with Anki's #-header config lines; only basic and cloze cards are representable in Anki plain text, so mcq, typein, occlusion, proof_step, grammar, and matching cards are skipped, and the caller is told to use exportDeckToJSON to keep them.
  - Cloze cards keep their double-brace cN markers, which is exactly Anki's cloze syntax, so the file re-imports into Anki itself.
  - Field quoting is RFC-4180 style: a field containing the separator, a quote, or a newline wraps in quotes with internal quotes doubled; empty fields are quoted too so they survive as empty rather than disappearing.
  - Round-trip is byte-exact with parseAnkiTxt (src/anki.ts): format(parse(text)) equals text, and cards survive a parse-format-parse cycle unchanged.
  - exportDeckToJSON and parseHubDeckJson carry every card format losslessly in the app's own schema, validated through validateCardContent.
- **Acceptance:**
  - [ ] A basic and cloze deck round-trips byte-exact through parse and format.
  - [ ] A deck containing an occlusion card exports it only through the JSON path.
- **Baseline:** [x] Implemented: `packages/core/src/anki-export.ts` shipped.
- **Dependencies:** PLAT-1270, PLAT-1314.
- **Notes:** Two formats with two different guarantees: TSV for Anki compatibility with documented loss, JSON for losslessness within the app.

### DISC-838 AnkiConnect protocol contract

- **What it does:** anki-connect/index.ts (129 lines) implements the AnkiConnect API v6 contract: the request and response schemas, note payloads, and the three sync modes.
- **Repo placement:** `packages/core/src/anki-connect/index.ts` (pure zod module).
- **Rules:**
  - Communication is direct HTTP loopback on 127.0.0.1:8765 with a running Anki instance.
  - Requests validate as an action string, a version defaulting to 6, and an optional params record; responses are result plus a nullable error string.
  - Three sync modes exist and are exactly these: live_loopback (full bidirectional push and pull with a running Anki), apkg_export (package-based offline exchange), and mirror_readonly (passive sync importing cards and schedules without mutating Anki).
  - Note payloads map only to Anki's Basic and Cloze models, with Front, Back, Text, and Extra fields and tags; mapHubCardToAnkiNote does the mapping.
  - The persisted sync mapping rows live in the knowledge-graph repo (PLAT-1314) keyed by these modes.
- **Acceptance:**
  - [ ] An unknown sync mode string fails schema validation.
  - [ ] A mirror_readonly sync performs no mutation against Anki.
- **Baseline:** [x] Implemented: `packages/core/src/anki-connect/index.ts` shipped.
- **Dependencies:** PLAT-1270, PLAT-1314.
- **Cross-references:** DISC-576 pins the test file.
- **Notes:** Loopback-only by design: the bridge never talks to a remote host, which keeps the user's card data off the network.

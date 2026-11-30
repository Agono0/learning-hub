# Core test contracts: Anki parsing, portability, apkg internals

Grounded in `packages/core/tests/{anki-import/map,anki-io,anki-portable,apkg-meta,apkg-sqlite-budgets}.test.ts` (read this session).

### DISC-552 Anki unmatched model mapping contract

- **What it does:** tests/anki-import/map.test.ts (168 lines) pins how unmatched plain-text notetypes map to basic cards by their existing ordinals.
- **Repo placement:** `packages/core/tests/anki-import/map.test.ts` over `src/anki-import`.
- **Rules:**
  - A renamed Basic-style notetype with plain templates still maps to basic cards; matching uses structure and ordinals, not just the name.
  - Card ordinals are preserved: the mapping does not reorder or renumber the cards a note produces.
  - Tags parse from the notes' tag field and land on the imported cards.
  - Unmappable models degrade through the skip path (DISC-549) with reasons, never to garbage cards.
- **Acceptance:**
  - [ ] A renamed basic notetype imports as basic cards.
  - [ ] Ordinals are unchanged after mapping.
  - [ ] Tags survive the import.
- **Baseline:** [x] Implemented: `packages/core/tests/anki-import/map.test.ts` shipped.
- **Dependencies:** DISC-549, DISC-550.
- **Notes:** Real users rename their notetypes; name-only matching would skip half the decks in the wild.

### DISC-553 Anki IO round-trip contract

- **What it does:** tests/anki-io.test.ts (460 lines) pins the Anki import/export feature: plain-text parsing, lossless round trips, and synthetic apkg parsing.
- **Repo placement:** `packages/core/tests/anki-io.test.ts` over `src/anki.ts`.
- **Rules:**
  - `parseAnkiTxt` handles Anki plain-text exports: headers, TSV rows, cloze syntax.
  - `formatAnkiTxt` and `parseAnkiTxt` round-trip losslessly for both basic and cloze cards.
  - `parseApkg` is tested against a synthetic .apkg built in-test (fflate zip plus a better-sqlite3 legacy collection); no fixture file is committed.
  - Both openers are covered: the Node default opener (driver loads lazily at call time) and a custom in-memory SqliteOpener for the browser path.
- **Acceptance:**
  - [ ] txt export then import reproduces the cards exactly.
  - [ ] A synthetic apkg parses through both opener paths.
- **Baseline:** [x] Implemented: `packages/core/tests/anki-io.test.ts` shipped.
- **Dependencies:** DISC-547, PLAT-1052.
- **Notes:** Synthetic fixtures keep the repo free of third-party data while still testing the real parse path.

### DISC-554 Anki runtime portability guard

- **What it does:** tests/anki-portable.test.ts (45 lines) is the portability guard for src/anki.ts: the module must load and mostly work where better-sqlite3 cannot exist.
- **Repo placement:** `packages/core/tests/anki-portable.test.ts` over `src/anki.ts`.
- **Rules:**
  - better-sqlite3 is a Node-native addon, unusable in a browser or webview worker; the suite mocks it to throw on import.
  - The anki module loads fine with the driver entirely unavailable.
  - The ZIP and plain-text layers of `parseApkg` never touch the driver.
  - The driver resolves only in the default opener: a valid collection parsed without a custom opener triggers the load, and fails loudly when the driver is absent.
- **Acceptance:**
  - [ ] Module loads with better-sqlite3 mocked absent.
  - [ ] txt and zip parsing work without the driver.
  - [ ] The default opener fails loudly, not silently, without the driver.
- **Baseline:** [x] Implemented: `packages/core/tests/anki-portable.test.ts` shipped.
- **Dependencies:** DISC-553; hub worker runs in-webview (PLAT-1050).
- **Notes:** Lazy driver resolution is what lets one anki module serve Node hosts and the in-webview hub from the same code.

### DISC-555 Apkg meta entry contract

- **What it does:** tests/apkg-meta.test.ts (300 lines) pins `parseApkg` handling of the package meta entry, all on synthetic fixtures.
- **Repo placement:** `packages/core/tests/apkg-meta.test.ts` over `src/anki.ts`.
- **Rules:**
  - Everything is synthetic: tiny SQLite images and ZIPs built in-test with neutral placeholder text; no Anki-authored file is committed to the repo.
  - The meta entry is parsed and honored; packages with and without it both parse.
  - Real-export checks run separately and are described in fixtures/anki-meta/README.md; the committed suite stays self-contained.
  - Malformed meta degrades per the skip doctrine (DISC-549), never a crash.
- **Acceptance:**
  - [ ] A package with meta parses.
  - [ ] A package without meta parses.
  - [ ] Malformed meta reports rather than throws.
- **Baseline:** [x] Implemented: `packages/core/tests/apkg-meta.test.ts` shipped.
- **Dependencies:** DISC-553, DISC-549.
- **Notes:** The committed/synthetic split keeps CI hermetic while still allowing real-world verification outside the repo.

### DISC-556 Apkg sqlite budgets contract

- **What it does:** tests/apkg-sqlite-budgets.test.ts (320 lines) pins parsing budgets over small in-test SQLite images of the legacy Anki collection schema.
- **Repo placement:** `packages/core/tests/apkg-sqlite-budgets.test.ts` over `src/anki.ts`.
- **Rules:**
  - Fixtures are small SQLite images built in-test; the legacy schema (col, notes, cards, plus indexes) is written from the documented Anki 2.1 collection layout, not copied from a real export, and no genuine .apkg exists in the repo.
  - Budgets bound the parse work: oversized collections hit the budget and refuse with a report rather than hanging.
  - The schema's two indexes matter to parse behavior; the fixtures include them so index-dependent paths are exercised.
  - Budget breaches are reported through diagnostics (DISC-549 doctrine).
- **Acceptance:**
  - [ ] An over-budget collection refuses with a report.
  - [ ] In-budget fixtures parse fully.
- **Baseline:** [x] Implemented: `packages/core/tests/apkg-sqlite-budgets.test.ts` shipped.
- **Dependencies:** DISC-549, DISC-555.
- **Notes:** Parse budgets are the importer's answer to hostile or enormous packages; bounded work, honest refusal.

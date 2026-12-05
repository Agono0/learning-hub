# 39-02 Analogy content and generation

**Status:** reachable - `apps/web/app/analogy/page.tsx` exists and the import graph reaches it; `packages/core/tests/structure-mapping-engine.test.ts` imports it; not driven in a browser.

Scope: where analogy content comes from and how it leaves the studio. The code in `packages/core/src/analogy/structure-mapping-engine.ts` does not generate analogies; it ships a hand-written bank and exports review cards from evaluated attempts. Entry IDs APT-201 to APT-203. Verified against branch `docs/product-spec-1`.

Boundary: spec 28 owns protege explanation and spec 21 owns tutoring. ELB-005 owns the analogy block and its limit sentence on a card. This file does not describe model-written analogies because no such code exists (see APT-801).

### APT-201 Curated suite bank and suite selection

- **Parent / sub-features:** APT. Children of the model in APT-101.
- **What it does:** `CALIBRATED_ANALOGICAL_SUITES` is a record keyed by suite id with three suites: `convergence_radiation_oncology` (target "Duncker's Inoperable Stomach Tumor", bases the fortress siege and the oil well fire, decoy "Endoscopic Surgical Biopsy Forceps"), `hydraulic_electrical_conduction` (target Ohm and Kirchhoff circuits, bases "Closed Pressurized Water Piping System" and "Fourier 1D Heat Conduction Bar", decoy "Warehouse Mechanical Conveyor Belt") and `planetary_bohr_quantum_orbit` (target the Bohr hydrogen model, base "Kepler-Newton Solar Planetary Orbit", decoy "Tetherball Swung Around a Pole"). A session starts on the first key in the record and the learner switches suites from the studio.
- **Rules and edge cases:**
  - 1. Suite order is the object key order, so the first suite a new learner sees is whichever key is written first in the file.
  - 2. The bank is code, not data. Adding a suite is a code change reviewed with the engine; a learner or teacher cannot add one.
  - 3. The scorer reads only `keyRelationalAlignments`, base predicates, target predicates and the schema text; the decoy and narrative text reach the learner only through the studio tabs.
  - 4. The first two suites carry two base analogs and the Bohr suite shows one base in the studio list; the transfer-forecast copy about comparing two analogs does not apply to it.
  - 5. Domain claims inside the text (for example the physics statements) are authored prose with no review record in the repo.
- **Data:** Constants only. No table, no migration.
- **API and events:** None. The studio imports the bank directly through the core barrel.
- **UI:** Suite tabs and base analog toggle in `AnalogicalTransferStudio`; the page `apps/web/app/analogy/page.tsx` wraps it.
- **Repo placement:** `packages/core/src/analogy/structure-mapping-engine.ts` (`CALIBRATED_ANALOGICAL_SUITES`); web `apps/web/src/components/AnalogicalTransferStudio.tsx`.
- **Dependencies:** APT-101, APT-103.
- **Acceptance:**
  - [x] A new session opens on `convergence_radiation_oncology`.
  - [x] Selecting a suite resets mappings and schema text.
  - [ ] Every suite offers at least two base analogs, or the studio hides the two-analog comparison copy for it.
- **Test plan:** unit test counting base analogs per suite; component test that the comparison banner is hidden for single-base suites.
- **Sources:** `packages/core/src/analogy/structure-mapping-engine.ts` (read, scenario titles and suite ids); `apps/web/app/analogy/page.tsx` (read); `packages/core/tests/structure-mapping-engine.test.ts` (read).
- **Baseline:** [~] three suites ship in `structure-mapping-engine.ts`; the single-base mismatch is open.
- **Arabic and RTL:** content is English only. A translated bank needs suite titles and narratives per locale; ids stay stable.

### APT-202 Analogical review cards for spaced repetition

- **Parent / sub-features:** APT; uses APT-104 for the bonus.
- **What it does:** `exportAnalogicalToFSRSCards(session)` walks `suiteHistory` and writes one `FSRSAnalogicalCard` per evaluated suite. The id is `fsrs_analogy_<suiteId>`. The front shows the suite title, the first base analog's scenario title and the target scenario title, and asks which abstract schema unifies them. The back shows the schema name, goal, obstacle, solution, the formal condition in backticks, the systematicity score and the forecast as a percent. `suggestedStabilityDays = 5.0 * fsrsStabilityBonus`, one decimal, so 6.5 to 12.5 days. Tags are `analogical-transfer`, `structure-mapping`, `schema-induction` and the target domain name.
- **Rules and edge cases:**
  - 1. A suite attempted twice yields one card, built from the last telemetry stored for it.
  - 2. The front always names `baseAnalogs[0]`, even when the learner worked from the second base, so the card can describe a story the learner never used.
  - 3. A poor attempt still produces a card, and its back prints the low score next to the correct schema.
  - 4. Cards are returned as objects. The studio has two actions: copy the JSON, and "Export to Deck Engine", which calls the optional `onExportCards` prop. `apps/web/app/analogy/page.tsx` renders the studio without that prop, so on the shipped page the export action inserts nothing.
  - 5. The copy action calls `navigator.clipboard.writeText` without waiting for it and shows "Copied Analogical FSRS JSON to clipboard!" for three seconds even if the browser refused the write.
  - 6. Suites in a session that came from custom input are skipped (see APT-203).
- **Data:** `FSRSAnalogicalCard`: id, front, back, schemaCategory, suggestedStabilityDays, tags. Not stored; no card row is created.
- **API and events:** No route. Clipboard write in the studio, and the host callback `onExportCards(cards)` when a host supplies one.
- **UI:** The `fsrs_deck` tab of the studio with copy and export actions; no error state exists for a refused clipboard write.
- **Repo placement:** `packages/core/src/analogy/structure-mapping-engine.ts` (`exportAnalogicalToFSRSCards`); web `AnalogicalTransferStudio.tsx`; test in `structure-mapping-engine.test.ts`.
- **Dependencies:** APT-103, APT-104; the card model of spec 10 for any future insert.
- **Acceptance:**
  - [x] After a perfect attempt the export returns one card whose back contains "Gentner Systematicity Score".
  - [ ] The card front names the base analog the learner actually used.
  - [ ] The page passes `onExportCards`, and the export action creates real cards through the card repository.
  - [ ] A refused clipboard write shows an error instead of "Copied".
- **Test plan:** existing export test; add a second-base test and a clipboard-denied UI test.
- **Sources:** `packages/core/src/analogy/structure-mapping-engine.ts` (read); `packages/core/tests/structure-mapping-engine.test.ts` (read); `apps/web/src/components/AnalogicalTransferStudio.tsx` (read, copy handler).
- **Baseline:** [~] export function and the callback prop exist in `AnalogicalTransferStudio.tsx`; deck insertion is [ ] because the page passes no callback.
- **Arabic and RTL:** card text is English with Latin math notation, which stays left to right inside any right-to-left card.

### APT-203 Custom suites in a session and the export mismatch

- **Parent / sub-features:** APT-201, APT-202.
- **What it does:** The session constructor takes an optional `customSuites` record and the studio takes an `initialSuites` prop, so a host can run the same state machine over other suites. The card export does not follow that choice: it looks each suite id up in `CALIBRATED_ANALOGICAL_SUITES`, not in the suites the session was built with.
- **Rules and edge cases:**
  - 1. A custom suite id that is not in the calibrated bank is evaluated and scored but produces no card, with no warning.
  - 2. A custom suite that reuses a calibrated id produces a card with the calibrated suite's text, not the custom text.
  - 3. If `customSuites` is empty the first suite id is an empty string and `getCurrentSuite` returns null; the studio must handle a null suite.
  - 4. `completedSuiteIds` can then list ids that no export will cover.
- **Data:** None beyond APT-101.
- **API and events:** None.
- **UI:** Studio props `initialSuites` and `onExportCards` exist; `apps/web/app/analogy/page.tsx` passes neither, so the page always runs the calibrated bank.
- **Repo placement:** `packages/core/src/analogy/structure-mapping-engine.ts` constructor and `exportAnalogicalToFSRSCards`; web `AnalogicalTransferStudio.tsx`.
- **Dependencies:** APT-201, APT-202.
- **Acceptance:**
  - [ ] Card export uses the suites the session was built with.
  - [ ] A custom suite id absent from the bank still produces a card.
  - [ ] An empty suites record renders a defined empty state in the studio.
- **Test plan:** unit test with a custom suite and a custom suite that reuses a calibrated id; component test for the empty record.
- **Sources:** `packages/core/src/analogy/structure-mapping-engine.ts` (read, constructor and export function); `apps/web/src/components/AnalogicalTransferStudio.tsx` (read, props and imports).
- **Baseline:** [ ] export honouring custom suites is not built; the constructor argument exists in `structure-mapping-engine.ts`.
- **Arabic and RTL:** no direction-specific behavior.

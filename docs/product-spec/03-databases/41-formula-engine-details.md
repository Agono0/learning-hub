# 03.41 Formula engine details: lexer, parser, type checker, safe evaluation (full template entries)

Header: repo checked at commit d5f719f. Template: `../00-entry-template.md`. Research: `../research/notion-inventory-01-databases.md` (formula language concepts, ideas), `../research/appflowy-inventory-02-databases-views.md` (formula syntax concepts, ideas).

These entries expand DBS-060 (formula language and parser), DBS-062 (safe evaluation) and DBS-064 (caching and recompute), all short entries. The function library lives in `06-formula-function-reference.md` (FN entries, pinned); the editor in DBS-189 and DBS-065 (pinned). This file owns the machinery: lexing, parsing, checking, evaluating, caching. Pinned acceptances from the short entries: positioned errors, never throwing; rename rewrite; quote normalization; 10 KB parse under 5 ms; step budget 100,000; depth limit; no network, storage or DOM; cycle refusal on save; 100,000-AST fuzz; dependency-driven invalidation; the 50,000-row benchmark under 200 ms.

### DBS-494 The formula lexer

- **Parent / sub-features:** DBS-060. Children: DBS-495.
- **What it does:** text becomes tokens, in both writing systems.
- **Rules and edge cases:**
  1. Token classes: literals (number, string, boolean, date), identifiers, `prop("Name")` reference, operators, punctuation, comments (DBS-060 summary, pinned grammar scope).
  2. Strings accept straight or curly quotes; curly quotes normalize to straight at lex time (DBS-060 acceptance, pinned; phones and word processors type curly, the language sees one form).
  3. Arabic-Indic digit literals (٠١٢٣٤٥٦٧٨٩) lex as numbers equal to their Western forms (DBS-060.4, verified from the lane file; the decimal separator in Arabic context (٫) lexes correctly, proposal).
  4. Identifiers accept Arabic letters (DBS-060.4, pinned; function names stay English per the FN entries, but property names and variables are Arabic-capable).
  5. The lexer never throws: unrecognized input produces error tokens with positions (DBS-060 acceptance family, pinned posture; the parser turns them into positioned errors).
- **Data:** none.
- **API and events:** none.
- **UI:** none directly.
- **Repo placement:** `packages/core/src/databases/formula/lexer.ts` (new), tests (new).
- **Dependencies:** DBS-060, DBS-495.
- **Acceptance:**
  - [ ] Curly-quote normalization test.
  - [ ] Arabic-Indic literal test.
  - [ ] Error-token no-throw test.
- **Test plan:** unit with a token fixture table, Arabic cases included.
- **Sources:** grammar per DBS-060 (verified from the lane file); mechanics proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** rules 3 and 4 are this entry's purpose.

### DBS-495 The parser and AST

- **Parent / sub-features:** DBS-060, DBS-060.1. Children: DBS-494.
- **What it does:** tokens become a typed syntax tree.
- **Rules and edge cases:**
  1. The grammar covers: binary and unary operators with documented precedence (`^` binds tightest, then `* / %`, then `+ -`, then comparisons, then `not`, `and`, `or`), `if`, `ifs`, function calls, method calls, parenthesization, comments (DBS-060 summary, pinned; precedence table pinned here as the authority).
  2. The AST is immutable and position-annotated: every node carries start and end offsets (proposal; the editor's error underlines and DBS-496's messages depend on it).
  3. The parser recovers: after an error it synchronizes at the next expression boundary and continues (proposal; one typo yields one error, not forty cascades).
  4. Parsing a 10 KB formula takes under 5 ms (DBS-060 acceptance, pinned; CI-measured).
  5. The parser is total: any token stream yields an AST plus errors, never an exception (DBS-060 acceptance, pinned).
- **Data:** the AST (in-memory).
- **API and events:** none.
- **UI:** none directly.
- **Repo placement:** `packages/core/src/databases/formula/parser.ts` (new), tests (new).
- **Dependencies:** DBS-060, DBS-494, DBS-496.
- **Acceptance:**
  - [ ] Precedence table test per operator pair.
  - [ ] Recovery test (multiple errors reported).
  - [ ] 5 ms budget test.
- **Test plan:** unit; property-based round-trip (parse-print-parse).
- **Sources:** grammar per DBS-060 summary (verified); mechanics proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** identifiers per DBS-494 rule 4.

### DBS-496 Positioned parse errors

- **Parent / sub-features:** DBS-495. Children: DBS-189 (editor states pinned).
- **What it does:** errors that tell you where and what.
- **Rules and edge cases:**
  1. Every error carries line, column and message (DBS-060 acceptance, pinned); the editor underlines the span (DBS-189's family, coordinate).
  2. Messages name the construct and the expectation: "expected ) after argument 2 of if(" not "parse error" (proposal; message templates are locale-keyed, English and Arabic at launch).
  3. Suggestions ship for the common cases: unbalanced paren offers the fix position; unknown function suggests the nearest FN entry by edit distance (proposal; "did you mean concat?").
  4. Errors order by position, deduplicated by span (proposal; recovery per DBS-495 rule 3 must not multiply reports).
  5. Error rendering never evaluates: a formula with errors shows errors, runs nothing (proposal; no partial evaluation of broken input, the DBS-499 safety story starts here).
- **Data:** none.
- **API and events:** none.
- **UI:** the underline and message list (editor lane of DBS-189).
- **Repo placement:** core (new), tests (new).
- **Dependencies:** DBS-060, DBS-189, DBS-495, DBS-499.
- **Acceptance:**
  - [ ] Message quality test per error class.
  - [ ] Suggestion test.
  - [ ] No-partial-evaluation test.
- **Test plan:** unit.
- **Sources:** positioned errors per DBS-060 acceptance (verified); mechanics proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** messages localize; positions are script-agnostic offsets.

### DBS-497 Name-to-id resolution and rename rewrite

- **Parent / sub-features:** DBS-060, DBS-060.2. Children: DBS-294 (propagation family).
- **What it does:** formulas reference properties by id, read and write by name.
- **Rules and edge cases:**
  1. Storage references property ids; the text form shows names (DBS-060 summary, pinned; the text is a rendering, the id is the truth).
  2. Renaming a property rewrites formulas that reference it (DBS-060 acceptance, pinned; the rewrite is part of the rename transaction per DBS-294's family).
  3. Duplicate property names resolve with disambiguation in the text form: `prop("Status")` picks the visible-first, and the editor flags ambiguous names with a warning (proposal; duplicate names are legal but warned).
  4. A deleted property's reference renders as `prop("[deleted]")` and evaluates to an error value, with the formula editor flagging it (proposal; the DBS-394 family invalidation posture).
  5. Import of formulas (templates, database duplication) re-resolves names to the target database's ids (proposal; DBS-288's family duplication carries formulas that still point correctly).
- **Data:** id-based references in the stored formula.
- **API and events:** rename rewrite events.
- **UI:** the ambiguity warning.
- **Repo placement:** core resolver (new), tests (new).
- **Dependencies:** DBS-060, DBS-288, DBS-294, DBS-394.
- **Acceptance:**
  - [ ] Rename rewrite test across all referencing formulas.
  - [ ] Ambiguity warning test.
  - [ ] Duplication re-resolution test.
- **Test plan:** unit.
- **Sources:** id-based references per DBS-060 summary (verified); mechanics proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** Arabic property names resolve identically.

### DBS-498 The static type checker

- **Parent / sub-features:** DBS-060, DBS-060.3. Children: DBS-063 (result types pinned), DBS-189.
- **What it does:** types are checked before anything runs.
- **Rules and edge cases:**
  1. The checker infers each expression's type from the schema: property types are known, function signatures come from the FN entries' declared signatures (proposal; the FN file is the signature source of truth, conformance-tested).
  2. The inferred result type shows in the editor (DBS-060.3, verified from the lane file; DBS-189's family renders it).
  3. Type errors are positioned and messaged like parse errors (DBS-496's family, proposal): "dateDiff expects dates, got text and date".
  4. Union types model nullable: every property value is `T | empty`; functions declare empty-handling (proposal; `sum` skips empties per the DBS-150 family semantics, and the checker knows).
  5. The checker runs on every keystroke-debounced edit, under 10 ms for typical formulas (proposal; checking is parsing plus a tree walk, cheap by construction).
- **Data:** none.
- **API and events:** none.
- **UI:** the inferred type display.
- **Repo placement:** core checker (new), tests (new).
- **Dependencies:** DBS-060, DBS-063, DBS-150, DBS-189, DBS-496, FN signature table.
- **Acceptance:**
  - [ ] Signature conformance test against FN entries.
  - [ ] Nullable modeling test.
  - [ ] Keystroke budget test.
- **Test plan:** unit; property-based (random well-typed ASTs check clean).
- **Sources:** the checker per DBS-060.3 (verified from the lane file); mechanics proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** type names in messages localize.

### DBS-499 The safe evaluator

- **Parent / sub-features:** DBS-062. Children: DBS-500.
- **What it does:** running formulas as untrusted input.
- **Rules and edge cases:**
  1. Evaluation is a tree-walking interpreter over the AST, never `eval`, never code generation (proposal; the DBS-062 "untrusted input" posture, pinned; there is no path from formula text to host code).
  2. No function reaches the network, storage or the DOM (DBS-062 acceptance, pinned; the capability simply does not exist in the interpreter's environment, enforced by construction, tested by audit).
  3. Every step (node evaluation) decrements the shared step budget (DBS-062.1, pinned); exhaustion returns a typed "too complex" error value for the cell (proposal; error cells, not crashes).
  4. Recursion is impossible by construction (no self-reference in the grammar) and depth is capped anyway for deeply nested expressions (DBS-062 acceptance, pinned; the cap is 100 levels, proposal).
  5. Error values propagate per function declarations: most functions propagate the first error, aggregating functions skip error cells and note the skip (proposal; pinned per-function in the FN entries where relevant).
- **Data:** none.
- **API and events:** error values carry machine-readable kinds.
- **UI:** error cells render per DBS-063's family.
- **Repo placement:** core evaluator `packages/core/src/databases/formula/eval.ts` (new), tests (new).
- **Dependencies:** DBS-060, DBS-062, DBS-063, DBS-495, DBS-500.
- **Acceptance:**
  - [ ] No-capability audit test (static check that eval imports nothing dangerous).
  - [ ] Budget exhaustion test.
  - [ ] Depth cap test.
- **Test plan:** unit; security review.
- **Sources:** safety requirements per DBS-062 acceptance (verified); mechanics proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** none.

### DBS-500 Evaluation limits, fuzzing and determinism

- **Parent / sub-features:** DBS-062.1, DBS-062.3. Children: DBS-499.
- **What it does:** the budgets, the fuzzer, and same-input-same-output.
- **Rules and edge cases:**
  1. Step budget: 100,000 steps per evaluation (DBS-062 acceptance, pinned default); the budget is per cell evaluation, shared across nested calls (proposal).
  2. The CI fuzz test runs 100,000 random ASTs with a fixed seed, asserting no crash and no run beyond the budget (DBS-062 acceptance, pinned; the seed is pinned in the test, failures reproduce).
  3. Evaluation is deterministic: no wall-clock, no randomness, no ambient state except explicit `now()`-family functions whose semantics the FN entries pin (proposal; `now()` evaluates once per recompute pass, not per row).
  4. Same input, same output across platforms: number formatting and float behavior use the core's numeric utilities (proposal; the DBS-181 family, no platform-dependent float stringification).
  5. Regex functions (`test`, `regexReplace`, FN-010 and FN-011) run with the DBS-466 rule 2 caps (pinned pattern: length and time limits, no catastrophic backtracking).
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** core (new), fuzz harness (new), tests (new).
- **Dependencies:** DBS-062, DBS-181, DBS-466, DBS-499, FN-010, FN-011.
- **Acceptance:**
  - [ ] Fuzz suite green with the pinned seed.
  - [ ] Determinism test (same AST, two runs, identical outputs).
  - [ ] `now()` once-per-pass test.
- **Test plan:** fuzz; unit.
- **Sources:** budgets and fuzzing per DBS-062 acceptance (verified); determinism proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** none.

### DBS-501 Method-call syntax

- **Parent / sub-features:** DBS-060. Children: DBS-498.
- **What it does:** `list.map(x => ...)` and friends.
- **Rules and edge cases:**
  1. Method calls on lists and strings are sugar over functions: `list.map(fn)` is `map(list, fn)` (DBS-060 summary, pinned construct; the desugaring is in the parser, proposal, so the evaluator knows one form).
  2. Lambdas are single-expression with one or two parameters (`x`, or `x, i` for index) (proposal; no closures, no captured mutable state, the DBS-499 safety posture).
  3. Method availability is typed: the checker knows which methods exist on which types (DBS-498's signature table, proposal; `5.map(...)` is a type error with a message).
  4. Chaining composes: `a.map(f).filter(g).join(", ")` type-checks left to right (proposal; the checker's inference threads through).
  5. Lambda bodies count into the step budget per iteration (proposal; a 10,000-item map multiplies steps, the budget catches runaway maps honestly).
- **Data:** none.
- **API and events:** none.
- **UI:** none directly.
- **Repo placement:** parser desugar (new), checker rules (new), tests (new).
- **Dependencies:** DBS-060, DBS-495, DBS-498, DBS-499, DBS-500.
- **Acceptance:**
  - [ ] Desugar equivalence test.
  - [ ] Typed-method error test.
  - [ ] Budget accounting test on large lists.
- **Test plan:** unit.
- **Sources:** method syntax per DBS-060 summary (verified); mechanics proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** lambda parameters accept Arabic identifiers per DBS-494 rule 4.

### DBS-502 Formula caching and invalidation

- **Parent / sub-features:** DBS-064, DBS-064.1. Children: DBS-164 (rollup caching pinned), DBS-265 (dependency graph).
- **What it does:** computed values cache per row and invalidate by dependency.
- **Rules and edge cases:**
  1. The cache key is (row id, formula property id, formula version) (proposal; editing the formula bumps its version, invalidating all rows at once).
  2. Dependency edges derive from the AST: properties read, relations traversed (proposal; the DBS-265 graph, reused; edges recompute on formula save).
  3. Editing one cell recomputes only dependent formulas of that row and downstream dependents (DBS-064 acceptance, pinned; the transitive closure over edges, computed incrementally).
  4. `now()`-dependent formulas never cache across recompute passes (proposal; DBS-500 rule 3's semantics make this consistent).
  5. The benchmark: 50,000 rows and 5 formulas, initial pass under 200 ms (DBS-064 acceptance, pinned; CI-measured).
- **Data:** the cache (new migration, number assigned at implementation).
- **API and events:** invalidation events feed live views (the DBS-272 family).
- **UI:** none directly.
- **Repo placement:** core cache (new), tests (new).
- **Dependencies:** DBS-062, DBS-064, DBS-164, DBS-265, DBS-272, DBS-500.
- **Acceptance:**
  - [ ] Edge-derivation test from ASTs.
  - [ ] Benchmark test (pinned number).
  - [ ] `now()` no-cache test.
- **Test plan:** unit; performance.
- **Sources:** caching model per DBS-064 (verified from the lane file); mechanics proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** none.

### DBS-503 Background recompute and the progress chip

- **Parent / sub-features:** DBS-064, DBS-064.2. Children: DBS-502.
- **What it does:** big recomputes happen in the background with honest progress.
- **Rules and edge cases:**
  1. Recomputes over 10,000 affected rows run in the background job queue (proposal; below that, inline, the threshold measured).
  2. The progress chip shows while a background recompute runs: affected count, percent, cancellable (DBS-064.2's chip, pinned; cancel leaves computed rows cached and the rest marked stale, proposal).
  3. Stale formula cells render their last value with a stale marker, never blank (proposal; the DBS-392 family honesty about freshness).
  4. Schema changes that alter types mark affected formulas' caches stale and recompute lazily on read plus eagerly in the background (proposal; read-your-writes immediately, the rest catches up).
  5. Recompute jobs respect the DBS-461 family job manners: batched, yield between batches, pausable (proposal; same discipline, shared queue).
- **Data:** stale markers with the cache.
- **API and events:** job progress events.
- **UI:** the chip, stale markers.
- **Repo placement:** worker (new), web chip (new), tests (new).
- **Dependencies:** DBS-064, DBS-392, DBS-461, DBS-502.
- **Acceptance:**
  - [ ] Threshold routing test.
  - [ ] Cancel-semantics test.
  - [ ] Stale rendering test.
- **Test plan:** unit; integration.
- **Sources:** the chip per DBS-064.2 (verified from the lane file); mechanics proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the chip and markers localize.

# Platform Spec Entries - Core Modules S

**Status:** reachable - `packages/core/src/physio.ts` exists and the import graph reaches it; `packages/core/tests/physio.test.ts` imports it; not driven in a browser.

Platform-specific entries for the platform-specific lane. Batch 144, file 1 of 3: five core modules continuing the packages/core vein. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1645

What it does: Physiology-to-learning correlations over daily rows. The server joins `physio_log` with `v_daily_reviews` and passes arrays of daily rows in; the module returns correlation insights that are deliberately small-N honest - they say "not enough data" instead of overclaiming when sample sizes are thin. Interfaces carry `SleepRetentionDay` with `sleepHours` and the fraction correct that day (0..1, computed as correct/reviews from the daily-reviews view).

Repo placement: `packages/core/src/physio.ts` (164 lines).

Rules:

- Pure functions over arrays; no DB access inside the module - the caller performs the join and passes the arrays.
- Small-N honest: insufficient samples return a "not enough data" style insight rather than a correlation number.
- Sleep-vs-retention input is per-day `sleepHours` plus a 0..1 fraction correct, sourced from `v_daily_reviews`.

Acceptance:

- [x] Sleep-vs-retention input type `SleepRetentionDay` exists with `sleepHours` and a 0..1 correct fraction
- [x] Module is pure: the server joins `physio_log` with `v_daily_reviews` and passes arrays in
- [x] Thin samples yield "not enough data" insights instead of overclaimed correlations

Baseline: Implemented. Physio correlation module shipped in packages/core; server does the join and passes arrays.

Dependencies: physio-log route handler PLAT-1241; the `physio_log` table PLAT-627; `v_daily_reviews` as the daily outcomes source.

Notes: An exports-grep confirms interfaces for sleep and other daily physio rows; retention uses the 0..1 fraction rather than raw counts so days with different review volumes compare fairly.

### PLAT-1646

What it does: Plugin contract. A plugin is one `setup(ctx)` function that subscribes to platform events and pushes contributions into the registries handed to it; the rest of the object is metadata (`name`, `version`, `description`) used for logs, dedupe and help output. `definePlugin` validates the plugin shape at the boundary with zod so a malformed plugin fails at load time with a clear message instead of failing at emit time with a confusing one.

Repo placement: `packages/core/src/plugin.ts` (183 lines).

Rules:

- A plugin is `setup(ctx)` plus metadata; no other required members.
- `setup(ctx)` subscribes to events and pushes contributions into the registries it is handed - plugins do not reach into other modules directly.
- `definePlugin` validates shape with zod at the boundary.
- Malformed plugins fail at load time with a clear message, not at emit time.
- Metadata (`name`/`version`/`description`) is used for logs, dedupe and help output.

Acceptance:

- [x] Plugin contract defined as `setup(ctx)` plus name/version/description metadata
- [x] `definePlugin` validates plugin shape with zod at load time
- [x] Load-time failure for malformed plugins with a clear message
- [x] Metadata used for logs, dedupe and help output as documented

Baseline: Implemented. Plugin contract shipped in packages/core.

Dependencies: plugin loader PLAT-1647 (loads and validates plugins against this contract); event-bus PLAT-1084 (the events plugins subscribe to).

Notes: Distribution shapes are documented in the file header (recorded descriptively); the loader entry covers the directory-scan mechanics.

### PLAT-1647

What it does: Plugin loader. Three ways plugins get in: `loadPlugins(dirs, { storage? })` scans each directory for plugin modules (`index.ts`, `index.js`, `index.mjs`, dynamic import); a directory may BE a plugin or CONTAIN plugin subdirectories one level deep, so both `loadPlugins(['plugins/example-echo'])` and `loadPlugins(['plugins'])` work; relative paths resolve against `process.cwd()`. The filesystem walk lives behind the `PluginSourceStorage` seam, with a Node default built on fs/path/url.

Repo placement: `packages/core/src/plugin-loader.ts` (339 lines).

Rules:

- Entry is `loadPlugins(dirs, { storage? })`; each dir is scanned for `index.ts` / `index.js` / `index.mjs` and loaded by dynamic import.
- A directory may be a plugin itself or contain plugin subdirectories, exactly one level deep.
- Relative paths resolve against `process.cwd()`.
- The filesystem walk is behind the `PluginSourceStorage` seam; the Node default uses fs/path/url and is created inside the loader when no storage is passed.

Acceptance:

- [x] `loadPlugins(dirs, { storage? })` scans for `index.ts`/`index.js`/`index.mjs` via dynamic import
- [x] Directories may be plugins or contain plugin subdirs one level deep
- [x] Relative paths resolve against `process.cwd()`
- [x] Filesystem access behind `PluginSourceStorage` with a Node fs/path/url default

Baseline: Implemented. Plugin loader shipped in packages/core.

Dependencies: plugin contract PLAT-1646; storage-seam pattern consistent with the vault `storage` seam PLAT-1601.

Notes: The storage seam keeps the filesystem walk testable off-Node; one-level-deep containment is a deliberate bound so plugin trees do not recurse arbitrarily.

### PLAT-1648

What it does: Practice engine - exercise types, graders and the type catalog. Pure and deterministic; persistence and scheduling live in packages/db, where exercises become `exercise`-format cards graded through executeReview. The barrel re-exports `schema`, `grade`, `text`, `catalog`, `to-text` and `successive-relearning`.

Repo placement: `packages/core/src/practice/index.ts` (12-line barrel over the practice directory).

Rules:

- Pure and deterministic; no persistence or scheduling inside the package.
- Persistence and scheduling live in packages/db: exercises persist as `exercise`-format cards and are graded through executeReview.
- The barrel exports exactly schema, grade, text, catalog, to-text and successive-relearning.

Acceptance:

- [x] Practice directory re-exports schema, grade, text, catalog, to-text, successive-relearning
- [x] Module is pure and deterministic with no persistence inside packages/core
- [x] Exercises integrate as `exercise`-format cards graded through executeReview in packages/db

Baseline: Implemented. Practice engine shipped in packages/core with persistence in packages/db.

Dependencies: executeReview PLAT-1496 (grading of `exercise`-format cards); successive-relearning core module specced separately.

Notes: The `exercise`-format card reuse means practice questions ride the existing review pipeline instead of a parallel scheduler.

### PLAT-1649

What it does: Pretesting and errorful generation engine - the "guess before you study" protocol that converts the pretesting effect into a schedulable practice policy. The header records the research basis: the pretesting effect (Richland, Kornell and Kao 2009; Kornell, Hays and Bjork 2009) - attempting to retrieve an answer BEFORE studying - as one of learning science's most counter-intuitive findings, turned here into an engine.

Repo placement: `packages/core/src/pretesting/index.ts` (643 lines).

Rules:

- Engine encodes pretesting / errorful generation as a schedulable practice policy, not an ad-hoc prompt.
- The research basis in the header (Richland/Kornell/Kao 2009; Kornell/Hays/Bjork 2009) is the repo's framework note, recorded descriptively.
- Zod is imported for boundary validation.

Acceptance:

- [x] Pretesting engine exists at `packages/core/src/pretesting/index.ts`
- [x] Engine implements the guess-before-you-study protocol as a schedulable policy
- [x] Research basis recorded in the file header as descriptive context

Baseline: Implemented. Pretesting engine shipped in packages/core.

Dependencies: errorful-generation sibling research line (see productive-failure PLAT-1650); schedulable policy integrates with the review pipeline.

Notes: Distinct from the top-level `pretesting` cognitive route handler PLAT-1550 (that entry covers the API surface; this one covers the core engine). The 643-line size reflects a full engine with types, policy and tests-facing seams.

---

_Batch 144, file 1 of 3. Entries PLAT-1645 through PLAT-1649. Sources: packages/core/src heads (physio.ts, plugin.ts, plugin-loader.ts, practice/, pretesting/), 2026-11-29._

# Platform Spec Entries - Web Lib E

**Status:** reachable - `apps/web/src/lib/embeddings-client.ts` exists and the import graph reaches it; `apps/web/tests/import-summary.test.ts` imports it; not driven in a browser.

Platform-specific entries for the platform-specific lane. Batch 152, file 3 of 3: apps/web/src/lib modules (embeddings-client, gsap, html-limit, import-summary, motion). Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1715 Embeddings client contract

What it does: On-device embedding engine (browser only): MiniLM-L6-v2 via transformers.js (WASM). Nothing leaves the machine - the model is fetched once from the HF CDN (or served locally after cache) and inference runs in-page. Kept out of packages/core on purpose: core stays dependency-free; this is a web-app capability behind a runtime-neutral port shape.

Repo placement: `apps/web/src/lib/embeddings-client.ts` (82 lines, 'use client').

Rules:

- Model is MiniLM-L6-v2 via transformers.js WASM, browser-only.
- Inference is fully on-device; the model downloads once from the HF CDN then caches locally.
- Deliberately not in packages/core: core stays dependency-free.
- Exposed behind a runtime-neutral port shape.

Acceptance:

- [x] On-device MiniLM-L6-v2 inference via WASM
- [x] One-time model fetch with local caching
- [x] Kept out of core; port-shaped capability

Baseline: Implemented. Embeddings client shipped in apps/web.

Dependencies: embeddings core PLAT-1623 (port/contract); power-tools repo DISC-1173 (similarity consumer).

Notes: The dependency-free core rule is why the embedding engine lives in the app layer.

### PLAT-1716 GSAP loader contract

What it does: Lazy GSAP loader - the ONLY place this app touches gsap at runtime. GSAP must never be imported (or have `registerPlugin` called) at module scope: the Node-env integration tests render web components with `renderToString` (no jsdom, no window), where a top-level gsap import would execute and crash them. Callers instead await `loadGsap()` inside a client effect; the dynamic import is cached, so gsap plus ScrollTrigger load exactly once, ScrollTrigger registers exactly once, and the bundle stays lean (gsap is code-split out of the initial chunk).

Repo placement: `apps/web/src/lib/gsap.ts` (37 lines).

Rules:

- No module-scope gsap import or registerPlugin anywhere else in the app.
- Callers `await loadGsap()` inside a client effect.
- Dynamic import cached: gsap and ScrollTrigger load and register exactly once.
- Code-split out of the initial bundle.

Acceptance:

- [x] Single lazy loader; no module-scope gsap usage elsewhere
- [x] Exactly-once load and ScrollTrigger registration
- [x] SSR/renderToString tests safe (no window needed at import)

Baseline: Implemented. GSAP lazy loader shipped in apps/web.

Dependencies: motion foundation PLAT-1719 for the app's animation conventions.

Notes: The loader is the enforcement point that keeps server rendering from ever executing gsap.

### PLAT-1717 HTML limit error contract

What it does: Maps the HTML parser's size refusal (`HtmlTooLargeError` from core html-scan) to a 422 `ApiError`. The message is fixed text: it never echoes the page, the chapter or the limit math, and a partial import is not offered.

Repo placement: `apps/web/src/lib/html-limit.ts` (16 lines).

Rules:

- `HtmlTooLargeError` maps to a 422 ApiError; anything else returns null.
- The error message is fixed text - no page content, chapter names or limit math echoed.
- No partial import offered.

Acceptance:

- [x] HtmlTooLargeError -> 422 mapping
- [x] Fixed non-echoing message
- [x] No partial import path

Baseline: Implemented. HTML limit mapping shipped in apps/web.

Dependencies: html-scan core PLAT-1630; api helpers PLAT-1705.

Notes: Fixed text keeps import errors from leaking page content back to the caller.

### PLAT-1718 Import summary contract

What it does: Plain-language summary of an /api/import result, built only from the fields the API returns: `imported`, `rejectedCards` (cards that failed validation) and `skippedModels` (note types the importer does not support, so their notes were not imported). The API does not say how many notes a skipped type held or why a card was rejected, so none of that is invented.

Repo placement: `apps/web/src/lib/import-summary.ts` (54 lines).

Rules:

- Summary uses only `imported`, `rejectedCards`, `skippedModels` from the API result.
- Never invents counts or reasons the API does not provide.

Acceptance:

- [x] Summary built only from the three documented fields
- [x] No invented counts or rejection reasons

Baseline: Implemented. Import summary shipped in apps/web.

Dependencies: anki-import route family PLAT-1190.

Cross-references: Duplicate of PLAT-971 (canonical) for the same subject.

Notes: "Built only from what the API returns" is the honesty rule for user-facing import reporting.

### PLAT-1719 Clay motion foundation contract

What it does: Clay motion foundation for the claymorphism design system: shared framer-motion springs, stagger constants, variants and SSR-safe entrance components (`ClayIn`, `Reveal`, `Stagger`, `StaggerItem`). Motion law (recorded descriptively from the header): animate transform/opacity only, enter fast, stagger totals under 300ms. The springs mirror the CSS token `--ease-clay: cubic-bezier(0.34, 1.56, 0.64, 1)`.

Repo placement: `apps/web/src/lib/motion.tsx` (299 lines, 'use client').

Rules:

- Animate transform and opacity only.
- Entrances are fast; stagger totals stay under 300ms.
- Springs mirror the `--ease-clay: cubic-bezier(0.34, 1.56, 0.64, 1)` CSS token.
- Entrance components (`ClayIn`, `Reveal`, `Stagger`, `StaggerItem`) are SSR-safe.

Acceptance:

- [x] Transform/opacity-only motion with sub-300ms staggers
- [x] Springs matching the `--ease-clay` token
- [x] SSR-safe entrance components exported

Baseline: Implemented. Clay motion foundation shipped in apps/web.

Dependencies: design tokens PLAT-1615 (the ease token); framer-motion.

Notes: The transform/opacity-only law keeps animations on the compositor: no layout thrash in a learning UI.

---

_Batch 152, file 3 of 3. Entries PLAT-1715 through PLAT-1719. Sources: apps/web/src/lib heads (embeddings-client.ts, gsap.ts, html-limit.ts, import-summary.ts, motion.tsx), 2026-11-29._

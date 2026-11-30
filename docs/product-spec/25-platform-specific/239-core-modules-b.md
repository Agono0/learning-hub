# Platform: core modules B (a11y, AI barrel, analogy, anchored, AnkiConnect)

Grounded in `packages/core/src/{a11y/index.ts,ai/index.ts,analogy/index.ts,anchored/index.ts,anki-connect/index.ts}` (read this session).

### PLAT-1605 Accessibility domain contract

- **What it does:** `packages/core/src/a11y/` is the core accessibility and WCAG 2.2 AAA domain module, re-exported through the thin `a11y.ts` entry.
- **Repo placement:** `packages/core/src/a11y/`.
- **Rules:**
  - The public path `@learning-hub/core/a11y` resolves through the barrel to the wcag module; the entry file stays a pure re-export.
- **Acceptance:**
  - [ ] The barrel pattern holds.
- **Baseline:** [x] Implemented: `packages/core/src/a11y/` shipped.
- **Dependencies:** None.
- **Notes:** WCAG 2.2 AAA is the recorded target level.

### PLAT-1606 AI layer barrel contract

- **What it does:** `packages/core/src/ai/` is the AI layer: the port (AIClient interface), provider registry, prompt-transport envelope machinery, manual-mode definitions, and the prompt library.
- **Repo placement:** `packages/core/src/ai/`.
- **Rules:**
  - Zero AI SDK dependencies in core: provider implementations (Anthropic, OpenAI, Ollama, custom HTTP) live in `@learning-hub/ai-adapters` and register into the registry at import time; `ai.ts` is a compat shim keeping historical import paths working, with file-beats-directory resolution documented in its header; the whole contract is documented in docs/ai-providers.md per the header.
- **Acceptance:**
  - [ ] Core imports no AI SDK.
  - [ ] Providers self-register.
- **Baseline:** [x] Implemented: `packages/core/src/ai/` shipped.
- **Dependencies:** `@learning-hub/ai-adapters` at runtime.
- **Notes:** The port behind every AI surface and DISC-1022's transport.

### PLAT-1607 Analogy engine contract

- **What it does:** `packages/core/src/analogy/` is the structure mapping and analogical transfer module.
- **Repo placement:** `packages/core/src/analogy/`.
- **Rules:**
  - The barrel re-exports the structure-mapping engine; the `analogy.ts` entry is a one-line shim.
- **Acceptance:**
  - [ ] The engine exports through the barrel.
- **Baseline:** [x] Implemented: `packages/core/src/analogy/` shipped.
- **Dependencies:** None.
- **Notes:** Structure mapping is the recorded framework.

### PLAT-1608 Anchored engine contract

- **What it does:** `packages/core/src/anchored/` is the anchored-engine domain, re-exported through the one-line `anchored.ts` shim.
- **Repo placement:** `packages/core/src/anchored/`.
- **Rules:**
  - The barrel re-exports `anchored-engine`; the handler surface is PLAT-1465's cohort.
- **Acceptance:**
  - [ ] The shim stays a re-export.
- **Baseline:** [x] Implemented: `packages/core/src/anchored/` shipped.
- **Dependencies:** None.
- **Notes:** Anchored learning engine.

### PLAT-1609 AnkiConnect integration contract

- **What it does:** `packages/core/src/anki-connect/` implements the AnkiConnect API v6 contract for live sync with a running Anki instance.
- **Repo placement:** `packages/core/src/anki-connect/`.
- **Rules:**
  - Direct HTTP loopback on http://127.0.0.1:8765; bidirectional note/card mapping between hub and Anki models; three recorded sync modes: live_loopback (full bidirectional push/pull), apkg_export (package-based offline exchange), mirror_readonly (passive import without mutating Anki).
- **Acceptance:**
  - [ ] mirror_readonly never writes to Anki.
  - [ ] Loopback only, no remote calls.
- **Baseline:** [x] Implemented: `packages/core/src/anki-connect/` shipped.
- **Dependencies:** zod.
- **Notes:** The connect route is PLAT-1465's cohort.

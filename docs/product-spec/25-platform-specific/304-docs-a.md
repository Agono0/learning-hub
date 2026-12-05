# Platform Spec Entries - Docs A

Platform-specific entries for the platform-specific lane. Batch 176, file 1 of 3: the docs/ vein opens - architecture ground truth, engine reference, limitations, test plan, and the docs index. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1876 Architecture notes doc contract

What it does: docs/ARCHITECTURE_NOTES.md - "mega-run ground truth" (449 lines). Written for the mega-run workers (delta OTA, Max Focus lock, SP core parity); every claim cites the file it was verified against. Its own rule, recorded descriptively: when this file and the code disagree, the code wins - then fix the file in the same change.

Repo placement: `docs/ARCHITECTURE_NOTES.md`.

Rules:

- Claims carry verification citations.
- Code wins over the doc; the doc gets fixed in the same change.

Acceptance:

- [x] Cited ground-truth notes with code-wins rule

Baseline: Implemented. Architecture notes doc shipped.

Dependencies: AGENTS.md and ARCHITECTURE.md (the docs it defers to).

Notes: The code-wins rule is the same stance this spec takes: descriptive, never normative over the repo.

### PLAT-1877 Engine reference doc contract

What it does: docs/ENGINE-REFERENCE.md - verified APIs and conventions (122 lines). All APIs verified empirically against the installed package versions on 2026-11-04; the header warns not to rely on memory of older APIs. Pins the installed versions: ts-fsrs 6.0.0, zod 4.6.7, drizzle-orm 0.45.4, better-sqlite3 13.0.3, next 16.4.5, react 19.3.1, ai 7.0.162, typescript 6.0.3 (via @typescript/typescript6), tailwindcss 4.3.4, and the rest.

Repo placement: `docs/ENGINE-REFERENCE.md`.

Rules:

- API claims are empirically verified against installed versions, dated.
- The installed-version list is part of the doc.

Acceptance:

- [x] Dated, version-pinned API reference

Baseline: Implemented. Engine reference doc shipped.

Dependencies: package.json (where the pinned versions live).

Notes: Verification-dating is what makes an API doc trustworthy past its writing week.

### PLAT-1878 Limitations doc contract

What it does: docs/LIMITATIONS.md - hard platform limits and what Learning HUB does about them (126 lines). Honest boundaries of the Max Focus device lock and the delta OTA system: OS-enforced limits, not bugs; each entry names what the app does, what it cannot do, and the task that owns the mitigation.

Repo placement: `docs/LIMITATIONS.md`.

Rules:

- Every entry names capability, incapability, and owning mitigation.
- Limits are recorded as OS-enforced, never as bugs.

Acceptance:

- [x] Honest-limits doc with mitigation owners

Baseline: Implemented. Limitations doc shipped.

Dependencies: docs/updates.md and docs/max-focus.md (the architecture it bounds).

Notes: A limitations doc keeps support answers honest: some "bugs" are platform laws.

### PLAT-1879 Max Focus testplan doc contract

What it does: docs/MAX_FOCUS_TESTPLAN.md - the Max Focus verification matrix (75 lines): every escape route a user (or a determination test) can attempt, mapped to the mechanism that answers it, the expected behavior per tier, and how to verify.

Repo placement: `docs/MAX_FOCUS_TESTPLAN.md`.

Rules:

- Escape routes mapped to answering mechanisms, per tier, with verification steps.

Acceptance:

- [x] Escape-route-by-tier verification matrix

Baseline: Implemented. Max Focus testplan doc shipped.

Dependencies: PLAT-1800 family (the tier mechanisms); DISC-1340 Max Focus tests.

Notes: Adversarial self-review as a document: the lock's own threat model, user-side.

### PLAT-1880 Docs index contract

What it does: docs/README.md - the docs index (70 lines): everything worth reading in one place, starting with AGENTS.md (the operating manual) and ARCHITECTURE.md, then a table of docs with what each is.

Repo placement: `docs/README.md`.

Rules:

- One index; every doc worth reading is listed with its purpose.

Acceptance:

- [x] Complete docs index

Baseline: Implemented. Docs index shipped.

Dependencies: the docs tree it indexes.

Notes: The entry point for every docs question; this spec's own folder sits under docs/product-spec.

---

_Batch 176, file 1 of 3. Entries PLAT-1876 through PLAT-1880. Sources: docs heads (ARCHITECTURE_NOTES.md, ENGINE-REFERENCE.md, LIMITATIONS.md, MAX_FOCUS_TESTPLAN.md, README.md), 2026-11-29._

# Platform: core modules M (HTML scan, ICS, ideas, identity crypto, implementation intentions)

**Status:** reachable - `packages/core/src/html-scan.ts` exists and the import graph reaches it; `packages/core/tests/html-scan.test.ts` imports it; not driven in a browser.

Grounded in `packages/core/src/{html-scan.ts,ics.ts,ideas.ts,identity-crypto.ts,implementation-intentions/index.ts}` (read this session).

### PLAT-1630 HTML scanner contract

- **What it does:** `packages/core/src/html-scan.ts` (335 lines) is a linear-time HTML element scanner used by the ingestion helpers.
- **Repo placement:** `packages/core/src/html-scan.ts`.
- **Rules:**
  - Replaces lazy regexes that are quadratic on inputs with many unclosed openings; a forward pass finds tags with cached searches (a run of openings shares one search, a failed close search is remembered per tag), so each character is examined a bounded number of times; semantics kept from the regexes it replaces, per the header.
- **Acceptance:**
  - [ ] Scanning is linear in input size.
  - [ ] Replacement semantics match the old regexes.
- **Baseline:** [x] Implemented: `packages/core/src/html-scan.ts` shipped.
- **Dependencies:** None.
- **Notes:** Serves PLAT-1636's ingestion.

### PLAT-1631 ICS module contract

- **What it does:** `packages/core/src/ics.ts` (385 lines) is the minimal iCalendar (RFC 5545) module: write all-day events from the study plan and parse iCal feeds plus CalDAV VTODOs.
- **Repo placement:** `packages/core/src/ics.ts`.
- **Rules:**
  - Pure module with no I/O: fetching happens in the calendar import handler (the header's numbered rule citation and S3-27 label are recorded descriptively); this file only understands RFC 5545 text.
- **Acceptance:**
  - [ ] No fetch in the module.
  - [ ] Written events import into Google Calendar, Outlook, and Apple Calendar.
- **Baseline:** [x] Implemented: `packages/core/src/ics.ts` shipped.
- **Dependencies:** zod.
- **Notes:** Parser behind DISC-1033.

### PLAT-1632 Ideas system contract

- **What it does:** `packages/core/src/ideas.ts` (257 lines) is the idea system: SCAMPER lenses, combinatorial idea evolution, brainwriting merge, incubator decay, project promotion.
- **Repo placement:** `packages/core/src/ideas.ts`.
- **Rules:**
  - Pure logic with no DB and no I/O: callers own persistence; the seven SCAMPER lenses validate as an enum (substitute, combine, adapt, modify, put-to-other-use, eliminate, reverse); incubator decay fades ideas unless resurfaced.
- **Acceptance:**
  - [ ] All seven lenses validate.
  - [ ] Decay applies to unresurfaced ideas.
- **Baseline:** [x] Implemented: `packages/core/src/ideas.ts` shipped.
- **Dependencies:** None.
- **Notes:** Engine behind DISC-1052 through DISC-1055.

### PLAT-1633 Identity crypto contract

- **What it does:** `packages/core/src/identity-crypto.ts` (155 lines) is device identity keys: real Web Crypto signatures for the online surfaces.
- **Repo placement:** `packages/core/src/identity-crypto.ts`.
- **Rules:**
  - Replaces Math.random hex "keys" with ECDSA P-256 (WebCrypto's most portable curve across browsers, Node 22+, and Cloudflare Workers); the private key stays in the local database and identity tables are stripped from every sync and backup; only the public key registers with a worker, which verifies a signed challenge so an alias matches a key with no shared secret.
- **Acceptance:**
  - [ ] Private keys never leave the device.
  - [ ] Identity tables never sync.
- **Baseline:** [x] Implemented: `packages/core/src/identity-crypto.ts` shipped.
- **Dependencies:** WebCrypto.
- **Cross-references:** DISC-657 pins the test file.
- **Notes:** Key layer under DISC-1071's signing.

### PLAT-1634 Implementation intentions domain contract

- **What it does:** `packages/core/src/implementation-intentions/` is the implementation intentions and habit formation studio domain.
- **Repo placement:** `packages/core/src/implementation-intentions/`.
- **Rules:**
  - The barrel exports the ii-engine plus AUTOMATICITY_CURVE_DEFAULTS, CANONICAL_PLAN_TEMPLATES, VALIDATED_PLAN_TEMPLATES, and template listing.
- **Acceptance:**
  - [ ] Templates and engine both export.
- **Baseline:** [x] Implemented: `packages/core/src/implementation-intentions/` shipped.
- **Dependencies:** None.
- **Notes:** Serves the studio in PLAT-1465's cohort.

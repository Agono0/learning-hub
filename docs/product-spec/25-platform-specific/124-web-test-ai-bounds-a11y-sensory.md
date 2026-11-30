# Web test-encoded contracts: AI input bounds, API helpers, a11y and calm sensory

Grounded in `apps/web/tests/{ai-prompt-input-bounds,api-helpers,a11y-contract,calm-sensory}.test.ts` (headers and bodies read this session).

### PLAT-1034 AI prompt input bounds

- **What it does:** tests/ai-prompt-input-bounds.test.ts pins that fields copied into a paid model prompt are bounded per field, not only by the overall body cap.
- **Repo placement:** `apps/web/tests/ai-prompt-input-bounds.test.ts`.
- **Rules:**
  - The covered surfaces: ideas/brainwrite, curriculum generate, and tutor/voice-session; each bounds every field that lands in a prompt.
  - Oversize cases must fail validation with a 400 "Invalid request body" naming the field; a generic body-too-large is not sufficient, because the cap exists per field.
  - In-bound cases must pass validation (they may still fail later because no AI provider is configured in the test environment; that is a different, acceptable failure).
  - The rationale is cost and abuse: an unbounded field is an unbounded paid prompt.
  - New prompt-bound fields must join this suite when added.
- **Acceptance:**
  - [ ] An oversize title on any covered surface is a 400 naming the field.
  - [ ] An in-bound request passes validation on every covered surface.
  - [ ] No prompt field relies on the body cap alone.
- **Baseline:** [x] Implemented: `apps/web/tests/ai-prompt-input-bounds.test.ts` shipped.
- **Dependencies:** PLAT-983, PLAT-978.
- **Notes:** Per-field bounds are the budget control: the body cap stops floods, the field caps stop expensive singles.

### PLAT-1035 API helpers test contract

- **What it does:** tests/api-helpers.test.ts (133 lines) pins the shared server API helpers: the readJson zod boundary, timezone offset threading, and AI error sanitization.
- **Repo placement:** `apps/web/tests/api-helpers.test.ts` over `src/lib/api.ts`.
- **Rules:**
  - `readJson` enforces its zod schema at the boundary; invalid bodies produce the envelope 400 (PLAT-984), never a handler crash.
  - `tzOffsetFromQuery` and `tzOffsetSchema` thread the offset exactly per the getTimezoneOffset semantics (PLAT-984), with 0 as default.
  - `aiErrorResponse` sanitizes AI failures: provider internals (keys, endpoints, raw provider messages) never reach the client envelope.
  - `ApiError` and `jsonError` produce the shared envelope shape for every error class.
  - The suite runs from apps/web with plain vitest; no server needed.
- **Acceptance:**
  - [ ] A body failing the schema returns the envelope 400.
  - [ ] An AI provider error containing a key string sanitizes before reaching the client.
  - [ ] A missing offset behaves as UTC.
- **Baseline:** [x] Implemented: `apps/web/tests/api-helpers.test.ts` shipped.
- **Dependencies:** PLAT-984, PLAT-983.
- **Notes:** Sanitization is pinned at the helper so new routes inherit it instead of reinventing it.

### PLAT-1036 Accessibility wiring contract

- **What it does:** tests/a11y-contract.test.ts (146 lines) pins the accessibility wiring contract (docs/accessibility.md) at the module level: the components exist, export correctly, and wire their accessibility surfaces.
- **Repo placement:** `apps/web/tests/a11y-contract.test.ts`.
- **Rules:**
  - The suite is node-level with no DOM rendering: components are imported to pin that the modules exist and export their component; a broken export or typo'd name fails immediately.
  - Pinned components include `IconButton`, the `ui` barrel, `NotificationBell`, and `PermissionNudge`.
  - The contract follows docs/accessibility.md; the test is the executable half of that document.
  - Wiring means the accessibility affordances (labels, roles) are part of the pinned surface, not visual details.
  - A11y regressions fail fast: a renamed export breaks the contract before any visual regression would be noticed.
- **Acceptance:**
  - [ ] Every pinned component imports and resolves.
  - [ ] The ui barrel exposes the pinned members.
  - [ ] A broken component export fails this suite.
- **Baseline:** [x] Implemented: `apps/web/tests/a11y-contract.test.ts` shipped.
- **Dependencies:** PLAT-987 (motion accessibility), PLAT-965.
- **Notes:** Module-level pinning catches the most common a11y regression (a refactor silently dropping the affordance) at zero rendering cost.

### PLAT-1037 Calm sensory contract

- **What it does:** tests/calm-sensory.test.ts (148 lines) pins the calm-sensory surfaces: theme preference handling and the haptic vocabulary.
- **Repo placement:** `apps/web/tests/calm-sensory.test.ts`.
- **Rules:**
  - Theme preferences flow through `normalizeThemePreference`, `applyThemePreference`, and `resolveIsDark` under one storage key (`THEME_STORAGE_KEY`); normalization makes any stored junk safe.
  - `resolveIsDark` resolves the effective dark state from preference plus system, deterministically.
  - The haptic vocabulary is a closed named set: `hapticBreathe`, `hapticHeavy`, `hapticHypercorrection`, `hapticLight`, `hapticMedium`, `hapticWarning`; call sites use the named intents, never raw vibration patterns.
  - Haptics degrade silently where unsupported; a device without vibration never errors.
  - Theme writes and haptic fires are effect-side; SSR renders neither (PLAT-987 discipline).
- **Acceptance:**
  - [ ] A corrupted stored preference normalizes to a valid one.
  - [ ] Dark resolution is deterministic for the same inputs.
  - [ ] Calling a haptic on an unsupported device is a no-op.
- **Baseline:** [x] Implemented: `apps/web/tests/calm-sensory.test.ts` shipped.
- **Dependencies:** PLAT-987; DISC-392 family (haptics setting, migration 027).
- **Notes:** Named haptic intents keep the app's tactile voice consistent; raw patterns would sprawl into noise.

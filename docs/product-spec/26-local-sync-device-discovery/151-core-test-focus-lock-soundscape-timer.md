# Core test contracts: focus lock battery, PIN, resume, session machine, tiers, soundscape, timer

Grounded in `packages/core/tests/{focus-lock-battery,focus-lock-pin,focus-lock-resume,focus-lock-session,focus-lock-tiers,focus-soundscape,focus-timer}.test.ts` (read this session).

### DISC-635 Focus lock battery contract

- **What it does:** tests/focus-lock-battery.test.ts (62 lines) pins battery-triggered auto-unlock (M2-19): the default threshold, plugged-in behavior, and session integration.
- **Repo placement:** `packages/core/tests/focus-lock-battery.test.ts` over `src/focus-lock/battery.js` and `src/focus-lock/session.js`.
- **Rules:**
  - On battery power, the lock auto-unlocks at or below the threshold (15, 5, and 0 percent fixtures all unlock).
  - Plugged in, it never unlocks early, even at 0 percent.
  - Above the threshold on battery it stays locked (16 and 100 percent fixtures).
  - DEFAULT_BATTERY_UNLOCK_THRESHOLD is the pinned default; `startMaxFocusSession` and `forceUnlockSession` wire the rule into sessions.
- **Acceptance:**
  - [ ] The threshold boundary is inclusive on battery and inert while charging.
- **Baseline:** [x] Implemented: `packages/core/tests/focus-lock-battery.test.ts` shipped.
- **Dependencies:** DISC-634, DISC-640.
- **Notes:** A dead device is worse than a broken lock; the threshold trades focus enforcement for reachability.

### DISC-636 Focus lock PIN vault contract

- **What it does:** tests/focus-lock-pin.test.ts (153 lines) pins the PIN vault: schema policy, PBKDF2 parameters, constant-time comparison, PIN verification, and security-answer verification.
- **Repo placement:** `packages/core/tests/focus-lock-pin.test.ts` over `src/focus-lock/pin.js` (`pinSchema`, `pinVaultSchema`, `createPinVault`, `verifyPin`, `verifySecurityAnswer`, `constantTimeEqual`, `PIN_PBKDF2_ITERATIONS`).
- **Rules:**
  - pinSchema accepts 4 to 12 digit PINs and rejects everything else: 3 digits, 13 digits, letters, spaces, and empty strings.
  - The production PBKDF2 iteration count is 600k (PIN_PBKDF2_ITERATIONS); tests run a reduced 1000-iteration count for speed and the override is explicit in the fixture.
  - `constantTimeEqual` compares without early exit.
  - `createPinVault` and `verifyPin` round-trip; `verifySecurityAnswer` pins its own fixture; vaults validate against pinVaultSchema.
- **Acceptance:**
  - [ ] The schema boundary accepts 4 and 12, rejects 3 and 13.
  - [ ] Verification succeeds only for the exact PIN.
- **Baseline:** [x] Implemented: `packages/core/tests/focus-lock-pin.test.ts` shipped.
- **Dependencies:** DISC-634.
- **Notes:** The reduced iteration count in tests is a speed concession with the production constant pinned right next to it.

### DISC-637 Focus lock resume contract

- **What it does:** tests/focus-lock-resume.test.ts (93 lines) pins session resume after reboot (M2-24): fresh monotonic anchors, remaining-window math, and the persisted session schema.
- **Repo placement:** `packages/core/tests/focus-lock-resume.test.ts` over `src/focus-lock/resume.js` and `src/focus-lock/session.js`.
- **Rules:**
  - After a device reboot (wall clock advanced, monotonic clock restarted), `resumeMaxFocusSession` resumes the remaining window with a fresh monotonic anchor, keeping the session id.
  - The persisted shape (sessionId, startedAtMs, plannedEndMs, hardCapAtMs, allowedApps, savedAtMs, resumeExpected) validates against persistedMaxFocusSessionSchema.
  - Resume past the hard cap or outside the window returns null rather than reviving a dead session.
  - `advanceSession` and `startMaxFocusSession` supply the live machine resume plugs into.
- **Acceptance:**
  - [ ] A reboot fixture resumes with a fresh anchor and identical session id.
  - [ ] Expired sessions resume to null.
- **Baseline:** [x] Implemented: `packages/core/tests/focus-lock-resume.test.ts` shipped.
- **Dependencies:** DISC-635, DISC-460.
- **Notes:** Monotonic clocks do not survive reboot; the wall/monotonic pair is re-anchored so elapsed enforcement cannot be reset by restarting.

### DISC-638 Focus lock session machine contract

- **What it does:** tests/focus-lock-session.test.ts (501 lines) pins the Max Focus session state machine (M2-01): the full transition matrix driven by synthetic paired clocks, tamper tolerance, cooldown, extension, exit gating, and permission checks.
- **Repo placement:** `packages/core/tests/focus-lock-session.test.ts` over `src/focus-lock` (`advanceSession`, `startMaxFocusSession`, `extendMaxSession`, `requestSessionExit`, `confirmSessionExit`, `forceUnlockSession`, `updateApplyGate`, `tamperFrictionReason`, `missingRequiredPermissions`, schemas).
- **Rules:**
  - Every test is pure: the machine is driven with synthetic paired clocks (wallMs, monoMs), never real system time.
  - Constants pin: CLOCK_TAMPER_TOLERANCE_MS, COOLDOWN_SECONDS, MAX_FOCUS_HARD_CAP_MINUTES, DEFAULT_BATTERY_UNLOCK_THRESHOLD.
  - start, advance, extend, request-exit, confirm-exit, and force-unlock each pin their transitions; the exit path has friction (request then confirm).
  - `tamperFrictionReason` maps clock tampering beyond tolerance to its friction reason; `missingRequiredPermissions` reports gaps before a session starts.
  - maxFocusSessionSchema and maxSessionStartSchema validate the persisted and start shapes.
- **Acceptance:**
  - [ ] The transition matrix holds under synthetic clocks.
  - [ ] Exit always passes through the request-plus-confirm friction path.
- **Baseline:** [x] Implemented: `packages/core/tests/focus-lock-session.test.ts` shipped.
- **Dependencies:** DISC-637, DISC-635.
- **Notes:** The suite header records that the deeper tamper/clock/battery matrix lands with M2-26; that is a repo plan note, kept here as context.

### DISC-639 Focus lock tiers contract

- **What it does:** tests/focus-lock-tiers.test.ts (75 lines) pins per-tier permission checklists (M2-32): granted-versus-needed rows per tier, case-insensitive matching, and the best-available-tier projection.
- **Repo placement:** `packages/core/tests/focus-lock-tiers.test.ts` over `src/focus-lock/tiers` (`TIER_REQUIREMENTS`, `tierChecklist`, `bestAvailableTier`).
- **Rules:**
  - A fully provisioned Device Owner device (device_owner, lock_task, device_admin granted) satisfies the owner tier with 3 granted rows and none missing.
  - Permission matching is case-insensitive and whitespace-trimmed: the accessibility tier accepts shouting-case and padded reports from the platform side.
  - `bestAvailableTier` projects the strongest tier the granted set satisfies.
  - TIER_REQUIREMENTS defines each tier's required permission set.
- **Acceptance:**
  - [ ] Normalization parity with the tamper check holds on the padded fixtures.
- **Baseline:** [x] Implemented: `packages/core/tests/focus-lock-tiers.test.ts` shipped.
- **Dependencies:** DISC-638.
- **Notes:** Case-insensitive matching exists because the native side reports permissions in its own casing; the suite pins that normalization twice (here and in the tamper path).

### DISC-640 Focus soundscape contract

- **What it does:** tests/focus-soundscape.test.ts (127 lines) pins the soundscape generators: white, pink, and brownian noise buffers, droplet impulses, thunder bursts, and the preset catalog schema.
- **Repo placement:** `packages/core/tests/focus-soundscape.test.ts` over `src/focus-soundscape` (generators, `SOUNDSCAPE_CATALOG`, `soundscapePresetSchema`).
- **Rules:**
  - `generateWhiteNoiseSamples` returns exactly the requested sample count with every value within [-1, 1].
  - Pink and brownian generators pin their spectral-shaping fixtures over the same bounds.
  - `generateDropletImpulses` and `generateThunderBurstSamples` pin their impulse fixtures.
  - SOUNDSCAPE_CATALOG presets validate against soundscapePresetSchema.
- **Acceptance:**
  - [ ] Every generator honors its length and amplitude bounds.
- **Baseline:** [x] Implemented: `packages/core/tests/focus-soundscape.test.ts` shipped.
- **Dependencies:** DISC-632.
- **Cross-references:** Test-side pair of DISC-1116 (canonical implementation entry).
- **Notes:** Generators are deterministic-shaped but noise-filled; the suite pins invariants (length, bounds) instead of sample values.

### DISC-641 Focus timer engine contract

- **What it does:** tests/focus-timer.test.ts (256 lines) pins the global focus timer: wall-clock derivation, pause and resume, cycle advancement, missed completions, and persistence hardening.
- **Repo placement:** `packages/core/tests/focus-timer.test.ts` over `src/focus-timer` (`startFocus`, `startBreak`, `pauseTimer`, `resumeTimer`, `advance`, `cancelTimer`, `remainingSeconds`, `progress01`, `serializeTimerState`, `deserializeTimerState`, `channelForEvent`, `describePhase`, `formatClock`, `timerStartConfigSchema`).
- **Rules:**
  - Remaining time derives from wall clock, not tick counting, so backgrounding never loses time.
  - Pause and resume preserve the remaining window; cycle advancement moves focus to break and back.
  - Missed completions (the device was off through a boundary) resolve on the next read.
  - `serializeTimerState` and `deserializeTimerState` round-trip with hardening against malformed persisted state; `idleTimerState`, `isFocusing`, `plannedSeconds`, `progress01`, `channelForEvent`, `describePhase`, and `formatClock` pin their fixtures.
- **Acceptance:**
  - [ ] Wall-clock derivation matches pinned elapsed fixtures across pause and resume.
  - [ ] Malformed persisted state deserializes to a safe idle, not a crash.
- **Baseline:** [x] Implemented: `packages/core/tests/focus-timer.test.ts` shipped.
- **Dependencies:** DISC-632, DISC-461.
- **Cross-references:** Test-side pair of DISC-1117 (canonical implementation entry).
- **Notes:** Same clock doctrine as the session machine (DISC-638): derive from wall time, treat persisted state as untrusted.

# Platform UI: web components Q (exercise practice, pwa register, permission center, max focus disclosures, max focus report card)

Grounded in `apps/web/src/{ui/exercises/ExercisePractice,components/PwaRegister,components/PermissionCenter,components/MaxFocusDisclosures,components/MaxFocusReportCard}.tsx` (read this session).

### PLAT-1431 Exercise practice contract

- **What it does:** ExercisePractice.tsx (233 lines) runs one exercise in practice mode: prompt, optional hint, answer, confidence, server-graded check, then feedback with explanation.
- **Repo placement:** `apps/web/src/ui/exercises/ExercisePractice.tsx`.
- **Rules:**
  - The hint is opt-in, so the learner attempts retrieval first.
  - A How sure are you confidence step feeds hypercorrection and calibration stats.
  - After answering, a why prompt invites elaborative interrogation before moving on.
  - The header cites Butterfield and Metcalfe 2001 (confident errors correct best) and Pressley et al. 1987 (elaborative interrogation) as the repo's framework notes, recorded descriptively.
  - Grading posts through the apiSend transport seam (PLAT-1375); types come from `@learning-hub/core/practice`, and inputs flow through `ExerciseInput` with `defaultAnswer` and `isAnswerReady`.
- **Acceptance:**
  - [ ] Check is disabled until `isAnswerReady` passes.
  - [ ] Confidence is captured before grading returns.
- **Baseline:** [x] Implemented: `apps/web/src/ui/exercises/ExercisePractice.tsx` shipped.
- **Dependencies:** `@learning-hub/core/practice`; exercise input family; transport seam (PLAT-1375).
- **Notes:** Server grading keeps answer keys off the client.

### PLAT-1432 PWA register contract

- **What it does:** PwaRegister.tsx (12 lines) mounts once and registers the offline service worker in production builds.
- **Repo placement:** `apps/web/src/components/PwaRegister.tsx`.
- **Rules:**
  - A single `useEffect` calls `registerServiceWorker` from `@/platform/pwa`; the component renders null.
  - Registration is production-only, per the header note.
- **Acceptance:**
  - [ ] Mounting triggers exactly one registration call.
  - [ ] Nothing renders to the DOM.
- **Baseline:** [x] Implemented: `apps/web/src/components/PwaRegister.tsx` shipped.
- **Dependencies:** `@/platform/pwa`.
- **Notes:** Pairs with the push settings panel (PLAT-1402) over the same platform module.

### PLAT-1433 Permission center contract

- **What it does:** PermissionCenter.tsx (314 lines) is the one calm screen answering which capabilities the app has, what breaks without each, and how to grant one.
- **Repo placement:** `apps/web/src/components/PermissionCenter.tsx`.
- **Rules:**
  - Every card derives its copy from `PERMISSION_CATALOG` (single source of truth), its live status from `usePermissionSnapshot`, and its actions from the user's device-local decision record.
  - Denied is a supported state, never an error: manual capabilities get numbered OS-settings steps in a Sheet.
  - Accessibility: status changes announce through an aria-live region, every control is at least 44px on coarse pointers, and status is never conveyed by color alone (icon plus text on every badge).
- **Acceptance:**
  - [ ] Each catalog entry renders a card with live status.
  - [ ] A denied manual capability shows numbered OS-settings steps.
- **Baseline:** [x] Implemented: `apps/web/src/components/PermissionCenter.tsx` shipped.
- **Dependencies:** `PERMISSION_CATALOG`; `usePermissionSnapshot`; Sheet from the ui kit.
- **Notes:** The catalog owns the copy; the component owns no permission strings.

### PLAT-1434 Max focus disclosures contract

- **What it does:** MaxFocusDisclosures.tsx (136 lines) is the store-policy-compliant disclosure screens for the Max Focus device-lock permissions.
- **Repo placement:** `apps/web/src/components/MaxFocusDisclosures.tsx`.
- **Rules:**
  - Shown before any permission jump; each disclosure states in plain language what is granted, exactly what is observed, what is never read or done, and how to revoke.
  - The accessibility watcher reads window transitions only, and the config makes content access structurally impossible (`canRetrieveWindowContent=false` in `max_focus_accessibility.xml`), per the header, recorded descriptively.
  - The two screens compose into the pre-session checklist; the native settings jumps (`openAccessibilitySettings` and the system device-admin list) are the only actions, and the app never grants anything itself.
  - The header references the repo's M2-12, M2-16, and M2-17 milestone labels, recorded descriptively.
- **Acceptance:**
  - [ ] No permission jump can happen before its disclosure screen.
  - [ ] The only actions are the native settings jumps.
- **Baseline:** [x] Implemented: `apps/web/src/components/MaxFocusDisclosures.tsx` shipped.
- **Dependencies:** `@/platform` watcher support checks; Button and Callout from the ui kit.
- **Notes:** Pairs with the Max Focus precheck (PLAT-1411).

### PLAT-1435 Max focus report card contract

- **What it does:** MaxFocusReportCard.tsx (141 lines) is the post-session report for Max Focus sessions that ended by timer cap or battery, the endings the user did not choose.
- **Repo placement:** `apps/web/src/components/MaxFocusReportCard.tsx`.
- **Rules:**
  - Data sources, first-wins until dismissal: the native bridge event `max-focus://released` (Tauri shells) and a window CustomEvent `lh:max-focus-report` carrying the report data, so the component stays the single presentation point.
  - Calm by the repo's design note, recorded descriptively: a quiet card, no confetti, honest reason copy, one dismiss action.
  - User exits (reason pin) never show a report card; the exit flow is already the closure.
  - The header references the repo's M2-04, M2-23, and M2-34 milestone labels, recorded descriptively.
- **Acceptance:**
  - [ ] A cap or battery ending shows the card once, from either data source.
  - [ ] A pin exit shows no card.
- **Baseline:** [x] Implemented: `apps/web/src/components/MaxFocusReportCard.tsx` shipped.
- **Dependencies:** native bridge and window event sources; Button from the ui kit.
- **Notes:** Pairs with the session history (PLAT-1410).

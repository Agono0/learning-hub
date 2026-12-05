# Device sync: web UI chrome A (offline banner, error boundary, leitner box, slider, world modal)

Grounded in `apps/web/src/ui/{OfflineBanner,ErrorBoundary,LeitnerBox,Slider,WorldModal}.tsx` (read this session).

### DISC-886 Offline banner contract

- **What it does:** OfflineBanner.tsx (59 lines) renders honest connection state in the chrome.
- **Repo placement:** `apps/web/src/ui/OfflineBanner.tsx`.
- **Rules:**
  - Renders nothing while online; when the browser reports offline, a calm sticky banner states exactly what that means for this app: saved data stays viewable, writes will fail and toast on attempt.
  - No panic copy and no fake reconnecting spinners.
  - State comes from `navigator.onLine` plus the `online` and `offline` window events, and the banner reappears on repeated drops.
  - Dismissal is for the current session only; it is information, not a notification.
- **Acceptance:**
  - [ ] Going offline shows the banner; going back online hides it.
  - [ ] Dismissing the banner hides it until the next drop or session.
- **Baseline:** [x] Implemented: `apps/web/src/ui/OfflineBanner.tsx` shipped.
- **Dependencies:** none beyond the browser online events.
- **Notes:** A mounted flag keeps SSR output stable before hydration.

### DISC-887 Error boundary contract

- **What it does:** ErrorBoundary.tsx (98 lines) is crash containment for widget-sized subtrees.
- **Repo placement:** `apps/web/src/ui/ErrorBoundary.tsx`.
- **Rules:**
  - A rendering crash in one card (bad plugin data, a HUD edge case) must not blank the whole page.
  - The fallback renders the kit's Callout with classified copy from `classifyError` in `@learning-hub/core/errors`, plus a Try-again button that resets the boundary so the subtree remounts cleanly.
  - Props carry a `label` naming which part failed and an optional `onError` telemetry seam that never throws.
  - An `attempts` counter detects repeated crashes to avoid a reset loop.
  - The dashboard renderer wraps every widget in this boundary.
- **Acceptance:**
  - [ ] A crashing widget shows the Callout fallback while the rest of the page keeps working.
  - [ ] Try-again remounts the subtree.
- **Baseline:** [x] Implemented: `apps/web/src/ui/ErrorBoundary.tsx` shipped.
- **Dependencies:** `@learning-hub/core/errors`; Callout and Button from the ui kit.
- **Notes:** Available anywhere a third-party surface renders, not only the dashboard.

### DISC-888 Leitner box progression contract

- **What it does:** LeitnerBox.tsx (218 lines) renders the 5-tier Leitner progression display.
- **Repo placement:** `apps/web/src/ui/LeitnerBox.tsx`.
- **Rules:**
  - Each box carries a level (typically 1 to 5), a title, a total item count, an optional due-today count, a spaced interval label (for example 1, 3, 7, 14, or 30 days), and an optional estimated retention probability from 0 to 1.
  - The progression takes the list of 5 tier boxes, an optional selected level, and an `onSelectBox` callback fired when a box is clicked.
- **Acceptance:**
  - [ ] All 5 boxes render with counts and interval labels.
  - [ ] Clicking a box selects its level through the callback.
- **Baseline:** [x] Implemented: `apps/web/src/ui/LeitnerBox.tsx` shipped.
- **Dependencies:** Badge and cx from the ui kit.
- **Notes:** Purely presentational; scheduling math lives elsewhere.

### DISC-889 Slider contract

- **What it does:** Slider.tsx (71 lines) is the labelled range input for numeric settings.
- **Repo placement:** `apps/web/src/ui/Slider.tsx`.
- **Rules:**
  - Replaces the 29 raw `type="range"` inputs recorded in the header note.
  - The current value plus unit render in the label row via a `format` callback, so the setting stays readable while dragging.
  - `onChange` is called with the next numeric value; `step` defaults to 1.
- **Acceptance:**
  - [ ] The label row shows the formatted current value.
  - [ ] Dragging emits numeric values through `onChange`.
- **Baseline:** [x] Implemented: `apps/web/src/ui/Slider.tsx` shipped.
- **Dependencies:** cx from the ui kit.
- **Notes:** Uses `useId` for label association.

### DISC-890 World modal contract

- **What it does:** WorldModal.tsx (76 lines) opens the three.js world view in a modal.
- **Repo placement:** `apps/web/src/ui/WorldModal.tsx`.
- **Rules:**
  - WorldCanvas loads through `next/dynamic` with `ssr: false` so three.js stays out of the modal's critical path and loads after first paint, with a Loading world placeholder.
  - Props carry `isOpen`, `onClose`, a `timerTheme` of tree, hourglass, campfire, clockwork, or crystal (default tree), `progress`, and `balance` (default 0 each).
- **Acceptance:**
  - [ ] Opening the modal mounts the canvas only client-side.
  - [ ] Closing the modal unmounts it cleanly.
- **Baseline:** [x] Implemented: `apps/web/src/ui/WorldModal.tsx` shipped.
- **Dependencies:** WorldCanvas (DISC-891); IconButton from the ui kit.
- **Notes:** The dynamic-import pattern matches the arena canvas loader.

# Platform Spec Entries - Components C and Hub A

Platform-specific entries for the platform-specific lane. Batch 162, file 1 of 3: last unspecced components, then the hub vein opens. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1780 Providers contract

What it does: The app provider composition: QueryClientProvider (TanStack Query, client created in state), ToastProvider from the kit, GlobalTimerProvider, MaxFocusNotifier and ThemeSync, mounted in one client component.

Repo placement: `apps/web/src/components/Providers.tsx` (29 lines, 'use client').

Rules:

- QueryClient created per-mount in state (no module-level client).
- Provider order: query, toast, global timer, max-focus notifier, theme sync.

Acceptance:

- [x] Provider composition with state-scoped QueryClient
- [x] Recorded provider stack

Baseline: Implemented. Providers shipped.

Dependencies: ThemeSync PLAT-1782; toast kit; transport seam DISC-1194.

Notes: State-scoped QueryClient avoids cross-request leakage in SSR.

### PLAT-1781 QuickReviewWidget contract

What it does: 60-second micro-review widget for the dashboard - wires the previously-orphaned `/api/hud/quick-review` endpoint (top due cards for desktop HUD micro-review) into a zero-navigation grading loop: see 3 cards, grade, done. Full sessions stay on /review; this is the "one spare minute" path.

Repo placement: `apps/web/src/components/QuickReviewWidget.tsx` (162 lines, 'use client').

Rules:

- Zero-navigation loop: 3 cards, grade, done.
- Full sessions stay on /review; the widget never replaces them.

Acceptance:

- [x] Three-card micro-review loop over the HUD endpoint
- [x] /review remains the full-session path

Baseline: Implemented. QuickReviewWidget shipped.

Dependencies: quick-review HUD route DISC-930; review-service PLAT-1496 (grading).

Notes: Scope discipline is the rule: the widget is explicitly not a review-session replacement.

### PLAT-1782 ThemeSync contract

What it does: Theme synchronization component - reads settings via TanStack Query through the transport seam and applies them app-wide, including toggling haptics via `setHapticsEnabled` from the platform haptics adapter. Uses useSyncExternalStore for external state subscription.

Repo placement: `apps/web/src/components/ThemeSync.tsx` (141 lines, 'use client').

Rules:

- Settings fetched via apiGet through the transport seam with typed query keys.
- Haptics toggling goes through the platform adapter.

Acceptance:

- [x] Settings-driven theme application
- [x] Haptics wired through the platform adapter

Baseline: Implemented. ThemeSync shipped.

Dependencies: transport seam DISC-1194; haptics PLAT-1787; query keys DISC-1203.

Notes: Theme follows settings, not local state: one settings read drives every surface.

### PLAT-1783 UpdatesSettingsSection contract

What it does: Settings > Updates section (the file cites O1-14, recorded descriptively): release-channel picker, check cadence, Wi-Fi-only download gate (Android), and the current build identity. Save model: device-local (audit L7a family, like Quick-HUD style) - the update policy controls THIS device's updater, so it lives device-locally.

Repo placement: `apps/web/src/components/UpdatesSettingsSection.tsx` (221 lines, 'use client').

Rules:

- Four settings: channel, cadence, Wi-Fi-only gate, build identity display.
- Device-local persistence (update policy is per-device).

Acceptance:

- [x] Recorded update settings surface
- [x] Device-local save model

Baseline: Implemented. Updates settings section shipped.

Dependencies: updates service DISC-1200; core update contract PLAT-1662.

Notes: Per-device update policy is the same L7a family stance as calendar feeds and board views.

### PLAT-1784 WorkedExampleStudio contract

What it does: Worked-Example Fading and Cognitive Load Scaffolding Studio. API-backed: the stateful engine (`WorkedExampleSession`) executes SERVER-side through the runtime-neutral handler's stateless snapshot protocol (/api/scaffolding) - every transition carries the session snapshot and returns the engine's evaluation result plus the next snapshot. The in-browser engine mirror executes identical transitions only when the server is unreachable. The largest component at 1,454 lines.

Repo placement: `apps/web/src/components/WorkedExampleStudio.tsx` (1,454 lines).

Rules:

- Server-side engine execution via the stateless snapshot protocol.
- Every transition carries the snapshot and returns evaluation plus next snapshot.
- In-browser mirror runs identical transitions only as the offline fallback.

Acceptance:

- [x] Snapshot-protocol studio over /api/scaffolding
- [x] Offline mirror with identical transitions

Baseline: Implemented. WorkedExampleStudio shipped.

Dependencies: scaffolding core DISC-1141; scaffolding route PLAT-1262.

Notes: The snapshot protocol is what makes a stateful engine runnable behind a stateless HTTP handler.

---

_Batch 162, file 1 of 3. Entries PLAT-1780 through PLAT-1784. Sources: apps/web/src/components heads (Providers.tsx, QuickReviewWidget.tsx, ThemeSync.tsx, UpdatesSettingsSection.tsx, WorkedExampleStudio.tsx), 2026-11-29._

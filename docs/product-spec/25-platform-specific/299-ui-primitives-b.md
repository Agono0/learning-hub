# Platform Spec Entries - UI Primitives B

Platform-specific entries for the platform-specific lane. Batch 172, file 2 of 3: keyboard navigation, announcements, permission gating, skip link and tabs. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1851 KeyboardNavGroup contract

What it does: Roving-tabindex navigation group for composite widgets, wired to the core a11y engine: createRovingTabindexState, handleRovingKey, NavigationOrientation and RovingTabindexItem from @learning-hub/core/a11y.

Repo placement: `apps/web/src/ui/KeyboardNavGroup.tsx` (109 lines, 'use client').

Rules:

- Roving tabindex state machine lives in core; the component binds keys to it.
- Orientation is a typed parameter.

Acceptance:

- [x] Core-driven roving tabindex group

Baseline: Implemented. KeyboardNavGroup shipped.

Dependencies: PLAT-1822 WCAG engine contract (the state machine source); Tabs PLAT-1855 (a consumer family).

Notes: SC 2.1.1 keyboard compliance for composite widgets funnels through this one component.

### PLAT-1852 LiveAnnouncer contract

What it does: The ARIA live-region announcement provider: a React context exposing useAnnounce, queuing and deduplicating status messages for screen readers (the core engine's SC 4.1.3 concern, rendered here).

Repo placement: `apps/web/src/ui/LiveAnnouncer.tsx` (136 lines, 'use client').

Rules:

- One app-level announcer context; components call useAnnounce.
- Queuing and deduplication follow the core a11y engine's rules.

Acceptance:

- [x] Context-based announcement queue

Baseline: Implemented. LiveAnnouncer shipped.

Dependencies: PLAT-1822 WCAG engine contract; PLAT-1846 AccessibleFlashcard (a consumer).

Notes: Deduplication matters: a streak of rapid grades must not become a speech traffic jam.

### PLAT-1853 PermissionGate contract

What it does: The reusable "this needs a capability" affordance. Wraps a feature that only works with an OS/browser permission. Renders nothing when granted; otherwise shows one calm, honest line: a Grant button while the OS can still prompt, or step-by-step guidance linked to the Permission Center once denied. The header records the bug it kills: the classic silent failure where a toggle flips but nothing ever delivers.

Repo placement: `apps/web/src/ui/PermissionGate.tsx` (88 lines, 'use client').

Rules:

- Granted means render nothing.
- Promptable means Grant button; denied means Permission Center guidance.
- One calm line, never a wall.

Acceptance:

- [x] Three-state permission affordance (granted, promptable, denied)

Baseline: Implemented. PermissionGate shipped.

Dependencies: PLAT-1792 Platform permissions adapter contract; DISC-1289 usePermissions.

Notes: The anti-silent-failure rule: every permission-dependent feature wraps, or explains why not.

### PLAT-1854 SkipLink contract

What it does: Skip-navigation link. Props: targetId (anchor id without #, default 'main-content') and label (default 'Skip to main content'), shown on focus.

Repo placement: `apps/web/src/ui/SkipLink.tsx` (41 lines, 'use client').

Rules:

- Defaults: target main-content, label "Skip to main content".
- Visible on focus only.

Acceptance:

- [x] Focus-visible skip link with recorded defaults

Baseline: Implemented. SkipLink shipped.

Dependencies: the app shell PLAT-1857 (where main-content lives).

Notes: Keyboard users' first Tab stop; the defaults are the contract every shell layout must satisfy.

### PLAT-1855 Tabs contract

What it does: Typed tab bar: TabItem<K extends string> with key, label and optional icon, keyboard navigable and cx-composed.

Repo placement: `apps/web/src/ui/Tabs.tsx` (123 lines, 'use client').

Rules:

- Generic key type keeps tab state type-safe.
- Icons optional; labels required.

Acceptance:

- [x] Typed keyboard-navigable tabs

Baseline: Implemented. Tabs shipped.

Dependencies: PLAT-1851 KeyboardNavGroup (the keyboard model family).

Notes: Generic-over-string keys means tab switches are compile-time checked, not stringly typed.

---

_Batch 172, file 2 of 3. Entries PLAT-1851 through PLAT-1855. Sources: apps/web/src/ui heads (KeyboardNavGroup.tsx, LiveAnnouncer.tsx, PermissionGate.tsx, SkipLink.tsx, Tabs.tsx), 2026-11-29._

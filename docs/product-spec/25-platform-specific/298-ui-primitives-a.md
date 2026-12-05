# Platform Spec Entries - UI Primitives A

Platform-specific entries for the platform-specific lane. Batch 172, file 1 of 3: the ui kit second pass - accessibility primitives first. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1846 AccessibleFlashcard contract

What it does: The screen-reader friendly flashcard, wired to the core a11y engine: createFlashcardA11yState, flipCardA11y and getFlashcardA11yAttributes from @learning-hub/core/a11y, plus useReducedMotion and useAnnounce from LiveAnnouncer. Core computes the state machine; the component renders and announces it.

Repo placement: `apps/web/src/ui/AccessibleFlashcard.tsx` (180 lines, 'use client').

Rules:

- State machine lives in core; the component only renders and announces.
- Flips announce through the LiveAnnouncer.
- Reduced motion honored via the hook.

Acceptance:

- [x] Core-driven flashcard a11y state with announcements

Baseline: Implemented. AccessibleFlashcard shipped.

Dependencies: PLAT-1822 WCAG engine contract; PLAT-1798 useReducedMotion; PLAT-1852 LiveAnnouncer.

Notes: The core-computes/UI-displays split applied to accessibility itself.

### PLAT-1847 FocusTrap contract

What it does: Focus containment for modal surfaces. Props: children, active (default true), and an onEscape callback fired when the user hits Escape inside the trap.

Repo placement: `apps/web/src/ui/FocusTrap.tsx` (151 lines, 'use client').

Rules:

- Trap can be toggled with active; default engaged.
- Escape inside the trap routes to the consumer's callback.

Acceptance:

- [x] Toggleable focus trap with Escape callback

Baseline: Implemented. FocusTrap shipped.

Dependencies: dialogs and sheets across the app (the consumers).

Notes: Escape is delegated, not hardcoded: the consumer decides what closing means.

### PLAT-1848 IconButton contract

What it does: Icon-only button with a mandatory accessible name, echoed as aria-label and title - the props doc records why: icon-only buttons are invisible to screen readers and unexplained on touch without one. Includes a Loader2 spinner state and cx class composition.

Repo placement: `apps/web/src/ui/IconButton.tsx` (80 lines, 'use client').

Rules:

- Accessible name is required and echoed to aria-label plus title.
- Loading state swaps in the Loader2 spinner.

Acceptance:

- [x] Named icon-only button with loading state

Baseline: Implemented. IconButton shipped.

Dependencies: lucide icons; cx helper.

Notes: The title echo doubles as the touch-device hint, replacing title=-only icon buttons.

### PLAT-1849 InfoHint contract

What it does: An info bubble whose explanatory text is wired to the trigger via aria-describedby - the props doc records that this replaces the invisible title= affordance. Built on IconButton with the Info icon, useId for the wiring, and a dismissible bubble.

Repo placement: `apps/web/src/ui/InfoHint.tsx` (104 lines, 'use client').

Rules:

- aria-describedby wiring between trigger and bubble; no title=.
- Built on IconButton (inherits its naming rule).

Acceptance:

- [x] Describedby-wired info hint

Baseline: Implemented. InfoHint shipped.

Dependencies: PLAT-1848 IconButton; ui tooltip PLAT-1799 (sibling title= replacement).

Notes: One of the two sanctioned replacements for the 196 title= occurrences the tooltip audit recorded.

### PLAT-1850 InkPad contract

What it does: Shared HTML5 Canvas handwriting and sketching component. Supports touch, mouse and stylus pointer inputs with high-DPI scaling, stroke history undo, custom pen widths, and PNG export.

Repo placement: `apps/web/src/ui/InkPad.tsx` (262 lines, 'use client').

Rules:

- Pointer-input agnostic: touch, mouse, stylus.
- High-DPI scaling, undo history, pen widths, PNG export.

Acceptance:

- [x] Multi-input canvas with undo and export

Baseline: Implemented. InkPad shipped.

Dependencies: canvas entries (the drawing surfaces that embed it).

Notes: PNG export is how sketches leave the pad for cards and canvases.

---

_Batch 172, file 1 of 3. Entries PLAT-1846 through PLAT-1850. Sources: apps/web/src/ui heads (AccessibleFlashcard.tsx, FocusTrap.tsx, IconButton.tsx, InfoHint.tsx, InkPad.tsx), 2026-11-29._

# 16.80 Overlays, buttons, fields and the skip link

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover shared UI pieces in `apps/web/src/ui` (Sheet, Menu, Button, IconButton, Field, SkipLink), read in full, with the gaps found. See 16.76 and 16.77 for other shared pieces.

### SHT-001 Sheet and Menu behavior
- **Parent / sub-features:** SHT-000 overlays.
- **What it does:** The bottom sheet and the overflow menu are real shared components; this entry records what they do and the gaps against the keyboard patterns.
- **Rules and edge cases:**
  1. Verified in `Sheet` (`apps/web/src/ui/Sheet.tsx`): a bottom sheet on phones and a centered modal from `md` up, `role="dialog"`, `aria-modal="true"`, `max-h-[90dvh]`; Escape closes; body scroll is locked by setting `overflow: hidden` and restored on close; focus moves to the panel (tabIndex -1) on open and returns to the opener on close; Tab and Shift+Tab cycle between the first and last focusable inside.
  2. Verified: the backdrop is a real button named 'Close'; the `aria-label` is set only when the title is a string, so a node title leaves the dialog unnamed (gap, fix: use `aria-labelledby` on the title element).
  3. Verified: `onClose` is read through a ref so an inline arrow does not re-run the open effect and steal focus from inputs while typing.
  4. Verified in `Menu` (`apps/web/src/ui/Menu.tsx`): the trigger has `aria-haspopup="menu"`, `aria-expanded`, `aria-label`; the popup is `role="menu"` with `role="menuitem"` buttons 224 px wide (`w-56`), anchored with a physical `right-0`; Escape, outside mousedown and selecting an item close it; selecting returns focus to the trigger before calling `onSelect`.
  5. Gap, verified by reading the file: the doc comment says ArrowUp and ArrowDown move between items, but the only key handler handles Escape; there is no arrow handling, no focus on the first item on open and no Home or End. Fix (proposal): open focuses the first enabled item, arrows move with wrap and skip disabled items using `moveRovingIndex` from `packages/core/src/a11y/wcag.ts` (verified earlier), Tab closes.
  6. Gap: items use `key={item.label}`, so two items with the same label collide; use an id (proposal). The outside close listens to `mousedown` only, so a touch outside may not close on every device (unverified).
  7. Gap: item text uses a physical `text-left` and the popup `right-0`, so in RTL the menu opens on the wrong side; use logical `text-start` and `end-0`.
- **Data:** No stored data. `MenuItem {label, icon?, onSelect, danger?, disabled?}` and `SheetProps {open, onClose, title, children, footer?}` (verified).
- **API and events:** Props only; no events.
- **UI:** Sheet on phone slides from the bottom with a sticky footer; Menu popup with danger items in the danger color; disabled items at half opacity.
- **Repo placement:** `packages/core/src/apps/web/src/ui/Sheet.tsx, apps/web/src/ui/Menu.tsx (exist).ts` (new), tests `packages/core/tests/Menu.tsx (exist).test.ts` (new)
- **Dependencies:** KNG-001, UIC-001
- **Acceptance:**
  - [ ] Sheet: Escape closes, focus returns to the opener, background does not scroll.
  - [ ] Sheet with a node title has an accessible name.
  - [ ] Menu: ArrowDown from the trigger opens and focuses the first enabled item; ArrowDown on the last wraps to the first.
  - [ ] A disabled item is skipped by arrows.
  - [ ] Two items with the same label both render and both work.
  - [ ] In an RTL page the menu aligns to the start edge.
- **Test plan:** Component tests (new, in `apps/web/src/ui/overlays.test.tsx`): `sheet_escape_closes_and_restores_focus`, `sheet_scroll_lock_restored`, `sheet_tab_cycles_last_to_first`, `sheet_node_title_named` (expected fail today), `menu_escape_returns_focus`, `menu_arrow_down_focuses_first` (expected fail today), `menu_skips_disabled`, `menu_duplicate_labels`, `menu_rtl_alignment` (expected fail today).
- **Sources:** `apps/web/src/ui/Sheet.tsx` and `apps/web/src/ui/Menu.tsx` (read in full).
- **Baseline:** `[~]` Sheet and Menu exist as described (verified); arrow keys, first item focus, node title naming, unique keys and RTL alignment are `[ ]`.
- **Arabic and RTL:** The menu aligns to the start edge in RTL and the Close button label exists in Arabic.

### CTL-001 Button and IconButton rules
- **Parent / sub-features:** CTL-000 controls.
- **What it does:** The two shared buttons carry the 44 px touch rule and the loading state; screens must use them instead of raw buttons.
- **Rules and edge cases:**
  1. Verified in `Button` (`apps/web/src/ui/Button.tsx`): variants `primary`, `secondary`, `ghost`, `danger`, `bare`; `type` defaults to `button` so a button inside a form never submits by accident; `loading` shows a spinner, sets `aria-busy` and disables the button; an optional leading icon.
  2. Verified in `IconButton` (`apps/web/src/ui/IconButton.tsx`): a required `label` becomes both `aria-label` and `title`; sizes sm 32, md 36, lg 44 px on fine pointers, and sm and md grow to 44 px under `pointer: coarse`; `loading` replaces the glyph with a spinner, sets `aria-busy` and disables it.
  3. Rule: icon only controls always use `IconButton`, never a bare `button` with an icon; a lint check (proposal) flags `<button>` whose only child is an svg and has no `aria-label`.
  4. Rule: the 44 px law matches `packages/core/src/a11y/wcag.ts` target size checks (24 px for AA, 44 px for the hub law, verified in `packages/core/tests/a11y-wcag.test.ts`).
  5. Gap: a loading button is `disabled`, so it leaves the tab order and a keyboard user loses focus when an action starts; fix (proposal): use `aria-disabled` while loading and ignore clicks, keeping focus.
  6. Gap: `loading` gives no spoken text, only `aria-busy`; the caller should announce through `LiveAnnouncer` (verified earlier it has no queue).
  7. Gap: `danger` is `bg-rose-600` with white text; its contrast must be checked with the contrast helper before release (unverified number).
- **Data:** No data. `ButtonProps`, `IconButtonProps` (verified).
- **API and events:** Props only.
- **UI:** Primary one per screen, secondary and ghost for the rest; spinner replaces the glyph; focus ring 2 px accent.
- **Repo placement:** `packages/core/src/apps/web/src/ui/Button.tsx, apps/web/src/ui/IconButton.tsx (exist).ts` (new), tests `packages/core/tests/IconButton.tsx (exist).test.ts` (new)
- **Dependencies:** none
- **Acceptance:**
  - [ ] A button without type inside a form does not submit.
  - [ ] IconButton without a label does not compile.
  - [ ] On a coarse pointer an md IconButton is 44 px.
  - [ ] A loading button keeps keyboard focus (after the fix).
  - [ ] The danger variant reaches 4.5:1 or is changed.
- **Test plan:** Tests (new): `button_default_type_button`, `iconbutton_label_sets_aria_and_title`, `iconbutton_coarse_44px`, `loading_sets_aria_busy`, `loading_keeps_focus` (expected fail today), `danger_contrast_4_5` (uses `contrastRatio` helper), `lint_flags_unlabeled_icon_button`.
- **Sources:** `apps/web/src/ui/Button.tsx`, `apps/web/src/ui/IconButton.tsx`, `packages/core/tests/a11y-wcag.test.ts` (read).
- **Baseline:** `[~]` both buttons exist (verified); focus keeping while loading, the lint and the danger contrast check are `[ ]`.
- **Arabic and RTL:** Icons that show direction (arrows, chevrons) are mirrored in RTL.

### SKL-001 Field labels and skip link
- **Parent / sub-features:** SKL-000 form chrome.
- **What it does:** Form fields and the skip link are shared pieces; the app uses one of them directly and has an unused duplicate of the other.
- **Rules and edge cases:**
  1. Verified in `Field` (`apps/web/src/ui/Field.tsx`): `TextField`, `TextArea` (min height 96 px) and `SelectField` wrap a label bound with `htmlFor` and a `useId` id; an error sets `aria-invalid` and `aria-describedby` to the error paragraph, otherwise the hint is the description.
  2. Gap, verified: when both an error and a hint are given only the error is described, and the error paragraph has no `role="alert"`, so a new error is not announced on its own; fix (proposal): describe both ids and announce the first error through `LiveAnnouncer` on submit.
  3. Gap: there is no required marker or `required` handling in the wrapper beyond what the caller passes; a visible 'required' word is needed, not only an asterisk (proposal).
  4. Verified in `SkipLink` (`apps/web/src/ui/SkipLink.tsx`): an anchor to `#main-content` that is visually hidden until focused; default label 'Skip to content'.
  5. Verified in `apps/web/src/components/AppShell.tsx` (lines about 675 to 692): the shell renders its own inline skip anchor with the same text and a `<main id="main-content" tabIndex={-1}>`; the shared `SkipLink` component is not referenced anywhere else in `apps/web/src`, so there are two copies; fix (proposal): AppShell uses `SkipLink`, and the contract test 'exposes a skip link to #main-content as the first focusable element' in `apps/web/tests/a11y-contract.test.ts` (it reads the AppShell source for the literal href and text, verified) is updated in the same change.
  6. Rule: the skip link is the first focusable element and moving focus to `main` on activation is required, which `tabIndex={-1}` allows.
- **Data:** No data.
- **API and events:** Props only.
- **UI:** Label above the control, hint or error below in 12 px text; skip link appears at top start on focus.
- **Repo placement:** `packages/core/src/apps/web/src/ui/Field.tsx, apps/web/src/ui/SkipLink.tsx, apps/web/src/components/AppShell.tsx (exist).ts` (new), tests `packages/core/tests/AppShell.tsx (exist).test.ts` (new)
- **Dependencies:** SHT-001
- **Acceptance:**
  - [ ] Clicking the label focuses the input.
  - [ ] An error and a hint both reach the screen reader.
  - [ ] Submit with an error announces it once.
  - [ ] The first Tab on any page reaches the skip link and Enter moves focus to main.
  - [ ] Only one skip link implementation remains.
- **Test plan:** Tests (new): `label_click_focuses_input`, `error_sets_aria_invalid`, `error_and_hint_both_described` (expected fail today), `error_announced_on_submit` (expected fail today), `first_tab_is_skip_link`, `skip_link_moves_focus_to_main`, `single_skip_link_source` (grep based).
- **Sources:** `apps/web/src/ui/Field.tsx`, `apps/web/src/ui/SkipLink.tsx` and `apps/web/src/components/AppShell.tsx` (read).
- **Baseline:** `[~]` fields and a skip link exist (verified); the duplicate removal, error announcement and required wording are `[ ]`.
- **Arabic and RTL:** Labels, hints and the skip text exist in Arabic and the skip link appears at the start edge in RTL.

# 16.78 Keyboard group, permission gate, hidden text

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries record the shared keyboard group, the permission gate and the visually hidden helper, grounded in `apps/web/src/ui/KeyboardNavGroup.tsx`, `PermissionGate.tsx`, `VisuallyHidden.tsx` and `packages/core/src/a11y/wcag.ts` (read). Core accessibility is 16.1.

### KNG-001 Keyboard navigation group
- **Parent / sub-features:** KNG-000 composite widgets. Children KNG-002, KNG-003.
- **What it does:** The shared group wraps the core roving tabindex helpers; this entry records exactly what they do, including two behaviors that differ from the toolbar rules in this spec.
- **Rules and edge cases:**
  1. Verified in `apps/web/src/ui/KeyboardNavGroup.tsx`: props `items, orientation (default horizontal), loop (default true), defaultIndex, onFocusChange, role (default toolbar), ariaLabel, className`; it sets `aria-orientation` unless the orientation is both; items get `tabIndex` 0 when focused and -1 otherwise through `getItemProps`.
  2. Verified in `packages/core/src/a11y/wcag.ts`: `handleRovingKey` maps ArrowRight and ArrowLeft only in horizontal or both orientation, ArrowDown and ArrowUp only in vertical or both, Home to first and End to last (always handled).
  3. Verified: `moveRovingIndex` skips disabled items (`items[i].disabled`), wraps when `loop` is true, and stops at the ends when it is false; with all items disabled it stays put.
  4. Difference 1: the helper skips disabled items, but TBR-001 says disabled items stay focusable with a reason; proposal: an item flag `focusableWhenDisabled` that the helper honors, default false.
  5. Difference 2: ArrowRight is always next, so in RTL the visual order is reversed; proposal: a `dir` option passed to `handleRovingKey` that swaps left and right in horizontal groups.
  6. Gap: `aria-label` is optional and the default role is toolbar, so an unlabeled toolbar can render; proposal: a development warning and a type that requires `ariaLabel`.
  7. Gap: the key handler reads `state` from the render closure, so two quick key presses before a re render can both start from the same index; proposal: compute from a ref.
- **Data:** No data. Item shape `RovingTabindexItem {id?, disabled?}` (verified from the helper API).
- **API and events:** `createRovingTabindexState`, `moveRovingIndex`, `handleRovingKey`; callback `onFocusChange(index, item)`.
- **UI:** Wrapper `div` with the role and label; children render with `getItemProps`.
- **Repo placement:** `packages/core/src/apps/web/src/ui/KeyboardNavGroup.tsx, packages/core/src/a11y/wcag.ts (exist).ts` (new), tests `packages/core/tests/wcag.ts (exist).test.ts` (new)
- **Dependencies:** TBR-001, UIK-002
- **Acceptance:**
  - [ ] Arrow keys skip disabled items unless `focusableWhenDisabled` is set.
  - [ ] In RTL ArrowLeft moves to the next item.
  - [ ] Home and End select the first and last enabled items.
  - [ ] An unlabeled group raises a development warning.
  - [ ] Two key presses in one frame move two steps.
- **Test plan:** Existing core tests in `packages/core/tests/a11y-wcag.test.ts` cover the helpers (names not individually read). No test file for this component was found in `apps/web/tests` (searched by name). New: `skips_disabled_by_default`, `focusable_when_disabled_flag_after_add`, `rtl_swaps_arrows_after_add`, `loop_false_stops_at_end`, `all_disabled_stays`, `two_presses_one_frame_after_fix`, `unlabeled_group_warns_after_fix`.
- **Sources:** `apps/web/src/ui/KeyboardNavGroup.tsx` (read in full), `packages/core/src/a11y/wcag.ts` lines 120 to 245 (read).
- **Baseline:** `[x]` the group and helpers exist (`apps/web/src/ui/KeyboardNavGroup.tsx`, verified). The disabled focus flag, RTL option and ref based state are `[ ]`.
- **Arabic and RTL:** Arrow direction is physical today; RTL swap is a proposal and the main Arabic gap of this entry.

### KNG-002 Permission gate component
- **Parent / sub-features:** KNG-001.
- **What it does:** The shared gate shows one calm line when a feature needs a permission; this entry records when it shows and what it does when status is unknown.
- **Rules and edge cases:**
  1. Verified in `apps/web/src/ui/PermissionGate.tsx`: the gate renders its children (no notice) when the permission is settled, or while the snapshot is loading, or when the snapshot failed; `isSettled` in `packages/core/src/permissions/index.ts` means status granted or unsupported only.
  2. Verified: otherwise it shows a `role="status"` line '<title> needed for this to work' with an optional reason, the first `deniedImpact` sentence, a link to `/permissions`, and a Grant access button only when status is not denied and the catalog says `canRequest`.
  3. Verified: after a successful request the gate hides itself locally without waiting for a refetch.
  4. Difference: status manual (exact alarms, battery) is not settled, so the gate shows with no Grant button (`canRequest` false in the catalog) and points to the Permission Center; this matches the 'never fake a prompt' rule.
  5. Gap: a loading or failed snapshot hides the notice (fail open), so a user can toggle a feature before the status is known; proposal: show nothing for up to 2 seconds, then a neutral 'Checking permission' line, and on error a retry.
  6. Gap: the text is English only and uses an em dash join for the reason (`needed for this to work — reason`); strings should come from the language files with the dash removed.
  7. Rule: the gate never asks on mount; the Grant button is the only trigger (one ask rule).
- **Data:** No data. Reads the permission snapshot; catalog fields `title, deniedImpact[], canRequest` (verified).
- **API and events:** Hooks `usePermissionSnapshot`, `useRequestPermission` (exist in `apps/web/src/lib/use-permissions.ts`, name seen, file not read).
- **UI:** A warning colored line with icon, text, link and an optional button; loading button state while requesting.
- **Repo placement:** `packages/core/src/apps/web/src/ui/PermissionGate.tsx (exists).ts` (new), tests `packages/core/tests/PermissionGate.tsx (exists).test.ts` (new)
- **Dependencies:** RCH-002, SWK-003
- **Acceptance:**
  - [ ] Granted or unsupported hides the notice.
  - [ ] Denied shows guidance and no Grant button.
  - [ ] Manual status shows guidance and no Grant button.
  - [ ] A request that returns granted hides the notice at once.
  - [ ] A failed snapshot shows a retry after the fix.
- **Test plan:** No test file for this component was found in `apps/web/tests` (searched by name). New: `gate_hidden_when_granted`, `gate_hidden_when_unsupported`, `gate_shows_grant_when_undetermined_and_requestable`, `gate_no_grant_when_denied`, `gate_no_grant_when_manual`, `gate_hides_after_grant`, `gate_loading_two_second_rule_after_fix`, `gate_error_retry_after_fix`.
- **Sources:** `apps/web/src/ui/PermissionGate.tsx` (read in full), `packages/core/src/permissions/index.ts` (`isSettled`, catalog fields, read).
- **Baseline:** `[x]` the gate exists (`apps/web/src/ui/PermissionGate.tsx`, verified). Loading and error handling and translated text are `[ ]`; `use-permissions.ts` was not read.
- **Arabic and RTL:** Text needs Arabic strings; the line mirrors in RTL.

### KNG-003 Visually hidden text rules
- **Parent / sub-features:** KNG-001.
- **What it does:** Hidden text is used for names and context that sighted users get from layout; this entry sets when it is allowed.
- **Rules and edge cases:**
  1. Verified in `apps/web/src/ui/VisuallyHidden.tsx`: renders a `span` (or the `as` element) with the class `sr-only` and passes other attributes through.
  2. Rule: allowed for an icon button name only when `aria-label` cannot be used; otherwise prefer `aria-label`.
  3. Rule: allowed for context such as 'unread' before a count, and for table caption text.
  4. Rule: never used to hide interactive content (a focusable element inside it fails with `hidden_focusable`).
  5. Rule: hidden text must be translated like visible text and must not repeat the visible label word for word (no double reading).
  6. Rule: it is not used to hide content from sighted users that screen reader users must not hear; for that use `aria-hidden`.
  7. Rule: every place where it holds the only copy of important information is listed in a review table at release.
- **Data:** No data. Props `children, as, className` plus HTML attributes (verified).
- **API and events:** No API.
- **UI:** No visible UI.
- **Repo placement:** `packages/core/src/apps/web/src/ui/VisuallyHidden.tsx (exists).ts` (new), tests `packages/core/tests/VisuallyHidden.tsx (exists).test.ts` (new)
- **Dependencies:** KNG-001
- **Acceptance:**
  - [ ] The element is not visible but is read by a screen reader.
  - [ ] A focusable child inside it is reported by the lint.
  - [ ] Its text appears in the Arabic language file.
  - [ ] The review table has an entry for each use that holds unique information.
- **Test plan:** No test file for this component was found in `apps/web/tests` (searched by name). New: `renders_sr_only_class`, `passes_attributes`, `as_prop_renders_tag`, `lint_hidden_focusable`, `strings_come_from_language_files`.
- **Sources:** `apps/web/src/ui/VisuallyHidden.tsx` (read in full).
- **Baseline:** `[x]` the component exists (`apps/web/src/ui/VisuallyHidden.tsx`, verified). The lint and review table are `[ ]`.
- **Arabic and RTL:** Hidden strings need Arabic versions.

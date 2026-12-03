# Keyboard and screen-reader access across the app

This slice takes the app's keyboard and screen-reader access end to end: every hand-rolled dialog and
sheet, the app's keyboard map, the status messages that used to change silently, and the focus ring
across the theme tokens. It is not a whole-app accessibility audit and it is not a restyle. Where a
screen needs restructuring to be correct, it is named at the end instead of half-fixed.

## Dialogs and sheets on one primitive

A dialog in this app is `<Modal>` or `<Sheet>`, or a `FocusTrap` plus `useModalOverlay`. `FocusTrap`
keeps Tab inside the panel and returns focus to whatever opened it. `useModalOverlay` adds the two
things a trap does not do: it locks body scroll through the reference-counted `lockOverlayScroll`, and
it marks the page behind the dialog inert through `inertBackground`, so a screen reader's virtual
cursor cannot walk out of the dialog either. Both are the same helpers `<Modal>` has always used, and
both are reference counted, so nested overlays unwind in any order.

The sweep: 32 files under `apps/web/src` and `apps/web/app` mention a dialog role; 7 render `<Modal>`
and 34 render `<Sheet>`. Sixteen `.tsx` files declare `aria-modal="true"`, and those are the ones the
two ratchets watch.

Two tests hold the line, both source-level and both shrinking-only:

- `apps/web/tests/dialog-focus-trap.test.ts` with `dialog-focus-trap-baseline.json`: every file that
  declares `aria-modal="true"` contains a `FocusTrap`. The baseline was seven entries and is now one.
- `apps/web/tests/dialog-overlay.test.ts` with `dialog-overlay-baseline.json`: the same set also marks
  the background inert and locks scroll. Two entries remain: `AppShell.tsx` and `Sheet.tsx`.

A third test proves the behaviour rather than the pattern: `apps/web/tests/dom/modal-overlay-mount.test.tsx`
mounts two converted dialogs of different shapes and checks that the page behind them and the control
that opened them go inert, that body scroll is taken, that focus starts inside, that Escape closes, and
that unmounting restores inert, scroll and focus.

Both remaining entries are fixed on the shell branch that owns those two files. On this branch they
stay listed because that work is not merged here; when it lands, both baselines lose those lines and
the tests stay green.

Converted on this branch, each one getting a trap where it had none or the overlay effects where it
had only a trap: `InterleavingSchedulerModal`, `WorkspacePrincipalsStudio` (now a kit `<Modal>` with
`role="alertdialog"`, since it is where access is granted), `cards/BulkReplaceDialog`,
`pages/PublishDialog`, `designer/SettingsPanel`, `app/focus/page.tsx` (the quick-exit overlay),
`ui/ItemPreviewModal`, `pages/ShareDialog`, `pages/ShortcutHelpOverlay`, `TagPane`,
`WorkspaceRegionDialog`, `FirstRunGate`, `GenerationPracticeModal`, `designer/ConfigInspector` and
`pages/designer/DeletePageDialog`.

`FocusTrap` gained a `nodeRef` prop and spreads its remaining props onto its element, so a dialog whose
root already carries the role can be the trap instead of being wrapped in a second element that
re-indents every line of it. Every existing caller is unchanged.

## Status messages

Three things change without a page load and used to change silently:

- **A card graded.** The review session now speaks the outcome, the grade, and either the cards left or
  that the card comes back in this session; a failed save is assertive, because the same card staying
  on screen looks like nothing happened.
- **A bulk replace finishing.** The count and the undo are spoken, and a refused run or refused undo
  is assertive.
- **A save failing.** Failures already surface through the toast region, which is `aria-live="polite"`
  with `role="alert"` on a danger toast. That is now asserted by a test so it cannot be quietly
  removed.

The spoken lines are catalog keys in both locales (`l7.review.announce.*`, `l11b.replace.announce.*`),
and the test checks the Arabic carries the same placeholders as the English.

## Focus visibility, measured

globals.css draws the focus ring as `outline: var(--focus-ring-width) solid var(--ac-text)` with
`outline-offset: var(--focus-ring-offset)`, so the ring colour is the accent text token. WCAG 2.2
SC 1.4.11 asks for 3:1 against what the indicator sits on. Measured on this commit, the minimum ratio
across each palette's light surfaces (white, `--n-50`, `--n-100`) and dark surfaces (`--hub-bg`,
`--hub-panel`, `--hub-panel-2`, `--hub-sunken`):

| Palette  | Light, minimum | Dark, minimum |
| -------- | -------------- | ------------- |
| calm     | 8.53:1         | 11.02:1       |
| atelier  | 7.33:1         | 9.59:1        |
| forest   | 8.00:1         | 11.76:1       |
| ocean    | 8.57:1         | 11.81:1       |
| sunset   | 7.68:1         | 11.12:1       |
| blossom  | 6.89:1         | 11.46:1       |
| midnight | 8.21:1         | 10.82:1       |

The lowest is blossom light at 6.89:1, more than twice the requirement, so no token changed. The test
that measures this (`apps/web/tests/focus-visible-contrast.test.ts`) also fails if a `:focus-visible`
rule sets `outline: none` anywhere in the theme, and if the increased-contrast mode stops drawing a
ring.

## The keyboard map

`apps/web/src/lib/app-shortcuts.ts` lists all 32 files that register a `keydown` listener with their
chords, scope and dispatch, and `apps/web/tests/app-shortcuts.test.ts` fails when one is missing from
it. `docs/commands-and-hotkeys.md` carries the reader-facing table.

## Named, not fixed

- `components/ambient/SceneScreen.tsx`: a fullscreen focus-mode takeover with its own key set (F, M,
  space, escape). Correct behaviour, but it is a whole-surface mode, not a dialog; moving it onto the
  shared primitives needs a redesign of how the mode mounts.
- `components/dashboard/layout/LayoutSwitcher.tsx`: handles Escape and returns focus itself. It is a
  menu, not a dialog, and belongs with the menu primitive rather than with the dialog ones.
- `pages/designer/DateBlock.tsx`: a calendar popover. Popover semantics, not modal semantics.
- `planner/NightGuardSheet.tsx`: carries `role="dialog"` on an inline page section that never traps
  focus. The role is arguably wrong for it; correcting it means restructuring the section.

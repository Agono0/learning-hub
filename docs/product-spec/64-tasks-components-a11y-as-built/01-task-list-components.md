# 64.1 Task list components: row anatomy, windowing and the keyboard cursor (AS-BUILT)

FINAL: Batch 1 final. As-built docs with code-read grounding; unverified notes remain as stated.

Header: code read at origin/main `ada9df660bd5523b1b1ab20bf23e788acc38651b`. Template: `../00-entry-template.md`. These entries cover the a11y and direction behavior of the task list components under `apps/web/src/components/tasks/`: `TaskRow.tsx` (240 lines), `WindowedTaskList.tsx` (76 lines) and `MultiSelectBar.tsx` (54 lines), plus the keyboard cursor the Tasks page drives through them. Task semantics, the handlers and the page are owned elsewhere: folder 12 for the task domain, folder 55 for the Tasks page, and PLAT-1153 for the counters section. Nothing here was run; the existing tests read for coverage are `apps/web/tests/sp-tasks-page-integration.test.ts` and `apps/web/tests/task-evaluation-sheet.test.ts`, and neither asserts a name, a role or a key path below.

### TRW-101 One task row: five controls, the names they carry, and two direction defects

- **Parent / sub-features:** TRW (task list components as built). Children: TRW-102, TRW-103, TRW-104. Contract: 16.1 core accessibility rules, LAN-002, LAN-006.
- **What it does:** one `<li>` per open task in the Today and Inbox list. Left to right: a multi-select toggle, a complete button, the title button that opens the detail panel with its badge row, a two-button reorder column, an optional unsection button, and a kebab menu with five or six actions.
- **Rules and edge cases:**
  1. The row is an `<li>` with `draggable` (lines 146 and 147). Drag start and drop onto a sibling are the pointer reorder path, and `onDragOver` prevents the default so the drop is allowed.
  2. The select toggle is a `button` with `aria-pressed={selected}` and an aria-label that changes with the state: `Select {title}` or `Deselect {title}` (lines 161 and 162). Both the name and the pressed state carry the state.
  3. Complete, move up, move down, unsection and the menu trigger are icon buttons whose labels name the action and the task title, and every icon inside them is `aria-hidden`. The visible check icon has no text of its own, so the label is the only name.
  4. The title is a real `button` that opens the detail panel, so it is a tab stop and not a click-only surface. The title and the badge row live in two spans inside it.
  5. The badges carry text, not color alone: subtask progress renders `done/total` (line 197), the due badge renders `Overdue · YYYY-MM-DD` or the plain ISO date (line 203), and the deadline, priority and estimate badges come from `TaskIndicators.tsx`.
  6. The due date is the raw ISO slice of the stored value, not a formatted date, so it ignores the calendar and numeral settings (DRU-104) and shows Latin digits in an Arabic interface.
  7. The title button uses `text-left` (line 185), a physical utility, so in RTL the title and the badges stay aligned to the left while the row itself mirrors around them.
  8. The kebab is the design-system `Menu` (line 235): `aria-haspopup="menu"`, `aria-controls`, `aria-expanded`, an aria-label that names the task, `role="menu"` with `role="menuitem"` items, roving focus with the arrow keys, Home and End, type-ahead with an IME guard, Escape returning focus to the trigger, Tab closing the menu without stealing focus, and a panel at `end-0` that mirrors.
  9. The row itself has no `tabIndex` and no key handler. Its place in the tab sequence is the five or six controls inside it, and the page-level keyboard cursor (TRW-104) is a separate mechanism that never moves focus.
- **Data:** `TaskRowTask` (id, title, priority, estimateMs, timeSpentOnDay, due, deadline, tagIds, projectId) and the optional `SubtaskProgress`.
- **API and events:** none. Every action is a callback; the page owns the mutations.
- **UI:** the row, the badge row, the reorder column and the kebab menu, in the Today, Inbox and sectioned lists.
- **Repo placement:** `apps/web/src/components/tasks/TaskRow.tsx` lines 143 to 240 (drag 146 and 147, select 158 to 172, complete 173 to 180, title 182 to 210 with `text-left` at 185, badges 187 to 209, reorder 212 to 223, unsection 225 to 233, menu 235 to 240); `apps/web/src/ui/Menu.tsx` lines 74 to 160.
- **Dependencies:** `@/ui` (`Badge`, `IconButton`, `Menu`), `TaskIndicators`.
- **Acceptance:**
  - [ ] Each control has a name that includes the task title.
  - [ ] The select toggle exposes its pressed state.
  - [ ] The due badge reads as overdue in words, not only in hue.
  - [ ] Target: the title aligns to the reading start in both directions.
- **Test plan:** no test asserts a name or a role today. Add a component test that renders one row and checks the five accessible names, the `aria-pressed` toggle and the menu's `aria-expanded`.
- **Sources:** the files above (read).
- **Baseline:** [x] ships at `ada9df66`; [ ] two direction defects recorded (rules 6 and 7).
- **Arabic and RTL:** the row mirrors through logical gap and padding classes, but the title text and the ISO date do not follow it (rules 6 and 7). The kebab panel mirrors because it uses `end-0`.

### TRW-102 The windowed list is a `list` with `div` children and no positions

- **Parent / sub-features:** TRW-101. Children: none. Contract: 16.1, performance budget in `../00-README.md`.
- **What it does:** above 50 items the Tasks page renders the list through `WindowedTaskList`, which keeps a fixed-height scroll container, an inner spacer of the full height and only the visible rows plus four rows of overscan. Below 50 the page renders plain rows.
- **Rules and edge cases:**
  1. The scroll container carries `role="list"` and an aria-label (the page passes `Tasks`), with `overflowY: auto` and the requested height (lines 64 to 74).
  2. Each visible row is wrapped in a plain `div` at an absolute `top` with `left: 0` and `right: 0` (lines 55 to 61), and the page wraps that in a second `div`. `TaskRow` renders an `<li>`. The list's children are therefore divs with no `listitem` role, and every `li` has no list parent, so the announced structure is a list of unlabeled groups.
  3. There is no `aria-setsize`, `aria-posinset` or `aria-rowcount`, so the position a screen reader reports comes from the rendered slice, not from the full list.
  4. The container is not focusable, since it has no `tabIndex`, so a keyboard-only user cannot scroll it with PageDown or the arrow keys. Wheel, touch and tabbing through the rendered rows are the only ways to move it.
  5. A row that leaves the window unmounts. If focus was inside it, focus falls to the body and the next Tab starts from the top of the page.
  6. The offsets are `top`, `left` and `right`, which are symmetric, so the window itself is direction-neutral.
  7. Row height is fixed at 76px by the caller and long content truncates, so a title that wraps is clipped rather than pushing the row taller.
- **Data:** `items`, `rowHeight`, `height`, `overscan`, `renderItem`, `ariaLabel`.
- **API and events:** none. Scroll position comes from `useWindowedList`.
- **UI:** the Today and Inbox lists above 50 items, and the sectioned lists that use the same component.
- **Repo placement:** `apps/web/src/components/tasks/WindowedTaskList.tsx` lines 34 to 76; consumer `apps/web/app/tasks/page.tsx` lines 322 to 345 (`WINDOW_THRESHOLD = 50` at line 34); hook `apps/web/src/lib/use-windowed-list.ts`.
- **Dependencies:** `useWindowedList`.
- **Acceptance:**
  - [ ] A screen reader reports the list's real length and each row's position.
  - [ ] The container can be scrolled from the keyboard.
  - [ ] Focus survives a scroll that unmounts the focused row.
  - [ ] Rows expose `listitem` inside the `list`.
- **Test plan:** none. Add a test that renders 60 items and asserts `role="list"` children carry `listitem`, plus a Playwright case that focuses a row and scrolls it out.
- **Sources:** the files above (read).
- **Baseline:** [x] the windowing ships and meets the performance budget; [ ] the list semantics, the position metadata and the keyboard scroll do not.
- **Arabic and RTL:** direction-neutral (rule 6). The truncation in rule 7 cuts the end of a title, which is the left end in RTL, so an Arabic title keeps its opening words.

### TRW-103 The bulk-action bar appears with a count and no announcement

- **Parent / sub-features:** TRW-101. Children: none. Contract: 16.1.
- **What it does:** when at least one task is selected, a fixed bar appears above the phone tab bar with the selection count, two bulk actions and a clear button. At zero selection it renders nothing.
- **Rules and edge cases:**
  1. `count === 0` returns `null`, so the bar is inserted and removed rather than hidden.
  2. The container is `role="toolbar"` with `aria-label="{count} tasks selected"`, and the visible line repeats `{count} selected` (lines 34 to 40).
  3. The three actions are Won't do (secondary), Complete (primary, with a loading state while busy) and Clear (ghost with `aria-label="Clear selection"`). All three are at least 44px tall and every icon is `aria-hidden`.
  4. There is no live region and no focus move. Neither the bar's arrival nor a count change is announced, and focus stays on the row the user last used, which the fixed bar may now cover.
  5. The bar is `fixed inset-x-3 bottom-20`, logical horizontally and physical vertically, so it mirrors horizontally and sits above the tab bar on phones and at the bottom on wider screens.
  6. The aria-label and the visible text carry the same count, so a screen reader hears the number twice when the bar is reached by navigation.
- **Data:** `count`, `busy`.
- **API and events:** none. The page posts to `/api/tasks/bulk`.
- **UI:** the selection bar on the Tasks page.
- **Repo placement:** `apps/web/src/components/tasks/MultiSelectBar.tsx` lines 31 to 53.
- **Dependencies:** `@/ui` `Button`.
- **Acceptance:**
  - [ ] The bar appears on the first selection and disappears at zero.
  - [ ] The count change is announced once.
  - [ ] The bar is reachable and operable from the keyboard while it is visible.
- **Test plan:** none. Add a component test for the count in the toolbar's name and a Playwright case that selects two rows and asserts one announcement.
- **Sources:** the file above (read).
- **Baseline:** [x] ships; [ ] nothing announces the bar or its count.
- **Arabic and RTL:** the bar mirrors horizontally (rule 5); the count is rendered as a plain number with Latin digits.

### TRW-104 The J/K cursor: a visual cursor that is not focus

- **Parent / sub-features:** TRW-101. Children: none. Contract: 16.1, PLAT-1154. The page that owns the listener is folder 55's; this entry records the contract the components expose to it.
- **What it does:** the Tasks page keeps a cursor index over the display order. `J` and `K` move it, `X` toggles selection of the cursor task and `?` opens a shortcut sheet. `TaskRow` receives `cursor` and tints the row. Focus never moves.
- **Rules and edge cases:**
  1. The listener is on `window` (`apps/web/app/tasks/page.tsx` lines 244 to 271), so it works whatever has focus, as long as the event target is not `INPUT`, `TEXTAREA` or `SELECT`, no meta, ctrl or alt key is held, and the detail sheet is closed.
  2. It does not check `isContentEditable` and does not check `role="textbox"`, so an editable element that is none of those three tags passes the guard and swallows the letter. No rich text editor exists at this commit: the page body is a `textarea` with `dir="auto"` (`apps/web/src/components/pages/PageWorkspace.tsx` line 479). Two other key handlers in the app do guard for it, `apps/web/app/palace-3d/page.tsx` line 292 and `apps/web/src/lib/three/WorldLandmarkModel.ts` lines 74 to 80, whose selector list includes `[contenteditable]` and `[role="textbox"]`; this listener is the one that does not. Since this read, `main` `1db8b51b1e086bbe087b8551c52a36b1514de84a` adds that guard as a shared helper, `isTypingTarget` in `apps/web/src/lib/use-hotkeys.ts` lines 31 to 37, and this listener still does not call it.
  3. It does not check whether a button or a link has focus, so pressing `j` on a focused button still moves the cursor and prevents the default.
  4. The cursor is a prop that adds a background tint (line 155 of `TaskRow.tsx`), not DOM focus and not `aria-activedescendant`. No element is marked selected or current, so a screen reader is told nothing when the cursor moves.
  5. The cursor is not scrolled into view. With `WindowedTaskList` the cursor can move onto a row that is outside the rendered window, so the visual tint disappears and nothing else signals the move.
  6. `X` calls the same `toggleSelect` the row's toggle button calls, so `aria-pressed` stays in sync with the cursor selection.
  7. `?` opens the shortcut sheet, whose rows are laid out with `text-right` labels (page lines 500, 506 and 514), a physical utility that stays right in both directions.
  8. The cursor index is clamped when it is read, not when it is written, so a list that shrinks leaves a stale index that the next read corrects.
- **Data:** `cursorIndex`, the derived display order (unsectioned tasks, then each section).
- **API and events:** none.
- **UI:** the tinted row, the shortcut sheet, and the selection the cursor acts on.
- **Repo placement:** `apps/web/app/tasks/page.tsx` lines 207 to 272 and 498 to 512; `apps/web/src/components/tasks/TaskRow.tsx` lines 74 to 76 and 155.
- **Dependencies:** TRW-101, TRW-102.
- **Acceptance:**
  - [ ] `J` and `K` move the cursor through the display order and the row shows it.
  - [ ] The cursor position is exposed to assistive technology.
  - [ ] The list scrolls so the cursor row is visible.
  - [ ] Typing in a contenteditable field does not move the cursor.
- **Test plan:** none. Add a Playwright case that presses `J` three times and asserts the third row is in view, plus one that types `j` inside a contenteditable block.
- **Sources:** the files above (read).
- **Baseline:** [x] ships; [ ] the cursor is visual only.
- **Arabic and RTL:** the display order is data, not geometry, so it does not change with direction; the shortcut sheet's `text-right` labels do not follow it (rule 7).

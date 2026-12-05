/**
 * Where the keyboard goes after a row is removed from a list of rows (WCAG 2.4.3, focus order).
 *
 * The notification bell's "Dismiss" button sits inside the row it removes. Pressing it deletes the
 * focused element from the DOM, and a browser's answer to that is to move focus to `<body>`, which
 * sends the next Tab back to the top of the page and loses the person's place in the list. The fix
 * is to land on the row that took the pressed row's place, or on the last row when the pressed one
 * was last, or back on the control that opened the list when no rows are left.
 *
 * Kept out of the component so the rule can be tested without a DOM (the same boundary
 * `tests/modal-inert-mount.test.ts` states for interaction logic).
 *
 * @param pressedIndex Index the pressed row had before it was removed. A negative value means the
 *   caller did not know the index; the first remaining row is used rather than nothing.
 * @param remaining Rows still in the list after the removal.
 * @returns The index to focus in the new list, or `null` when the list is empty and focus belongs
 *   on the element that opened it.
 */
export function dismissFocusIndex(pressedIndex: number, remaining: number): number | null {
  if (!Number.isFinite(remaining) || remaining <= 0) return null
  if (!Number.isFinite(pressedIndex) || pressedIndex < 0) return 0
  return Math.min(Math.floor(pressedIndex), remaining - 1)
}

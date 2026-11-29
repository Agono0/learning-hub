export interface MenuNavigationItem {
  label: string
  disabled?: boolean
}
/** Comparison only: never rewrite a user's label or selected content. */
export function menuSearchText(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\p{M}\u0640]/gu, '')
    .toLocaleLowerCase()
    .trim()
}
/** Bounded scans terminate even when the menu is empty or every item is disabled. */
export function menuStep(items: MenuNavigationItem[], current: number, key: string): number {
  if (key === 'Home') return items.findIndex((item) => !item.disabled)
  if (key === 'End') {
    for (let i = items.length - 1; i >= 0; i--) if (!items[i]!.disabled) return i
    return -1
  }
  if (key !== 'ArrowDown' && key !== 'ArrowUp') return current
  const delta = key === 'ArrowDown' ? 1 : -1
  for (let count = 1; count <= items.length; count++) {
    const next = (((current + delta * count) % items.length) + items.length) % items.length
    if (!items[next]!.disabled) return next
  }
  return -1
}
/** Find the next enabled prefix match, wrapping once. Disabled items cannot receive focus. */
export function menuTypeahead(items: MenuNavigationItem[], current: number, text: string): number {
  const prefix = menuSearchText(text)
  if (!prefix) return current
  for (let count = 1; count <= items.length; count++) {
    const next = (Math.max(-1, current) + count) % items.length
    if (!items[next]!.disabled && menuSearchText(items[next]!.label).startsWith(prefix)) return next
  }
  return current
}

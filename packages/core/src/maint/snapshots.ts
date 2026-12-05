/**
 * Accessibility-tree snapshots for components (MNT-004).
 *
 * The compliance suite already asserts roles and attributes one at a time, which is many assertions to
 * read and easy to under-cover. A tree snapshot records the accessibility facts of a rendered tree and
 * compares them whole, so a diff in review shows exactly which role, name or state moved.
 *
 * What it records is deliberately narrow: role, accessible name, the state attributes, tabindex and the
 * text of whatever aria-describedby points at. Class names and styles are never recorded, so a visual
 * refactor does not break a snapshot. Generated ids are normalized by order of appearance, so two runs
 * produce the same text.
 *
 * What it does not do: it does not render. The caller hands in a tree of elements.
 */

/** One element as the renderer describes it. */
export interface ElementFacts {
  role: string
  /** The accessible name, or null when the element has none. */
  name: string | null
  /** The state attributes that are present, in the order they should be recorded. */
  state?: Record<string, string | boolean>
  tabIndex?: number
  /** The text of the element that aria-describedby points at, when there is one. */
  describedBy?: string | null
  children?: ElementFacts[]
}

/** The state attributes a snapshot records, in a fixed order (rule 2). */
export const RECORDED_STATE_ATTRIBUTES = [
  'aria-expanded',
  'aria-checked',
  'aria-selected',
  'aria-invalid',
  'aria-busy',
  'aria-live',
] as const

/** A name that was missing, which fails the test rather than passing quietly (rule 6). */
export const NAME_MISSING = 'NAME MISSING'

/** Normalize a generated id to `id-1`, `id-2` by order of appearance (rule 3). */
export function normalizeIds(ids: readonly string[]): Map<string, string> {
  const map = new Map<string, string>()
  let next = 1
  for (const id of ids) {
    if (!map.has(id)) map.set(id, `id-${next++}`)
  }
  return map
}

/** The snapshot text for one element and its children. */
export function snapshotTree(root: ElementFacts, ids?: Map<string, string>): string {
  const lines: string[] = []
  const walk = (element: ElementFacts, depth: number): void => {
    const indent = '  '.repeat(depth)
    const name = element.name === null || element.name === '' ? NAME_MISSING : element.name
    const parts = [`${indent}${element.role} "${name}"`]
    if (element.tabIndex !== undefined) parts.push(`tabindex=${element.tabIndex}`)
    for (const attribute of RECORDED_STATE_ATTRIBUTES) {
      const value = element.state?.[attribute]
      if (value === undefined) continue
      parts.push(`${attribute}=${String(value)}`)
    }
    if (element.describedBy !== undefined && element.describedBy !== null) {
      const mapped = ids?.get(element.describedBy) ?? element.describedBy
      parts.push(`describedby=${mapped}`)
    }
    lines.push(parts.join(' '))
    for (const child of element.children ?? []) walk(child, depth + 1)
  }
  walk(root, 0)
  return lines.join('\n')
}

/** True when any element in the tree has no accessible name (rule 6). */
export function hasMissingName(root: ElementFacts): boolean {
  if (root.name === null || root.name === '') return true
  return (root.children ?? []).some(hasMissingName)
}

/** One line of a diff. */
export interface SnapshotDiff {
  kind: 'added' | 'removed' | 'changed'
  line: string
}

/**
 * Compare two snapshots line by line, in order.
 *
 * A line by line comparison is enough here because the snapshot is one element per line and stable
 * across runs; a structural diff would hide which role changed.
 */
export function diffSnapshots(before: string, after: string): SnapshotDiff[] {
  // An empty snapshot is no lines, not one empty line: otherwise every first snapshot reads as a
  // change to a blank line.
  const a = before === '' ? [] : before.split('\n')
  const b = after === '' ? [] : after.split('\n')
  const diffs: SnapshotDiff[] = []
  const max = Math.max(a.length, b.length)
  for (let i = 0; i < max; i++) {
    const left = a[i]
    const right = b[i]
    if (left === right) continue
    if (left === undefined) diffs.push({ kind: 'added', line: right! })
    else if (right === undefined) diffs.push({ kind: 'removed', line: left })
    else diffs.push({ kind: 'changed', line: `${left} -> ${right}` })
  }
  return diffs
}

/** True when the pull request description explains a snapshot change (rules 5 and MNT-003). */
export function explainsSnapshotChange(body: string): boolean {
  return /a11y tree changed:\s*\S+/i.test(body)
}

/** The variants every component snapshot covers (rule 4). */
export function requiredVariants(hasLoading: boolean): string[] {
  const variants = ['default', 'disabled']
  if (hasLoading) variants.push('loading')
  variants.push('rtl', 'long-label')
  return variants
}

/** The update command, which is never run in CI (rule 7). */
export const UPDATE_ENV_VAR = 'UPDATE_A11Y_SNAPSHOTS'

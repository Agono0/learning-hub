/**
 * A setting that cannot work while its parent is off (BIN-005).
 *
 * Hiding a child row leaves the reader hunting for a setting they remember having. The row stays
 * where it is, says it is off because its parent is off, and offers the way back to the parent.
 *
 * What it does not do: it does not change either value. It reports the state and the reason.
 */

/** A child setting and the parent that gates it. */
export interface SettingDependency {
  child: string
  parent: string
  /** The child's own value, kept while the parent is off. */
  childValue: string
}

/** What the child row shows. */
export interface ChildState {
  /** True when the child can be changed now. */
  enabled: boolean
  /** The reason shown beside a disabled child, or null when it is enabled. */
  reason: { key: string; params: { parent: string } } | null
  /** Where the reader is sent to fix it. */
  fix: { target: string; key: string } | null
}

/**
 * The state of a child row, given its parent's value (rules 1 to 3).
 *
 * Off because the parent is off, said in words, with a link to the parent. Turning the parent back on
 * restores the child's own value rather than resetting it.
 */
export function childState(dependency: SettingDependency, parentValue: string): ChildState {
  if (parentValue === 'on') return { enabled: true, reason: null, fix: null }
  return {
    enabled: false,
    reason: { key: 'a16.state.offBecauseParent', params: { parent: dependency.parent } },
    fix: { target: dependency.parent, key: 'a16.state.goToParent' },
  }
}

/**
 * Learning HUB — follow the system value or override it (DPT-006).
 *
 * A setting either follows the operating system's accessibility preference or
 * overrides it, and the row says which in words. Following is the default
 * (rule 1), so a reader who never touches the setting still gets the system
 * behaviour; resetting returns to following, not to a hardcoded value.
 *
 * Owner: SET-003 (`../settings/registry`) declares the setting and its
 * default. The system value arrives from the platform layer as a boolean.
 */
export type SystemSource = 'prefers-reduced-motion' | 'prefers-contrast'

/** Which settings have a system counterpart worth following. */
export const FOLLOWABLE_SETTINGS: Readonly<Record<string, SystemSource>> = {
  'appearance.reduced-motion': 'prefers-reduced-motion',
  'appearance.increased-contrast': 'prefers-contrast',
}

export interface FollowState {
  id: string
  following: boolean
  /** Catalog key for the label: 'following the system' or 'overridden'. */
  labelKey: string
  /** The value that actually applies. */
  effective: boolean
}

export function systemSourceFor(settingId: string): SystemSource | undefined {
  return FOLLOWABLE_SETTINGS[settingId]
}

/**
 * Resolves one setting. `override` is undefined while the setting follows the
 * system, which is what makes "reset to follow" (rule 3) a deletion rather
 * than a value write.
 */
export function resolveFollow(
  settingId: string,
  override: boolean | undefined,
  systemValues: Partial<Record<SystemSource, boolean>>,
  fallback: boolean,
): FollowState {
  const source = FOLLOWABLE_SETTINGS[settingId]
  const system = source ? systemValues[source] : undefined
  const following = override === undefined
  const effective = following ? (system ?? fallback) : override
  return {
    id: settingId,
    following,
    labelKey: following ? 'a11y.follow.on' : 'a11y.follow.off',
    effective,
  }
}

/**
 * A change the reader should be told about (rule 4): the system value moved
 * while the setting was following it. A setting the reader overrode says
 * nothing, because its value did not change.
 */
export function systemChangeNotice(
  settingId: string,
  override: boolean | undefined,
  previous: boolean | undefined,
  next: boolean | undefined,
): string | undefined {
  if (override !== undefined) return undefined
  if (systemSourceFor(settingId) === undefined) return undefined
  if (previous === next) return undefined
  return 'a11y.follow.systemChanged'
}

/**
 * The same resolution for the registry's choice settings, whose value is `system` while the row
 * follows the operating system. `reduce` and `on` override with true, `allow` and `off` with false.
 */
export function resolveFollowChoice(
  settingId: string,
  choice: string,
  systemValues: Partial<Record<SystemSource, boolean>>,
  fallback = false,
): FollowState {
  const override = choice === 'system' ? undefined : choice === 'reduce' || choice === 'on'
  return resolveFollow(settingId, override, systemValues, fallback)
}

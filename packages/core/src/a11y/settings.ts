/**
 * Accessibility settings resolution (spec 16.01 A11-002, A11-004).
 *
 * Each toggle has a stored value, a default and an OS signal it reads, and
 * the resolution order is explicit value, then OS signal, then the product
 * default. An OS signal change applies live without a reload and never
 * overwrites a stored explicit value. Settings survive sign-out on the same
 * device, and only the toggles marked portable travel with the account to
 * another device. A toggle that cannot work on the current platform renders
 * disabled with its reason text, never hidden. Reset to defaults is one
 * action and lists what will change.
 *
 * Pure: the caller supplies the stored values and the OS signals.
 */

export const TOGGLES = ['motion', 'captions', 'contrast', 'textScale', 'srHints'] as const
export type Toggle = (typeof TOGGLES)[number]

export interface ToggleSpec {
  id: Toggle
  /** The product default when neither a stored value nor an OS signal says otherwise. */
  fallback: boolean
  /** Travels with the account to another device. */
  portable: boolean
  /** The OS signal this toggle reads, when the platform has one. */
  signal?: string
  /** Platforms where the toggle cannot work, with the reason shown. */
  unsupported?: Partial<Record<string, string>>
}

export const TOGGLE_SPECS: readonly ToggleSpec[] = [
  { id: 'motion', fallback: true, portable: true, signal: 'prefers-reduced-motion' },
  { id: 'captions', fallback: false, portable: true, signal: 'closed-captions' },
  { id: 'contrast', fallback: false, portable: true, signal: 'prefers-contrast' },
  { id: 'textScale', fallback: false, portable: false, signal: 'text-size' },
  { id: 'srHints', fallback: true, portable: false },
]

export type ResolutionSource = 'explicit' | 'signal' | 'default'

export interface ResolvedToggle {
  id: Toggle
  value: boolean
  source: ResolutionSource
  disabled?: string
}

/** Explicit wins over the OS signal, which wins over the default. */
export function resolveToggle(input: {
  spec: ToggleSpec
  stored?: boolean | null
  signal?: boolean | null
  platform: string
}): ResolvedToggle {
  const disabled = input.spec.unsupported?.[input.platform]
  if (disabled)
    return { id: input.spec.id, value: input.spec.fallback, source: 'default', disabled }
  if (typeof input.stored === 'boolean')
    return { id: input.spec.id, value: input.stored, source: 'explicit' }
  if (typeof input.signal === 'boolean')
    return { id: input.spec.id, value: input.signal, source: 'signal' }
  return { id: input.spec.id, value: input.spec.fallback, source: 'default' }
}

export interface SettingsInput {
  stored: Partial<Record<Toggle, boolean | null>>
  signals: Partial<Record<Toggle, boolean | null>>
  platform: string
}

export function resolveAll(input: SettingsInput): ResolvedToggle[] {
  return TOGGLE_SPECS.map((spec) =>
    resolveToggle({
      spec,
      stored: input.stored[spec.id],
      signal: input.signals[spec.id],
      platform: input.platform,
    }),
  )
}

/**
 * A live OS signal change applies without a reload, but a stored explicit
 * value keeps its value and only its source note changes.
 */
export function applySignalChange(
  input: SettingsInput,
  id: Toggle,
  signal: boolean,
): ResolvedToggle[] {
  const next: SettingsInput = { ...input, signals: { ...input.signals, [id]: signal } }
  return resolveAll(next)
}

/** Only the portable toggles travel with the account. */
export function portableSettings(
  stored: Partial<Record<Toggle, boolean>>,
): Partial<Record<Toggle, boolean>> {
  const out: Partial<Record<Toggle, boolean>> = {}
  for (const spec of TOGGLE_SPECS) {
    const v = stored[spec.id]
    if (spec.portable && typeof v === 'boolean') out[spec.id] = v
  }
  return out
}

export interface ResetPlan {
  changes: { id: Toggle; from: boolean; to: boolean }[]
}

/** Reset is one action, and it lists what will change before it runs. */
export function planReset(input: SettingsInput): ResetPlan {
  const changes: ResetPlan['changes'] = []
  for (const current of resolveAll(input)) {
    const spec = TOGGLE_SPECS.find((s) => s.id === current.id)!
    if (spec.unsupported?.[input.platform]) continue
    if (current.value !== spec.fallback)
      changes.push({ id: current.id, from: current.value, to: spec.fallback })
  }
  return { changes }
}

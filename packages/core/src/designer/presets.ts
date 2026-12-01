/**
 * Widget presets and quick add (spec 06.06 DSG-506).
 *
 * A preset is a widget id plus a config, validated with the same rules as a placement, so adding one
 * never starts a widget unbound. Quick add ranks the widgets this learner actually uses, from counts
 * kept on the device; nothing here reads a recommendation from a server. A preset that points at a
 * source that has since gone adds its widget unbound with a note instead of failing.
 */
import {
  validateBinding,
  type BindableSource,
  type BindingCheck,
  type BindingKind,
} from './binding'

export interface WidgetPreset {
  id: string
  /** The learner's own name for it, in either language. */
  name: string
  widget: string
  config: Record<string, unknown>
}

export interface PresetScope {
  /** Widget ids this build can place. */
  knownWidgets: readonly string[]
  /** Widgets that must carry a binding, with the kinds each accepts. */
  bindingWidgets?: Readonly<Record<string, readonly BindingKind[]>>
  /** Sources that still exist, so a binding can be checked against them. */
  sources?: readonly BindableSource[]
}

export type PresetProblemCode =
  'unknown_widget' | 'missing_name' | 'duplicate_id' | 'binding_required' | 'binding_invalid'

export interface PresetProblem {
  code: PresetProblemCode
  path: string
  message: string
}

export type PresetCheck = { ok: true } | { ok: false; problem: PresetProblem }

/** Rule 1: a preset is validated the same way a placement is, with the field path named. */
export function validatePreset(preset: WidgetPreset, scope: PresetScope): PresetCheck {
  if (!preset.name?.trim()) {
    return {
      ok: false,
      problem: { code: 'missing_name', path: 'name', message: 'Give the preset a name.' },
    }
  }
  if (!scope.knownWidgets.includes(preset.widget)) {
    return {
      ok: false,
      problem: {
        code: 'unknown_widget',
        path: 'widget',
        message: `There is no widget called "${preset.widget}".`,
      },
    }
  }
  const accepts = scope.bindingWidgets?.[preset.widget]
  if (accepts) {
    const binding = preset.config.binding as Parameters<typeof validateBinding>[1]
    const check: BindingCheck = validateBinding({ id: preset.widget, accepts }, binding)
    if (!check.ok) {
      return {
        ok: false,
        problem: {
          code: check.problem.code === 'missing_id' ? 'binding_required' : 'binding_invalid',
          path: check.problem.path,
          message: check.problem.message,
        },
      }
    }
  }
  return { ok: true }
}

/** Rule 1: one preset per id; the second one with the same id is refused, not merged. */
export function registerPresets(
  presets: readonly WidgetPreset[],
  scope: PresetScope,
): { accepted: WidgetPreset[]; refused: Array<{ id: string; problem: PresetProblem }> } {
  const accepted: WidgetPreset[] = []
  const refused: Array<{ id: string; problem: PresetProblem }> = []
  const seen = new Set<string>()
  for (const preset of presets) {
    const check = validatePreset(preset, scope)
    if (!check.ok) {
      refused.push({ id: preset.id, problem: check.problem })
      continue
    }
    if (seen.has(preset.id)) {
      refused.push({
        id: preset.id,
        problem: {
          code: 'duplicate_id',
          path: 'id',
          message: `A preset with the id "${preset.id}" already exists.`,
        },
      })
      continue
    }
    seen.add(preset.id)
    accepted.push(preset)
  }
  return { accepted, refused }
}

export interface UsageCounts {
  /** Widget id to how many times this learner added it, kept on the device (rule 6). */
  counts: Readonly<Record<string, number>>
  /** Widget ids in the order they were last added, most recent first. */
  recent: readonly string[]
}

export const QUICK_ADD_LIMIT = 4
export const RECENT_LIMIT = 4

/**
 * Rules 3 and 4: quick add is the four most used widgets from local counts only, then recent
 * widgets, with no widget appearing twice.
 */
export function catalogHeader(
  usage: UsageCounts,
  knownWidgets: readonly string[],
): { quickAdd: string[]; recent: string[] } {
  const known = new Set(knownWidgets)
  const quickAdd = Object.entries(usage.counts)
    .filter(([widget, count]) => known.has(widget) && count > 0)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, QUICK_ADD_LIMIT)
    .map(([widget]) => widget)
  const taken = new Set(quickAdd)
  const recent: string[] = []
  for (const widget of usage.recent) {
    if (!known.has(widget) || taken.has(widget)) continue
    taken.add(widget)
    recent.push(widget)
    if (recent.length === RECENT_LIMIT) break
  }
  return { quickAdd, recent }
}

/** Rule 6: usage counts are local and the learner can reset them. */
export function resetUsage(): UsageCounts {
  return { counts: {}, recent: [] }
}

export type PresetAdd =
  | { ok: true; widget: string; config: Record<string, unknown>; note: 'source_gone' | null }
  | { ok: false; problem: PresetProblem }

/**
 * Rule 5: adding a preset whose source no longer exists adds the widget unbound with a note, so the
 * learner gets a widget they can point somewhere instead of an error.
 */
export function addFromPreset(preset: WidgetPreset, scope: PresetScope): PresetAdd {
  const check = validatePreset(preset, { ...scope, bindingWidgets: undefined })
  if (!check.ok) return { ok: false, problem: check.problem }
  const binding = preset.config.binding as { id?: string } | undefined
  if (binding?.id && scope.sources) {
    const exists = scope.sources.some((source) => source.id === binding.id)
    if (!exists) {
      const config = { ...preset.config }
      delete config.binding
      return { ok: true, widget: preset.widget, config, note: 'source_gone' }
    }
  }
  return { ok: true, widget: preset.widget, config: { ...preset.config }, note: null }
}

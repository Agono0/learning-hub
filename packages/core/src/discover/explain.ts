/**
 * Learning HUB — per setting explanation (DPT-003).
 *
 * Each row gets one line of effect, the value it started at, and a preview
 * where a preview can be drawn. Effect text is the setting's own catalog key,
 * so this module adds no prose of its own.
 *
 * Owner: SET-003 (`../settings/registry`) declares the default and owns the
 * reset; this module only reads them.
 */
import { resetValue, type SettingDef, type SettingValue } from '../settings/registry'

/** What a row can preview. 'none' means the row shows text only. */
export type PreviewKind = 'none' | 'text' | 'motion' | 'contrast'

const PREVIEW_BY_SETTING: Readonly<Record<string, PreviewKind>> = {
  'appearance.font-scale': 'text',
  'appearance.editor-width': 'text',
  'language.numerals': 'text',
  'appearance.reduced-motion': 'motion',
  'appearance.increased-contrast': 'contrast',
  'appearance.reduced-transparency': 'contrast',
}

export interface SettingExplanation {
  id: string
  /** Catalog key for the one-line effect (rule 1). */
  effectKey: string
  preview: PreviewKind
  /** The declared default, shown beside the current value (rule 3). */
  defaultValue: SettingValue
  atDefault: boolean
}

export function previewFor(def: SettingDef): PreviewKind {
  return PREVIEW_BY_SETTING[def.id] ?? 'none'
}

/** Value equality that also handles the list-valued settings. */
export function sameValue(a: SettingValue, b: SettingValue): boolean {
  const aList = Array.isArray(a)
  const bList = Array.isArray(b)
  if (aList || bList) {
    if (!aList || !bList) return false
    return a.length === b.length && a.every((item, i) => item === b[i])
  }
  return a === b
}

export function explainSetting(def: SettingDef, current: SettingValue): SettingExplanation {
  const defaultValue = resetValue(def)
  return {
    id: def.id,
    effectKey: def.descriptionKey,
    preview: previewFor(def),
    defaultValue,
    atDefault: sameValue(current, defaultValue),
  }
}

/** One row reset to its declared default (rule 4). */
export function resetOne(def: SettingDef): SettingValue {
  return resetValue(def)
}

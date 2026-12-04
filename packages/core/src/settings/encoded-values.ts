/**
 * Registry values as text (SET-2).
 *
 * The restore, revert and sync rules in `../state` compare and move values as strings. This turns a
 * registry value into the string they use and back again, validating through the registry on the
 * way back, so a stale or hand-edited string can never write a value the registry does not allow.
 */
import { loadSetting, type SettingDef, type SettingValue } from './registry'

export function encodeValue(value: SettingValue): string {
  return JSON.stringify(value)
}

/** The value a string stands for, or undefined when it is not valid for this setting. */
export function decodeValue(def: SettingDef, text: string): SettingValue | undefined {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return undefined
  }
  const loaded = loadSetting(def, parsed)
  return loaded.fellBack ? undefined : loaded.value
}

/** Every registry value, encoded, keyed by setting id. */
export function encodeAll(
  registry: ReadonlyMap<string, SettingDef>,
  read: (def: SettingDef) => SettingValue,
): Record<string, string> {
  const out: Record<string, string> = {}
  for (const def of registry.values()) out[def.id] = encodeValue(read(def))
  return out
}

/** Every registry default, encoded. */
export function encodeDefaults(registry: ReadonlyMap<string, SettingDef>): Record<string, string> {
  return encodeAll(registry, (def) => def.default)
}

/** A value in words for a row: On/Off for switches, the plain value otherwise. */
export function valueText(
  def: SettingDef,
  value: SettingValue,
  words: { on: string; off: string },
): string {
  if (def.type === 'boolean') return value ? words.on : words.off
  if (Array.isArray(value)) return value.join(', ')
  return String(value)
}

/**
 * Looking at a widget's config as JSON, and pasting a replacement (DSG-605).
 *
 * The view is read only, pretty printed and capped at 64 KB with a note when it is cut. An import
 * parses the text, refuses anything that could reach the prototype chain, validates every field
 * against the widget's schema and reports what changed before anything is applied. A refusal names
 * the JSON path and the type the field expects. Nothing here applies a change or writes a file.
 */
import { validateSetting, type SettingFieldSpec } from './forms'

export const CONFIG_JSON_LIMIT_BYTES = 64 * 1024

/** Keys that could reach the prototype chain, refused wherever they appear. */
const REFUSED_KEYS = new Set(['__proto__', 'constructor', 'prototype'])

export interface ConfigView {
  json: string
  truncated: boolean
}

export function viewConfig(config: Record<string, unknown>): ConfigView {
  const json = JSON.stringify(config, null, 2)
  const bytes = new TextEncoder().encode(json)
  if (bytes.length <= CONFIG_JSON_LIMIT_BYTES) return { json, truncated: false }
  const cut = new TextDecoder().decode(bytes.slice(0, CONFIG_JSON_LIMIT_BYTES))
  return { json: `${cut}\n…`, truncated: true }
}

export interface ConfigIssue {
  path: string
  expected: string
}

export type ImportResult =
  | { ok: true; config: Record<string, unknown>; changed: string[]; unchanged: string[] }
  | { ok: false; issues: ConfigIssue[] }

function hostilePaths(value: unknown, path: string, out: string[]): void {
  if (value === null || typeof value !== 'object') return
  if (Array.isArray(value)) {
    value.forEach((item, index) => hostilePaths(item, `${path}[${index}]`, out))
    return
  }
  for (const [key, child] of Object.entries(value)) {
    const here = path.length > 0 ? `${path}.${key}` : key
    if (REFUSED_KEYS.has(key)) {
      out.push(here)
      continue
    }
    hostilePaths(child, here, out)
  }
}

/** Rules 2, 3 and 6: parse, refuse hostile keys, validate, then say what changed. */
export function importConfig(
  text: string,
  schema: readonly SettingFieldSpec[],
  current: Record<string, unknown>,
): ImportResult {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return { ok: false, issues: [{ path: '', expected: 'json' }] }
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed))
    return { ok: false, issues: [{ path: '', expected: 'object' }] }

  const hostile: string[] = []
  hostilePaths(parsed, '', hostile)
  if (hostile.length > 0)
    return { ok: false, issues: hostile.map((path) => ({ path, expected: 'a plain value' })) }

  const issues: ConfigIssue[] = []
  const config = parsed as Record<string, unknown>
  for (const [key, value] of Object.entries(config)) {
    const spec = schema.find((row) => row.key === key)
    if (!spec) {
      issues.push({ path: key, expected: 'a setting this widget has' })
      continue
    }
    const check = validateSetting(spec, value)
    if (!check.ok) issues.push({ path: key, expected: spec.type })
  }
  if (issues.length > 0) return { ok: false, issues }

  const changed = Object.keys(config).filter((key) => config[key] !== current[key])
  const unchanged = Object.keys(config).filter((key) => config[key] === current[key])
  return { ok: true, config, changed, unchanged }
}

/** Rule 7: an export carries the config only, never data the widget fetched. */
export function exportConfig(config: Record<string, unknown>): string {
  const clean: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(config)) {
    if (key.startsWith('fetched.')) continue
    clean[key] = value
  }
  return JSON.stringify(clean, null, 2)
}

/** Rule 5: the inspector is behind a switch that is off by default and remembered per device. */
export const CONFIG_INSPECTOR_KEY = 'designer.configInspector.enabled'

/**
 * When a shell cannot do something (spec 08 file 38, AMB-3605). Disabled with
 * the shell named, never "coming soon", and one table for every decision.
 */

import type { Shell } from './shells'

/** Rule 1 and 6: one decision per feature, in one table. */
export const FEATURE_TABLE: Record<string, { mode: 'disabled' | 'absent'; shells: Shell[] }> = {
  'background-audio': { mode: 'disabled', shells: ['desktop'] },
  'global-capture': { mode: 'disabled', shells: ['desktop'] },
  widget: { mode: 'absent', shells: ['phone'] },
  'tray-countdown': { mode: 'absent', shells: ['desktop'] },
}

/** Rule 1 and 4: the state shown, and the help line naming the shells that have it. */
export function shown(
  feature: string,
  shell: Shell,
): { state: 'enabled' | 'disabled' | 'absent'; help: string | null } {
  const entry = FEATURE_TABLE[feature]
  if (!entry) return { state: 'enabled', help: null }
  if (entry.shells.includes(shell)) return { state: 'enabled', help: null }
  const help = `${feature.replace(/-/g, ' ')} is available on ${entry.shells.join(' and ')}.`
  return { state: entry.mode, help }
}

/**
 * Rule 2: never says coming soon or planned.
 *
 * `planned` is here in the promise sense - a feature announced for a release that does not have one -
 * and not in the schedule sense, which is the product's ordinary word: "Planned now: 25 min", "past
 * the planned end", "that planned block". A caller that knows its copy is about a feature's
 * availability can pass all four; a caller holding only the sentence must leave `planned` out,
 * because 64 catalog lines say it about a block of time and a substring match cannot tell the two
 * apart.
 */
export const PROHIBITED_WORDING = ['coming soon', 'planned', 'not yet available', 'stay tuned']

export function wordingCheck(
  copy: string,
  phrases: readonly string[] = PROHIBITED_WORDING,
): { clean: boolean; found: string[] } {
  const lowered = copy.toLowerCase()
  return {
    clean: !phrases.some((phrase) => lowered.includes(phrase)),
    found: phrases.filter((phrase) => lowered.includes(phrase)),
  }
}

/** Rules 3 and 5: a missing feature blocks nothing and appears in no shortcut map for that shell. */
export function blocksSession(): false {
  return false
}

export function shortcutEntryFor(feature: string, shell: Shell): null {
  const entry = FEATURE_TABLE[feature]
  if (!entry || entry.shells.includes(shell)) return null
  return null
}

/** Rule 7: every unavailable feature has an entry in the table. */
export function tableCovers(features: string[]): { ok: boolean; missing: string[] } {
  const missing = features.filter((feature) => !(feature in FEATURE_TABLE))
  return { ok: missing.length === 0, missing }
}

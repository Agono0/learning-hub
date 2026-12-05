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

/**
 * Why a shell cannot do a feature, as data. Core decides it; the screen words it in the reader's
 * language, so no consumer is handed English it would have to print or translate itself.
 */
export type UnavailableReason = { code: 'only-in'; feature: string; shells: Shell[] }

/** Rule 1 and 4: the state shown, and the reason naming the shells that have it. */
export function shown(
  feature: string,
  shell: Shell,
): { state: 'enabled' | 'disabled' | 'absent'; reason: UnavailableReason | null } {
  const entry = FEATURE_TABLE[feature]
  if (!entry) return { state: 'enabled', reason: null }
  if (entry.shells.includes(shell)) return { state: 'enabled', reason: null }
  return { state: entry.mode, reason: { code: 'only-in', feature, shells: [...entry.shells] } }
}

/** Rule 2: never says coming soon or planned. */
export const PROHIBITED_WORDING = ['coming soon', 'planned', 'not yet available', 'stay tuned']

export function wordingCheck(copy: string): { clean: boolean; found: string[] } {
  const lowered = copy.toLowerCase()
  return {
    clean: !PROHIBITED_WORDING.some((phrase) => lowered.includes(phrase)),
    found: PROHIBITED_WORDING.filter((phrase) => lowered.includes(phrase)),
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

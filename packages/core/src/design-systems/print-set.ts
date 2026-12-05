/**
 * A design's print set (MKT-600 rules 2 to 7): the six print roles, computed from the
 * design's own light-mode tokens and stored on the document at install.
 *
 * Computed here rather than at print time on purpose. `derivePrintSet` darkens every
 * text role until it reaches the print minimum, so a set derived at print time would
 * clear the print check by construction and the check could never fail. Stored once,
 * the set is a value a later reader can disagree with.
 */
import { derivePrintSet, type PrintSet } from '../design-tokens/print'
import { deriveTokens } from './derive'
import type { DesignSystem } from './schema'

/**
 * The screen token each print role derives from, in this app's token names. The order
 * inside `derivePrintSet` is its own; these are the sources it is handed.
 */
const SCREEN_TOKEN_NAMES = {
  text: '--text-strong',
  muted: '--text-secondary',
  rule: '--hub-border',
  accent: '--ac-strong',
  surface: '--hub-bg',
  'code-bg': '--n-100',
} as const

/** The light-mode tokens a print set derives from, keyed as `derivePrintSet` reads them. */
export function designScreenTokens(doc: DesignSystem): Record<string, string> {
  const tokens = deriveTokens(doc, 'light')
  const screen: Record<string, string> = {}
  for (const [role, name] of Object.entries(SCREEN_TOKEN_NAMES)) {
    const value = tokens[name]
    if (typeof value === 'string' && value.length > 0) screen[role] = value
  }
  return screen
}

/** The print set a design carries, derived from its own tokens. */
export function printSetForDesign(doc: DesignSystem): PrintSet {
  return derivePrintSet(designScreenTokens(doc)).print
}

/**
 * The document as it is stored: the author's document plus the print set computed at
 * install. `version` is carried by the caller so an edit bumps it and a create starts at 1.
 */
export function withPrintSet(doc: DesignSystem, version: number): DesignSystem {
  return { ...doc, print: printSetForDesign(doc), printVersion: version }
}

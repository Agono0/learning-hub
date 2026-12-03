/**
 * Deck presets: a named set of deck options a deck can point at (spec 10.101 RSD-001, DKC-002).
 *
 * A deck either carries its own values (detached) or points at a preset. Pointing is the whole
 * mechanism: a deck that follows a preset follows later edits to it, because a reset that left a
 * frozen copy would quietly re-create the problem it solved. Nothing here reads a database or a
 * clock; the diff is computed from two option records so the confirm can name every differing value
 * before anything changes.
 */
import { DEFAULT_DECK_OPTIONS, type DeckOptions } from './index'

export interface DeckPreset {
  id: number
  name: string
  options: DeckOptions
  isDefault: boolean
}

/** One settings value that differs from the preset, named with both sides for the confirm. */
export interface DeckSettingChange {
  key: keyof DeckOptions
  current: DeckOptions[keyof DeckOptions]
  next: DeckOptions[keyof DeckOptions]
}

/** The order the confirm lists values in, so the sheet reads the same on every device. */
export const DECK_SETTING_ORDER: (keyof DeckOptions)[] = [
  'maxReviewsPerDay',
  'maxIntervalDays',
  'newCardsIgnoreReviewCap',
  'newCardOrder',
  'siblingHoldDays',
  'easyWeekdays',
]

/**
 * Every value that differs between the deck's current settings and the preset it would re-point at
 * (RSD-001.2). A key that matches is not listed: the confirm names changes, not the whole record.
 */
export function diffAgainstPreset(current: DeckOptions, preset: DeckOptions): DeckSettingChange[] {
  const changes: DeckSettingChange[] = []
  for (const key of DECK_SETTING_ORDER) {
    if (current[key] !== preset[key]) {
      changes.push({ key, current: current[key], next: preset[key] })
    }
  }
  return changes
}

export interface ResetDecision {
  /** True when the deck already matches the preset, so the action says nothing is wrong. */
  changesNothing: boolean
  changes: DeckSettingChange[]
}

/**
 * What "reset to defaults" would do: re-point the deck at the default preset and name every value
 * that differs first (RSD-001.1, RSD-001.6). Settings only: no card's scheduling state is touched.
 */
export function resetDecision(current: DeckOptions, preset: DeckOptions): ResetDecision {
  const changes = diffAgainstPreset(current, preset)
  return { changesNothing: changes.length === 0, changes }
}

/** The preset a deck follows, or the default record when the deck is detached. */
export function effectiveOptions(
  deckOptions: DeckOptions,
  preset: DeckOptions | null | undefined,
): DeckOptions {
  return preset ?? deckOptions ?? DEFAULT_DECK_OPTIONS
}

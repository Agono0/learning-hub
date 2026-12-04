/**
 * Per-block direction (spec 02.05 BLK-108).
 *
 * A block's direction is derived from the first strong directional character,
 * not from the interface language. An empty block takes the page default,
 * which follows the page language. A per-block override (auto, ltr, rtl)
 * stored in props wins over derivation. The editor never inserts invisible
 * control characters into stored text, so a Markdown export carries no
 * direction marks and an import re-derives them. Alignment follows direction,
 * and a right-to-left block puts its list markers on the right.
 *
 * Pure: no DOM, no storage.
 */

import { firstStrongDirection, type BlockDirection } from '../editor/direction'

export type Direction = 'ltr' | 'rtl'
export type DirectionSetting = BlockDirection

/**
 * The first strong character decides, which is Unicode bidi rule P2. There is one implementation of
 * this rule for the editor, `editor/direction.ts` (it is also what the stored block direction of
 * migration 483 and the shared-editing modules read); this is its name in the block model.
 */
export function directionOfText(text: string): Direction | null {
  return firstStrongDirection(text)
}

/** The page default follows the page language setting. */
export function pageDirection(language: string): Direction {
  return /^(ar|he|fa|ur|ps|sd|ug|yi|dv)\b/i.test(language.trim()) ? 'rtl' : 'ltr'
}

/** An override wins; otherwise the text decides; an empty block takes the page default. */
export function resolveDirection(input: {
  text: string
  setting?: DirectionSetting
  pageLanguage: string
}): { direction: Direction; source: 'override' | 'text' | 'page' } {
  const setting = input.setting ?? 'auto'
  if (setting !== 'auto') return { direction: setting, source: 'override' }
  const fromText = directionOfText(input.text)
  if (fromText) return { direction: fromText, source: 'text' }
  return { direction: pageDirection(input.pageLanguage), source: 'page' }
}

/** Alignment follows direction, and a list marker sits on the side the text starts. */
export function blockStyle(direction: Direction): {
  textAlign: 'left' | 'right'
  listMarkerSide: 'left' | 'right'
} {
  return direction === 'rtl'
    ? { textAlign: 'right', listMarkerSide: 'right' }
    : { textAlign: 'left', listMarkerSide: 'left' }
}

const CONTROLS = /[\u200e\u200f\u202a-\u202e\u2066-\u2069]/

/** Stored text never carries direction controls; the check exists so a paste can strip them. */
export function stripDirectionControls(text: string): string {
  return text.replace(new RegExp(CONTROLS.source, 'g'), '')
}

export function hasDirectionControls(text: string): boolean {
  return CONTROLS.test(text)
}

/** Markdown export writes no direction marks: the text goes out as it is. */
export function exportMarkdown(text: string): string {
  return stripDirectionControls(text)
}

/**
 * Mixed direction input in the capture box (spec 17.02, QCP-006).
 *
 * The field direction comes from the first strong character, not from the keyboard or the
 * interface language (rule 1). A pasted mixed block keeps each run's direction (rule 2), the save
 * reads the text in logical order so an Arabic paragraph is stored once (rule 3), and a URL inside
 * Arabic text stays an isolated left to right run (rule 4). The direction can be overridden for a
 * note (UI line), and the stored text is compared byte for byte in the fixtures (rule 5).
 *
 * Pure string work, so the rule is the same in the web box, the extension and native.
 */

import { firstStrongDirection as editorFirstStrongDirection } from '../editor/direction'

export type Direction = 'ltr' | 'rtl'

const RTL_RANGES: readonly [number, number][] = [
  [0x0590, 0x05ff],
  [0x0600, 0x06ff],
  [0x0700, 0x074f],
  [0x0750, 0x077f],
  [0x08a0, 0x08ff],
  [0xfb50, 0xfdff],
  [0xfe70, 0xfeff],
]

const LTR_RANGES: readonly [number, number][] = [
  [0x0041, 0x005a],
  [0x0061, 0x007a],
  [0x00c0, 0x024f],
  [0x0370, 0x03ff],
  [0x0400, 0x04ff],
  [0x0900, 0x097f],
  [0x4e00, 0x9fff],
]

const inRanges = (code: number, ranges: readonly [number, number][]): boolean =>
  ranges.some(([low, high]) => code >= low && code <= high)

/**
 * QCP-006 rule 1: the first strong character decides, and digits and punctuation do not. The one
 * canonical first-strong rule lives in `editor/direction` (section 6, PAGE-1) so capture and the
 * block editor can never disagree about a line's direction.
 */
export function firstStrongDirection(text: string): Direction | null {
  return editorFirstStrongDirection(text)
}

/** QCP-006 rule 1: with no strong character the field follows the interface, never the keyboard. */
export function fieldDirection(text: string, interfaceDirection: Direction): Direction {
  return firstStrongDirection(text) ?? interfaceDirection
}

/** QCP-006 rule 4: a URL inside other text is isolated as a left to right run. */
const URL_PATTERN = /(https?:\/\/\S+|www\.\S+)/g

export function isolateUrls(text: string): string {
  return text.replace(URL_PATTERN, (url) => '\u2066' + url + '\u2069')
}

export interface MixedRun {
  text: string
  direction: Direction | null
}

/** QCP-006 rule 2: a mixed paste keeps each run's own direction. */
export function runsOf(text: string): readonly MixedRun[] {
  const runs: MixedRun[] = []
  let current = ''
  let currentDirection: Direction | null = null
  for (const char of text) {
    const code = char.codePointAt(0) ?? 0
    const direction: Direction | null = inRanges(code, RTL_RANGES)
      ? 'rtl'
      : inRanges(code, LTR_RANGES)
        ? 'ltr'
        : null
    if (direction !== null && currentDirection !== null && direction !== currentDirection) {
      runs.push({ text: current, direction: currentDirection })
      current = ''
    }
    current += char
    if (direction !== null) currentDirection = direction
  }
  if (current !== '') runs.push({ text: current, direction: currentDirection })
  return runs
}

/** QCP-006 rule 3: the stored text is the logical order, unchanged, so a paragraph is saved once. */
export function storedText(text: string): string {
  return text
}

/** QCP-006 rule 5: a per note override wins over the detected direction. */
export function overriddenDirection(
  detected: Direction,
  override: Direction | null,
): { direction: Direction; overridden: boolean } {
  return override === null
    ? { direction: detected, overridden: false }
    : { direction: override, overridden: true }
}

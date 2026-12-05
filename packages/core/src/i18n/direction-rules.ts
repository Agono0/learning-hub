/**
 * Learning HUB: pure rules for direction, icons, numerals and shortcuts.
 * Mixed-direction text (LAN-003), icon mirroring (LAN-004), shortcuts that
 * follow physical keys (LAN-005) and the numeral system choice (LAN-006).
 * Display rules only: nothing here changes stored data.
 */
import { isolate, isolateNumberRuns } from './isolate'
import { westernDigit } from './arabic-text'
import type { NumberingSystem } from './format-options'

export type TextDirection = 'ltr' | 'rtl'

const RTL_RANGES: [number, number][] = [
  [0x0590, 0x08ff],
  [0xfb1d, 0xfdff],
  [0xfe70, 0xfefc],
]

function isStrongRtl(code: number): boolean {
  return (
    RTL_RANGES.some(([lo, hi]) => code >= lo && code <= hi) &&
    !(code >= 0x0660 && code <= 0x0669) &&
    !(code >= 0x06f0 && code <= 0x06f9) &&
    !(code >= 0x064b && code <= 0x065f)
  )
}

function isStrongLtr(ch: string): boolean {
  return /[A-Za-z\u00c0-\u024f\u0370-\u058f]/.test(ch)
}

/**
 * Direction of the first strongly directional letter, the rule `dir="auto"`
 * uses (LAN-003 rule 1). Digits, punctuation and spaces are weak and skipped.
 * Text with no strong letter takes `fallback`.
 */
export function autoDirection(text: string, fallback: TextDirection = 'ltr'): TextDirection {
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0
    if (isStrongRtl(code)) return 'rtl'
    if (isStrongLtr(ch)) return 'ltr'
  }
  return fallback
}

export type BlockDirection = 'auto' | 'ltr' | 'rtl'

/** The `dir` attribute for a block: a forced choice wins, else `auto` (rule 1). */
export function blockDirAttribute(forced: unknown): BlockDirection {
  return forced === 'ltr' || forced === 'rtl' ? forced : 'auto'
}

/**
 * Fills `{name}` slots with user values wrapped in isolates so numbers and
 * names keep their own order and do not pull in the neighbouring words
 * (LAN-003 rule 2). Unknown slots stay as written.
 */
export function interpolateIsolated(
  template: string,
  params: Record<string, string | number>,
): string {
  const has = (name: string): boolean => Object.prototype.hasOwnProperty.call(params, name)
  const folded = isolateNumberRuns(template, (name) =>
    has(name) ? String(params[name]) : undefined,
  )
  return folded.replace(/\{(\w+)\}/g, (whole, name: string) =>
    Object.prototype.hasOwnProperty.call(params, name) ? isolate(String(params[name])) : whole,
  )
}

/** True when the run is only digits and the weak joiners numbers use. Numbers run left to right (rule 4). */
export function isNumberRun(text: string): boolean {
  return text.length > 0 && /^[0-9\u0660-\u0669\u06f0-\u06f9.,\u066b\u066c:+\-%\u2212]+$/.test(text)
}

/** Direction a number takes inside any text: always left to right (LAN-003 rule 4). */
export function numberRunDirection(_surrounding: TextDirection): TextDirection {
  return 'ltr'
}

export type IconMirror = 'mirror' | 'keep'

/**
 * The mirror flag of every icon in the shared set (LAN-004 rule 1). Directional
 * icons mirror in right-to-left. Symmetric icons and icons of real asymmetric
 * objects do not (rule 3). A number inside an icon never mirrors (rule 4).
 */
export const ICON_MIRROR: Readonly<Record<string, IconMirror>> = {
  back: 'mirror',
  forward: 'mirror',
  'chevron-left': 'mirror',
  'chevron-right': 'mirror',
  'arrow-left': 'mirror',
  'arrow-right': 'mirror',
  undo: 'mirror',
  redo: 'mirror',
  'progress-bar': 'mirror',
  'skip-back': 'mirror',
  'skip-forward': 'mirror',
  indent: 'mirror',
  outdent: 'mirror',
  'list-bullets': 'mirror',
  'sidebar-left': 'mirror',
  'sidebar-right': 'mirror',
  play: 'keep',
  pause: 'keep',
  clock: 'keep',
  check: 'keep',
  star: 'keep',
  plus: 'keep',
  close: 'keep',
  search: 'keep',
  settings: 'keep',
  home: 'keep',
  heart: 'keep',
  calendar: 'keep',
  'hand-writing': 'keep',
  'step-badge': 'keep',
  'volume-up': 'keep',
  mic: 'keep',
}

/** True when the icon is drawn mirrored in this direction. An unflagged icon never mirrors. */
export function iconMirrors(name: string, direction: TextDirection): boolean {
  return direction === 'rtl' && ICON_MIRROR[name] === 'mirror'
}

/** Icon names with no flag: the build test fails on any of them (rule 1). */
export function unflaggedIcons(names: readonly string[]): string[] {
  return names.filter((name) => ICON_MIRROR[name] === undefined)
}

/** The CSS transform an icon component applies. Never a hand-rotated copy (rule 2). */
export function iconTransform(name: string, direction: TextDirection): string | undefined {
  return iconMirrors(name, direction) ? 'scaleX(-1)' : undefined
}

export interface KeyEventLike {
  code: string
  key?: string
  isComposing?: boolean
  ctrlKey?: boolean
  metaKey?: boolean
  altKey?: boolean
}

/**
 * True when the event is the shortcut. Shortcuts bind to the physical key
 * `code`, so an Arabic layout that changes `key` does not break them (LAN-005
 * rule 1). A bare key with no modifier is ignored while an input method is
 * composing (rule 3).
 */
export function shortcutMatches(
  event: KeyEventLike,
  binding: { code: string; modifier?: boolean },
): boolean {
  if (event.code !== binding.code) return false
  const hasModifier = Boolean(event.ctrlKey || event.metaKey || event.altKey)
  if (binding.modifier === true && !hasModifier) return false
  if (event.isComposing === true && !hasModifier) return false
  return true
}

const ARABIC_INDIC_ZERO = 0x0660
const ARABIC_DECIMAL = '\u066b'
const ARABIC_GROUP = '\u066c'

/**
 * The numeral system a locale starts with when the user has not chosen
 * (LAN-006 rule 1): ar-EG and ar-SA use Arabic-Indic digits, bare `ar` and every other
 * locale use Western digits. [unverified for other Arabic countries.]
 */
export function localeDefaultNumerals(locale: string): NumberingSystem {
  const tag = locale.replace('_', '-').toLowerCase()
  return tag === 'ar-eg' || tag === 'ar-sa' ? 'arab' : 'latn'
}

/**
 * Renders digits in the chosen system, at render time only (rule 4). Western
 * digits become Arabic-Indic for `arab`; a decimal point becomes the Arabic
 * decimal separator between digits. The input is never altered.
 */
export function toDisplayNumerals(text: string, system: NumberingSystem): string {
  if (system === 'latn') return text
  return text
    .replace(/[0-9]/g, (d) => String.fromCharCode(ARABIC_INDIC_ZERO + Number(d)))
    .replace(/(?<=[\u0660-\u0669])\.(?=[\u0660-\u0669])/g, ARABIC_DECIMAL)
}

/** Western digits for any digit family, for storing and comparing (rule 2). */
export function toWesternNumerals(text: string): string {
  let out = ''
  for (const ch of text) out += westernDigit(ch) ?? ch
  return out
}

/**
 * Parses a typed number in either digit family, with the Arabic decimal and
 * group separators and a true minus sign. Returns null for anything that is
 * not a plain number (LAN-006 rule 2).
 */
export function parseTypedNumber(input: string): number | null {
  const text = toWesternNumerals(input.trim())
    .replace(new RegExp(ARABIC_DECIMAL, 'g'), '.')
    .replace(new RegExp(ARABIC_GROUP, 'g'), ',')
    .replace(/\u2212/g, '-')
    .replace(/[\u200e\u200f\u061c]/g, '')
  if (!/^-?(\d+|\d{1,3}(,\d{3})+)(\.\d+)?$/.test(text)) return null
  return Number(text.replace(/,/g, ''))
}

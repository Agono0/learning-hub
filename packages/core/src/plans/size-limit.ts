/**
 * One unit for every size limit, and the room left before the cap (PSL-001, spec 15.111).
 *
 * The unit is characters of text (code points, so an emoji or a combining-free Arabic letter counts once)
 * plus a stated allowance per image. The limit table, the editor indicator and the refusal message all use
 * this module, so no surface speaks bytes while another speaks characters. The cap itself comes from the
 * entitlement table, never from here (rule 3). Pure functions; the editor and the write path call them.
 */

export const SIZE_UNIT = 'characters'

/** What one image counts for, in characters (rule 1's "stated per-image allowance"). */
export const IMAGE_ALLOWANCE_CHARS = 2000

/** The indicator shows once usage reaches this share of the cap (rule 2: hidden below nine tenths). */
export const INDICATOR_FROM = 0.9

export interface SizedContent {
  text: string
  images?: number
}

export function sizeOf(content: SizedContent): number {
  return (
    [...content.text].length + Math.max(0, Math.trunc(content.images ?? 0)) * IMAGE_ALLOWANCE_CHARS
  )
}

export interface RoomIndicator {
  visible: boolean
  atCap: boolean
  overCap: boolean
  /** Characters still free; 0 at or over the cap. */
  remaining: number
  unit: typeof SIZE_UNIT
}

export function roomIndicator(used: number, cap: number): RoomIndicator {
  if (!(cap > 0)) throw new RangeError('a size cap must be positive')
  return {
    visible: used >= cap * INDICATOR_FROM,
    atCap: used >= cap,
    overCap: used > cap,
    remaining: Math.max(0, cap - used),
    unit: SIZE_UNIT,
  }
}

export interface InputDecision {
  /** The text to insert: all of it when it fits, the part that fits when pasted over the cap. */
  accepted: string
  /** Code-point index in the pasted text where it was cut, or null when nothing was cut (rule 4). */
  cutAt: number | null
  /** True when nothing at all could be added because the page is already at the cap. */
  refused: boolean
}

/**
 * Admit typed or pasted text into a page (rules 2 and 4). Input is accepted up to the cap and the cut point
 * is returned so the editor can mark it; text already typed is never touched.
 */
export function admitInput(current: SizedContent, insert: string, cap: number): InputDecision {
  const room = Math.max(0, cap - sizeOf(current))
  const points = [...insert]
  if (points.length <= room) return { accepted: insert, cutAt: null, refused: false }
  return {
    accepted: points.slice(0, room).join(''),
    cutAt: room,
    refused: room === 0 && points.length > 0,
  }
}

/**
 * Whether a save is allowed (rule 5, and the grandfathering rule of file 10). A page within the cap saves.
 * A page already over a lowered cap stays readable and can be edited down: it saves while the new size is
 * no larger than the size it was loaded with, and is never truncated.
 */
export function canSave(input: { size: number; cap: number; loadedSize: number }): boolean {
  if (input.size <= input.cap) return true
  return input.size <= input.loadedSize
}

/** The refusal text, in the one unit, with the numbers in the reader's locale digits. */
export function sizeRefusalMessage(used: number, cap: number, locale = 'en'): string {
  const nf = new Intl.NumberFormat(locale)
  return `This page is ${nf.format(used)} ${SIZE_UNIT}; the limit is ${nf.format(cap)} ${SIZE_UNIT}.`
}

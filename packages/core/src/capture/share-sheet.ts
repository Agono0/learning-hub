/**
 * The share sheet itself (spec 17.03, SHR-002).
 *
 * One screen, one primary button, one optional second step. Everything the sheet decides is a pure
 * function of the payload and what the person tapped, so the native sheet and the web fallback at
 * `/share` answer the same way and a test can drive both.
 */

import type { ShareItem } from './share-payload'

export type SheetTap = 'save' | 'choose-destination' | 'dismiss'

export interface SheetResult {
  kind: 'save-to-inbox' | 'open-picker' | 'dismiss'
  /** The payload survives the step (SHR-002 rule 2) or the sheet drops it. */
  keepsPayload: boolean
  dismisses: boolean
}

/**
 * What a tap does. Saving dismisses the sheet; choosing a destination keeps the payload and stays
 * on the same screen, so the picker opens over it instead of replacing it.
 */
export function sheetAction(tap: SheetTap): SheetResult {
  if (tap === 'save') return { kind: 'save-to-inbox', keepsPayload: false, dismisses: true }
  if (tap === 'choose-destination')
    return { kind: 'open-picker', keepsPayload: true, dismisses: false }
  return { kind: 'dismiss', keepsPayload: false, dismisses: true }
}

/**
 * A destination remembered for this source app is offered as a chip and never applied on its own
 * (SHR-002 rule 3), because a share from the same app twice is not a decision about the third.
 */
export function rememberedChip(
  remembered: string | null,
  picked: string | null,
): { offered: boolean; applied: boolean; value: string | null } {
  const value = remembered !== null && remembered.trim().length > 0 ? remembered : null
  return { offered: value !== null && picked === null, applied: false, value }
}

/**
 * How far the save button has to rise so the keyboard never covers it (SHR-002 rule 5). The sheet
 * keeps the button above the keyboard with a 12 px gap; nothing else moves.
 */
export function saveButtonPosition(
  sheetHeight: number,
  buttonBottom: number,
  keyboardInset: number,
): { covered: boolean; raisedBy: number } {
  const limit = sheetHeight - keyboardInset - 12
  if (buttonBottom <= limit) return { covered: false, raisedBy: 0 }
  return { covered: true, raisedBy: buttonBottom - limit }
}

/** The single line describing what will be saved, from the item the intake already built. */
export function previewLine(item: ShareItem): { kind: ShareItem['kind']; detail: string } {
  const detail = item.kind === 'link' ? item.body.replace(/^https?:\/\//i, '') : item.body
  return { kind: item.kind, detail }
}

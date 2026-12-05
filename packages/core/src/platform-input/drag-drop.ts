/**
 * @file drag-drop.ts
 * @description Drag and drop rules (spec 25, PLAT-174).
 *
 * Pure, no I/O. Desktop accepts files dragged onto the window; web accepts drops on designated
 * zones only, with a visible drop affordance (rule 1). Unsupported types show a named error
 * listing accepted types (rule 2). Oversized drops are rejected before upload with the limit
 * named (rule 3). Dragging out exports standard formats (rule 4).
 */

export type DropSurface = 'desktop-window' | 'web-drop-zone' | 'web-elsewhere'

/** Whether a surface accepts a drop at all (PLAT-174 rule 1). */
export function dropAccepted(surface: DropSurface): boolean {
  return surface !== 'web-elsewhere'
}

export interface DropValidation {
  ok: boolean
  error?:
    | { kind: 'unsupported-type'; acceptedTypes: readonly string[] }
    | { kind: 'too-large'; limitBytes: number }
}

/**
 * Validate a drop before any upload starts (PLAT-174 rules 2 and 3). The error names the
 * accepted types or the limit.
 */
export function validateDrop(
  item: { type: string; sizeBytes: number },
  acceptedTypes: readonly string[],
  limitBytes: number,
): DropValidation {
  if (!acceptedTypes.includes(item.type)) {
    return { ok: false, error: { kind: 'unsupported-type', acceptedTypes } }
  }
  if (item.sizeBytes > limitBytes) {
    return { ok: false, error: { kind: 'too-large', limitBytes } }
  }
  return { ok: true }
}

/** What dragging content out of the app produces (PLAT-174 rule 4). */
export type DragOutFormat = 'plain-text' | 'file'

export function dragOutFormat(content: { kind: 'text' | 'file' }): DragOutFormat {
  return content.kind === 'text' ? 'plain-text' : 'file'
}

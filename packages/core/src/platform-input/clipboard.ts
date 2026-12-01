/**
 * @file clipboard.ts
 * @description Clipboard rules (spec 25, PLAT-173, PLAT-559).
 *
 * Pure, no I/O. Copying a code or link writes plain text only unless the target accepts rich
 * text (PLAT-173 rule 1). Denied clipboard access falls back to a selection prompt, never a
 * silent failure (rule 2, PLAT-559 rule 4). Paste sanitizes markup in every plain-text field
 * (rule 4).
 */

/** Clipboard payload cap; larger payloads truncate with a notice (PLAT-559 rule 1, proposal). */
export const CLIPBOARD_TRUNCATE_BYTES = 10 * 1024 * 1024

/** What a copy writes to the clipboard (PLAT-173 rule 1). */
export type ClipboardWrite =
  { format: 'plain-text'; text: string } | { format: 'rich'; html: string; text: string }

export function planCopy(text: string, targetAcceptsRich: boolean, html?: string): ClipboardWrite {
  if (targetAcceptsRich && typeof html === 'string') return { format: 'rich', html, text }
  return { format: 'plain-text', text }
}

/** Whether a copy of a sensitive value marks the clipboard entry sensitive (PLAT-173 rule 3). */
export function marksSensitive(kind: 'recovery-code' | 'pairing-code' | 'ordinary'): boolean {
  return kind !== 'ordinary'
}

/** What a denied web clipboard write degrades to (PLAT-173 rule 2). */
export type ClipboardFallback = 'selection-prompt' | 'manual-paste'

export function deniedClipboardFallback(operation: 'write' | 'read'): ClipboardFallback {
  return operation === 'write' ? 'selection-prompt' : 'manual-paste'
}

/**
 * Sanitize pasted markup for a plain-text field (PLAT-173 rule 4): strip every tag, keep the
 * text. Rich fields paste with format fidelity per the editor rules (PLAT-559 rule 2).
 */
export function sanitizePlainPaste(markup: string): string {
  return markup
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]*>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
}

export interface TruncateResult {
  text: string
  truncated: boolean
}

/** Truncate an oversized payload with a notice instead of failing (PLAT-559 rule 1). */
export function truncateClipboardPayload(
  text: string,
  limitBytes = CLIPBOARD_TRUNCATE_BYTES,
): TruncateResult {
  const bytes = new TextEncoder().encode(text)
  if (bytes.length <= limitBytes) return { text, truncated: false }
  let end = limitBytes
  while (end > 0 && (bytes[end] & 0xc0) === 0x80) end--
  return { text: new TextDecoder().decode(bytes.slice(0, end)), truncated: true }
}

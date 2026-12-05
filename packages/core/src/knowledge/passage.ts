/**
 * Passage links: a link to a range of text inside a note (spec 05 KNW-650). Pure, so the selection
 * menu, the copy action and a test build the same link.
 *
 * Rules, all from KNW-650:
 *   - a passage link holds the note id, the block id and the text range;
 *   - text over 500 characters is refused;
 *   - the block id is made on demand when the selection has none;
 *   - copying gives a wiki form and a URL;
 *   - reading a passage needs read access only;
 *   - a selection that spans blocks is refused;
 *   - an empty selection is refused.
 *
 * Nothing is stored: the whole passage lives in the link itself.
 */

export const PASSAGE_TEXT_MAX = 500

export interface Selection {
  noteId: string
  /** The block the selection sits in; null means the menu has not resolved one yet. */
  blockId: string | null
  /** Offsets in the note, start before end. */
  start: number
  end: number
  /** The selected text as it reads. */
  text: string
  /** True when the selection starts in one block and ends in another. */
  spansBlocks: boolean
}

export type PassageRefusal = 'empty' | 'cross-block' | 'too-long' | 'no-note'

export interface Passage {
  noteId: string
  blockId: string
  start: number
  end: number
  text: string
}

export interface PassageResult {
  ok: boolean
  passage: Passage | null
  reason: PassageRefusal | null
}

/** A stable block id from the note and the range, so the same passage keeps the same id. */
export function blockIdFor(noteId: string, start: number, end: number): string {
  let hash = 0x811c9dc5
  const seed = `${noteId}:${start}:${end}`
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return `p-${hash.toString(16).padStart(8, '0')}`
}

/** Rules 3, 4, 7 and 8 in one place: what a selection becomes, or why it cannot. */
export function passageFromSelection(selection: Selection): PassageResult {
  const refuse = (reason: PassageRefusal): PassageResult => ({ ok: false, passage: null, reason })
  if (!selection.noteId) return refuse('no-note')
  if (selection.spansBlocks) return refuse('cross-block')
  if (selection.text.trim().length === 0 || selection.end <= selection.start) return refuse('empty')
  if ([...selection.text].length > PASSAGE_TEXT_MAX) return refuse('too-long')
  const blockId = selection.blockId ?? blockIdFor(selection.noteId, selection.start, selection.end)
  return {
    ok: true,
    passage: {
      noteId: selection.noteId,
      blockId,
      start: selection.start,
      end: selection.end,
      text: selection.text,
    },
    reason: null,
  }
}

/** Rule 5: the wiki form keeps the quoted text as the link text. */
export function passageWikiForm(passage: Passage, noteTitle: string): string {
  const quoted = passage.text.replace(/[[\]|]/g, '')
  return `[[${noteTitle}#^${passage.blockId}|${quoted}]]`
}

/** Rule 5: the URL form carries the block and the range, so a reader can re-select the passage. */
export function passageUrl(passage: Passage, base: string): string {
  const root = base.replace(/\/+$/, '')
  return `${root}/notes/${encodeURIComponent(passage.noteId)}?block=${encodeURIComponent(passage.blockId)}&range=${passage.start}-${passage.end}`
}

/** The inverse of `passageUrl`, for a link that is pasted back into the app. */
export function parsePassageUrl(url: string): Passage | null {
  let parsed: URL
  try {
    parsed = new URL(url, 'https://placeholder.invalid')
  } catch {
    return null
  }
  const match = /\/notes\/([^/]+)$/.exec(parsed.pathname)
  const block = parsed.searchParams.get('block')
  const range = parsed.searchParams.get('range')
  if (!match || !block || !range) return null
  const [startRaw, endRaw] = range.split('-')
  const start = Number(startRaw)
  const end = Number(endRaw)
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return null
  return {
    noteId: decodeURIComponent(match[1]!),
    blockId: block,
    start,
    end,
    text: '',
  }
}

/** Rule 6: opening a passage never needs more than read access. */
export function passageAccess(): { write: false; read: true } {
  return { write: false, read: true }
}

/** The catalog key for a refusal, so the menu explains itself in the reader's language. */
export function passageRefusalKey(reason: PassageRefusal): string {
  return `passage.refused.${reason}`
}

export function passageLabelKeys(): string[] {
  return [
    'passage.copyLink',
    ...(['empty', 'cross-block', 'too-long', 'no-note'] as const).map(passageRefusalKey),
  ]
}

/**
 * The inverse of `passageWikiForm`: `[[Title#^block|text]]` back to a passage. The title is the
 * note's current title, so the note id is supplied by the caller who resolved it.
 */
export function parsePassageWiki(form: string, noteId: string): Passage | null {
  const match = /^\[\[[^\]|]*#\^([^\]|]+)(?:\|([\s\S]*))?\]\]$/.exec(form.trim())
  if (!match || !noteId) return null
  const blockId = match[1]!.trim()
  if (!blockId) return null
  return { noteId, blockId, start: 0, end: 0, text: (match[2] ?? '').trim() }
}

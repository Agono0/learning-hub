/**
 * Exporting and sharing a reading list (spec 18/50 RLE-006).
 *
 * What the file carries is the list: its title, its note, and each document with the line the reader wrote about it in
 * this list. What it does not carry is annotations, highlights and reading positions, which are private to the reader
 * and have nothing to do with the list they happen to be reading from. Sharing always asks first, and the file name
 * comes from the title, Arabic included.
 */

import type { ReadingList } from './create'

export interface ExportOptions {
  format?: 'markdown' | 'text'
  /** The reader's line about a document in this list. On by default; private annotations are never included. */
  includeItemNotes?: boolean
  /**
   * What to call a document in the file. A list stores ids, and a shared list is read by someone who
   * has no library to look them up in, so the caller passes the title it already knows. Without it
   * the id stands, which is what the module did before it had a caller.
   */
  titles?: (docId: string) => string | undefined
}

export function listToMarkdown(list: ReadingList, options: ExportOptions = {}): string {
  const includeNotes = options.includeItemNotes ?? true
  const lines: string[] = [`# ${list.title}`]
  if (list.notes !== '') lines.push('', list.notes)
  lines.push('')
  list.items.forEach((item, index) => {
    const name = options.titles?.(item.docId) ?? item.docId
    lines.push(`${index + 1}. ${name}${includeNotes && item.note !== '' ? ` — ${item.note}` : ''}`)
  })
  return lines.join('\n')
}

/** A file name from the title: the characters a file system refuses replaced, the rest kept as written. */
export function listFilename(list: ReadingList, extension = 'md'): string {
  const safe =
    list.title
      .replace(/[\\/:*?"<>|]/g, '-')
      .replace(/\s+/g, ' ')
      .trim() || 'reading-list'
  return `${safe}.${extension}`
}

/** Sharing a list is always a confirmation, because the list leaves the reader's own library when it is shared. */
export function shareNeedsConfirm(list: ReadingList): boolean {
  return list.items.length > 0 || list.title !== ''
}

/** The preview a share sheet shows: the text that would be sent, and the name of the file. */
export function sharePreview(
  list: ReadingList,
  options: ExportOptions = {},
): { text: string; filename: string; count: number } {
  return {
    text: listToMarkdown(list, options),
    filename: listFilename(list, options.format === 'text' ? 'txt' : 'md'),
    count: list.items.length,
  }
}

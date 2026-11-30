/**
 * Finding attachment embeds in a page body, for the page view.
 *
 * A page stores an attachment as a Markdown image whose address is `lh-file:<id>`
 * (see `FILE_SRC_SCHEME`). The editor is a plain textarea, so the page view shows a
 * rendered strip of those embeds under it. This module is the pure part: it lists the
 * embeds (id, alt text, order) so the component only has to fetch and draw them.
 * It never reads a file and has no DOM or Node dependency.
 */
import { FILE_SRC_SCHEME } from './types'
import { codeRanges } from './wikilinks'

export interface FileEmbed {
  /** The stored file id. */
  fileId: string
  /** Alt text as written; empty when none. */
  alt: string
  /** Character offset of the `!` in the body. */
  index: number
}

/** Upper bound so a hostile page cannot make the view fetch thousands of files. */
export const MAX_EMBEDS_PER_PAGE = 50

const IMAGE = /!\[((?:\\.|[^\]\\])*)\]\(lh-file:([0-9A-Za-z_-]{1,64})\)/g

/** Embeds in reading order, skipping ones inside code spans or fences, one entry per use. */
export function findFileEmbeds(markdown: string): FileEmbed[] {
  // Sanity check that the scheme constant still matches the pattern above.
  if (FILE_SRC_SCHEME !== 'lh-file:') return []
  const code = codeRanges(markdown)
  const out: FileEmbed[] = []
  for (const m of markdown.matchAll(IMAGE)) {
    const index = m.index ?? 0
    if (code.some(([a, b]) => index >= a && index < b)) continue
    out.push({ fileId: m[2], alt: m[1].replace(/\\(.)/g, '$1'), index })
    if (out.length >= MAX_EMBEDS_PER_PAGE) break
  }
  return out
}

/** The Markdown to insert for an attachment, so the toolbar and the tests agree on one form. */
export function embedMarkdown(fileId: string, alt: string): string {
  const safeAlt = alt
    .replace(/[\][\\\n]/g, ' ')
    .replace(/ +/g, ' ')
    .trim()
  return `![${safeAlt}](${FILE_SRC_SCHEME}${fileId})`
}

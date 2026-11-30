/**
 * What `![[Page]]`, `![[Page#Heading]]` and `![[Page#^ID]]` show inside the page that embeds them.
 * Pure: the caller passes the target page's Markdown. A whole page and a heading section are cut to
 * a size an embed can carry, and block id tokens are removed so the copy reads like the source.
 */
import { extractOutline } from './outline'
import { headingKey, takeBlockIdToken, normalizeBlockId } from './refs'

export const EMBED_MAX_LINES = 60
export const EMBED_MAX_CHARS = 4000

export interface EmbedExcerpt {
  markdown: string
  /** True when the embed was cut at the size limit. */
  truncated: boolean
}

function clean(text: string): EmbedExcerpt {
  const lines = text
    .split('\n')
    .map((l) => takeBlockIdToken(l).text)
    .join('\n')
    .replace(/^\n+|\s+$/g, '')
    .split('\n')
  let out = lines.slice(0, EMBED_MAX_LINES).join('\n')
  let truncated = lines.length > EMBED_MAX_LINES
  if (out.length > EMBED_MAX_CHARS) {
    out = out.slice(0, EMBED_MAX_CHARS)
    truncated = true
  }
  return { markdown: out, truncated }
}

/** Returns null when the heading or block is not in `markdown` (the embed then draws as a link). */
export function extractEmbedMarkdown(
  markdown: string,
  target: { heading?: string; blockId?: string },
): EmbedExcerpt | null {
  if (target.blockId) {
    const want = normalizeBlockId(target.blockId)
    if (!want) return null
    for (const line of markdown.split('\n')) {
      if (takeBlockIdToken(line).id === want) return clean(line)
    }
    return null
  }
  if (target.heading) {
    const want = headingKey(target.heading)
    const outline = extractOutline(markdown)
    const at = outline.findIndex((h) => headingKey(h.text) === want)
    if (at < 0) return null
    const hit = outline[at]
    const next = outline.slice(at + 1).find((h) => h.level <= hit.level)
    return clean(markdown.slice(hit.start, next ? next.start : markdown.length))
  }
  return clean(markdown)
}

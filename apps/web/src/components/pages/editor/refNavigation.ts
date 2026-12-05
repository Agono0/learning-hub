/**
 * Where a resolved link should scroll to inside the target page's Markdown (pure).
 *
 * After a link opens its page, the editor jumps to the heading or `^ID` line the link names.
 * Offsets are UTF-16 indexes into the Markdown the editor shows. A fragment with no match
 * returns null: the page opens and nothing scrolls, which is what `anchor.status: 'missing'`
 * means for the reader.
 */
import {
  extractOutline,
  headingKey,
  normalizeBlockId,
  takeBlockIdToken,
  type ParsedRefTarget,
} from '@learning-hub/core/blocks/index'

/** Offset to scroll to for `parsed`'s fragment, or null when the page has no match. */
export function scrollTargetOffset(
  markdown: string,
  parsed: Pick<ParsedRefTarget, 'heading' | 'blockId'>,
): number | null {
  if (parsed.blockId) {
    const want = normalizeBlockId(parsed.blockId)
    if (!want) return null
    let at = 0
    for (const line of markdown.split('\n')) {
      if (takeBlockIdToken(line).id === want) return at
      at += line.length + 1
    }
    return null
  }
  if (parsed.heading) {
    const want = headingKey(parsed.heading)
    const hit = extractOutline(markdown).find((h) => headingKey(h.text) === want)
    return hit ? hit.start : null
  }
  return null
}

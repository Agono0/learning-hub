/**
 * Heading anchors (spec 05 KNW-680). Pure, so the editor, the export path and a test derive the same
 * anchor for the same heading.
 *
 * Rules, all from KNW-680:
 *   - an anchor is a readable slug of the heading text plus a short id;
 *   - the id comes from the heading's block id, not its text, so renaming a heading keeps every
 *     existing link valid;
 *   - two headings with the same text still get different anchors, because their blocks differ;
 *   - the link text is the heading text;
 *   - an anchor is made when it is asked for, never for every heading up front;
 *   - a note holds at most 200 anchors and the 201st is refused, not truncated;
 *   - the anchor belongs to the heading block, so nothing is written into the note's text.
 *
 * The spec names `packages/editor/src/anchors.ts`; that package does not exist in this repo, so this
 * lives with the other pure knowledge helpers in core.
 */

export const MAX_ANCHORS_PER_NOTE = 200

export interface HeadingBlock {
  /** The block id the heading lives in; the anchor's identity comes from here. */
  blockId: string
  text: string
  level: number
}

export interface HeadingAnchor {
  blockId: string
  /** Stable across a rename: derived from the block id alone. */
  anchorId: string
  /** Readable part, from the text as it is now. */
  slug: string
  /** The link text, which is the heading text. */
  text: string
  level: number
}

/** FNV-1a over the block id: short, stable, and no dependency on anything. */
function shortHash(value: string): string {
  let hash = 0x811c9dc5
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return hash.toString(16).padStart(8, '0').slice(0, 6)
}

/**
 * The readable part of an anchor. Letters and digits of any script survive, so an Arabic heading
 * keeps its own characters; everything else collapses to a single dash. Direction is the reader's,
 * not the anchor's, so nothing here inserts a control character.
 */
export function slugFor(text: string): string {
  const slug = text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
  return slug
}

export function anchorIdFor(blockId: string): string {
  return `h-${shortHash(blockId)}`
}

export function anchorFor(heading: HeadingBlock): HeadingAnchor {
  return {
    blockId: heading.blockId,
    anchorId: anchorIdFor(heading.blockId),
    slug: slugFor(heading.text),
    text: heading.text,
    level: heading.level,
  }
}

/** What a heading link points at: the anchor id, with the slug kept for a readable href. */
export function anchorHref(heading: HeadingBlock): string {
  const anchor = anchorFor(heading)
  return anchor.slug ? `#${anchor.slug}-${anchor.anchorId}` : `#${anchor.anchorId}`
}

export interface AssignResult {
  anchors: HeadingAnchor[]
  /** Block ids over the cap, in the order they were asked for. Refused, never silently dropped. */
  refused: string[]
}

/**
 * Anchors for the headings that were asked for, up to the note's cap. Asking for the same block
 * twice returns it once; asking for more than the cap refuses the rest and says which.
 */
export function assignAnchors(
  headings: readonly HeadingBlock[],
  existing: readonly HeadingAnchor[] = [],
): AssignResult {
  const anchors = [...existing]
  const seen = new Set(anchors.map((a) => a.anchorId))
  const refused: string[] = []
  for (const heading of headings) {
    const anchor = anchorFor(heading)
    if (seen.has(anchor.anchorId)) continue
    if (anchors.length >= MAX_ANCHORS_PER_NOTE) {
      refused.push(heading.blockId)
      continue
    }
    anchors.push(anchor)
    seen.add(anchor.anchorId)
  }
  return { anchors, refused }
}

/** The anchor a link opens, or null when the note has none for it. */
export function resolveAnchor(
  anchors: readonly HeadingAnchor[],
  anchorId: string,
): HeadingAnchor | null {
  return (
    anchors.find((a) => a.anchorId === anchorId || `${a.slug}-${a.anchorId}` === anchorId) ?? null
  )
}

/** Rule 4: the text a heading link shows is the heading's own text. */
export function anchorLinkText(anchor: HeadingAnchor): string {
  return anchor.text
}

/**
 * Rule 2 in practice: a rename changes the slug and the text, and leaves the anchor id and every
 * link that points at it untouched.
 */
export function renameAnchor(anchor: HeadingAnchor, nextText: string): HeadingAnchor {
  return { ...anchor, slug: slugFor(nextText), text: nextText }
}

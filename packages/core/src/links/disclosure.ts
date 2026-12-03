/**
 * Links to pages the viewer cannot read (spec 05.27 KNW-330).
 *
 * A link to a page the viewer cannot read shows a generic No access label
 * with a lock glyph. The label never carries the title, the icon, the space
 * or the owner, and a link to a page that does not exist looks the same, so
 * existence is not disclosed either. Hover, peek, search and copy all use the
 * same label, and autocomplete never suggests an unreadable page.
 *
 * Pure: the caller supplies what the viewer may read.
 */
import type { LinkType } from '../knowledge-graph/link-types'

export const NO_ACCESS_LABEL = 'No access'
export const NO_ACCESS_GLYPH = 'lock'

export type LinkDisclosure =
  | { kind: 'readable'; pageId: string; title: string }
  | { kind: 'no-access'; label: typeof NO_ACCESS_LABEL; glyph: typeof NO_ACCESS_GLYPH }

export interface TargetFacts {
  pageId: string
  title: string
  readable: boolean
}

/** A missing page and an unreadable one produce the same value, field for field. */
export function discloseLink(target: TargetFacts | null): LinkDisclosure {
  if (!target || !target.readable)
    return { kind: 'no-access', label: NO_ACCESS_LABEL, glyph: NO_ACCESS_GLYPH }
  return { kind: 'readable', pageId: target.pageId, title: target.title }
}

/** Search inside page text hides the title of an unreadable target but keeps the words the author typed. */
export function searchSnippet(typed: string, disclosure: LinkDisclosure): string {
  return disclosure.kind === 'readable'
    ? typed
    : typed.replace(/\[\[[^\]]*\]\]/g, `[[${NO_ACCESS_LABEL}]]`)
}

/** Autocomplete and suggestions only ever offer readable pages. */
export function suggestable(targets: readonly TargetFacts[]): TargetFacts[] {
  return targets.filter((t) => t.readable)
}

/** Link counts shown to the viewer count readable links only. */
export function readableLinkCount(targets: readonly TargetFacts[]): number {
  return targets.filter((t) => t.readable).length
}

/** A copy keeps the stored target and shows the label, so pasting into the app still resolves. */
export function copyText(typed: string, storedTarget: string, disclosure: LinkDisclosure): string {
  return disclosure.kind === 'readable' ? typed : `[[${storedTarget}|${NO_ACCESS_LABEL}]]`
}

/** A backlink row on an unreadable page shows the label and the type, never the title. */
export function backlinkRow(
  disclosure: LinkDisclosure,
  type: LinkType,
): { label: string; type: LinkType; locked: boolean } {
  return {
    label: disclosure.kind === 'readable' ? disclosure.title : NO_ACCESS_LABEL,
    type,
    locked: disclosure.kind === 'no-access',
  }
}

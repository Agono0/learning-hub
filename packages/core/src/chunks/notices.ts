/**
 * What a screen says about a part problem, and about the pages no part covers (spec 18/61 TKN-001,
 * contract cases TKN-008).
 *
 * The words live in one place so two screens cannot describe the same overlap two ways. An overlap
 * names both parts, because "a part overlaps another" leaves the reader to find which two; a gap
 * names the exact pages, and says "page" when it is one page.
 */
import type { Gap, RangeError } from './split'

export interface PartNotice {
  key: string
  params: Record<string, string>
}

/** The notice for one validation error. `RangeError.parts` already carries the part names. */
export function problemNotice(error: RangeError, pageCount: number): PartNotice {
  const [first = '', second = ''] = error.parts
  switch (error.code) {
    case 'overlap':
      return { key: 'chunks.fold.overlap', params: { a: first, b: second } }
    case 'out_of_range':
      return { key: 'chunks.fold.outOfRange', params: { name: first, pages: String(pageCount) } }
    case 'duplicate_id':
      return { key: 'chunks.fold.duplicateId', params: { name: first } }
    case 'bad_range':
    default:
      return { key: 'chunks.fold.badRange', params: { name: first } }
  }
}

/** One notice per gap, in page order, each naming its own pages. */
export function gapNotices(gaps: readonly Gap[]): PartNotice[] {
  return gaps.map((gap): PartNotice =>
    gap.start === gap.end
      ? { key: 'chunks.fold.gapOne', params: { page: String(gap.start) } }
      : { key: 'chunks.fold.gap', params: { from: String(gap.start), to: String(gap.end) } },
  )
}

/** The notice for parts a trim removed entirely, one per part, so the reader is not left missing a part. */
export function trimmedNotices(names: readonly string[]): PartNotice[] {
  return names.map((name) => ({ key: 'chunks.fold.trimmedAway', params: { name } }))
}

/**
 * Fragments library (spec area 65, FRG-001 to FRG-008): excerpts, formulas and
 * diagrams kept from a document and put into notes again later.
 *
 * AS-BUILT: nothing saved a selection for reuse. A fragment is plain data plus
 * the place it came from, so the same record works on web, native and in tests.
 * The source is a character range in the document the selection was made in,
 * with the re-findable anchor beside it (18/53): the range is a hint, the anchor
 * is what survives a reflow.
 */
import type { InkStroke } from '../ink'
import type { TextAnchor } from '../anchors'

export type FragmentKind = 'text' | 'image' | 'ink'

export const FRAGMENT_KINDS: FragmentKind[] = ['text', 'image', 'ink']

/** FRG-008 rule 2: 5000 characters is accepted, 5001 is refused. */
export const FRAGMENT_MAX_CHARS = 5000
export const FRAGMENT_MAX_TAGS = 20
export const FRAGMENT_TAG_MAX_CHARS = 40
/** FRG-007 rule 4: an unused fragment deletes at once, with undo for this long. */
export const FRAGMENT_UNDO_SECONDS = 10
/** The shortest selection worth keeping; below this the save was a stray tap. */
export const FRAGMENT_MIN_CHARS = 1

/** FRG-001 rule 2: where the fragment came from. */
export interface FragmentSource {
  docId: string
  /** Character offsets in the document text when the selection was made. */
  start: number
  end: number
  /** Re-findable anchor for the quote (18/53), so a reflow does not orphan it. */
  anchor?: TextAnchor
  /** A viewer location: page for a PDF, chapter for an EPUB. Opaque here. */
  location?: string
}

export interface Fragment {
  id: string
  kind: FragmentKind
  /** The excerpt. For an image or an ink diagram it is the caption. */
  text: string
  title: string
  tags: string[]
  source?: FragmentSource
  /** FRG-004: a formula in words. FRG-005: alt text for a diagram. */
  description?: string
  /** FRG-005: the strokes of an ink diagram, in page units. */
  ink?: InkStroke[]
  /** FRG-005: the zoom the diagram was saved at, 1 = fit the column. */
  zoom?: number
  createdAt: string
  updatedAt: string
  /**
   * FRG-006 rule 4 and FRG-008 rule 6: a deleted fragment stays as a tombstone
   * so a delete on one device beats an edit on another. Tombstones are hidden
   * from the library and dropped once every device has seen them.
   */
  deletedAt?: string | null
}

export type FragmentErrorCode =
  | 'empty_selection'
  | 'too_long'
  | 'missing_source'
  | 'missing_text'
  | 'missing_description'
  | 'missing_alt_text'
  | 'too_many_tags'
  | 'missing_fragment'
  | 'invalid_caret'
  | 'unknown_format'

export interface FragmentError {
  ok: false
  code: FragmentErrorCode
}

export type FragmentResult<T> = ({ ok: true } & T) | FragmentError

export function fragmentError(code: FragmentErrorCode): FragmentError {
  return { ok: false, code }
}

/** A tombstone is a deleted fragment kept for sync; it is never shown. */
export function isDeleted(fragment: Fragment): boolean {
  return typeof fragment.deletedAt === 'string' && fragment.deletedAt.length > 0
}

export function liveFragments(fragments: Fragment[]): Fragment[] {
  return fragments.filter((f) => !isDeleted(f))
}

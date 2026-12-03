/**
 * FRG-001: save a selection or an ink region as a fragment, with its source.
 *
 * The rules that matter are the ones a person would notice: an empty selection
 * is refused with `empty_selection` rather than saved as a blank row, a
 * 5000 character excerpt is kept and 5001 is refused, and the source offsets are
 * stored exactly as the selection gave them, so the fragment can point back at
 * the words it came from.
 */
import { normalizeArabic } from '../i18n/arabic-text'
import {
  FRAGMENT_KINDS,
  FRAGMENT_MAX_CHARS,
  FRAGMENT_MAX_TAGS,
  FRAGMENT_TAG_MAX_CHARS,
  fragmentError,
  type Fragment,
  type FragmentKind,
  type FragmentResult,
  type FragmentSource,
} from './types'
import type { InkStroke } from '../ink'

export interface SaveFragmentInput {
  kind: FragmentKind
  text: string
  title?: string
  tags?: string[]
  source?: FragmentSource
  description?: string
  ink?: InkStroke[]
  zoom?: number
  /** Fixed clock in tests; the caller's clock otherwise. */
  now?: Date
  /** Stable id when the caller already has one (an import, a retry). */
  id?: string
}

/** Tags are matched, so they are stored folded and deduplicated, never as typed. */
export function normalizeTags(tags: string[] = []): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const raw of tags) {
    const tag = normalizeArabic(raw.trim()).replace(/\s+/g, ' ')
    if (!tag) continue
    const capped = tag.slice(0, FRAGMENT_TAG_MAX_CHARS)
    if (seen.has(capped)) continue
    seen.add(capped)
    out.push(capped)
  }
  return out
}

/** A default title is the first line of the excerpt, cut at a word where it can be. */
export function defaultTitle(text: string, max = 60): string {
  const line = text.trim().split(/\r?\n/)[0] ?? ''
  if (line.length <= max) return line
  const cut = line.slice(0, max)
  const space = cut.lastIndexOf(' ')
  return (space > max / 2 ? cut.slice(0, space) : cut).trim()
}

/** FNV-1a over the fields that identify a fragment, so a retry does not double save. */
function fragmentId(
  kind: FragmentKind,
  text: string,
  source: FragmentSource | undefined,
  at: string,
): string {
  const key = `${kind}\u0000${source?.docId ?? ''}\u0000${source?.start ?? ''}\u0000${source?.end ?? ''}\u0000${text}\u0000${at}`
  let hash = 0x811c9dc5
  for (let i = 0; i < key.length; i++) {
    hash ^= key.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return `frag-${hash.toString(16).padStart(8, '0')}`
}

export function saveFragment(input: SaveFragmentInput): FragmentResult<{ fragment: Fragment }> {
  if (!FRAGMENT_KINDS.includes(input.kind)) return fragmentError('unknown_format')

  const text = input.text ?? ''
  // Rule 1: text, image and ink. Text has to have words in it; an ink fragment
  // has to have strokes; an image fragment can be a picture with no caption.
  if (input.kind === 'text' && text.trim().length === 0) return fragmentError('empty_selection')
  if (input.kind === 'ink' && (input.ink?.length ?? 0) === 0)
    return fragmentError('empty_selection')

  // Rule 2 of FRG-008: counted in characters, so an Arabic excerpt of 5000
  // letters is 5000 and not 10000 bytes.
  if ([...text].length > FRAGMENT_MAX_CHARS) return fragmentError('too_long')

  // FRG-001 rule 2 and the acceptance line "Source kept": a fragment taken from
  // a document records where it came from. An image can be a pasted picture.
  if (input.kind !== 'image' && !input.source?.docId) return fragmentError('missing_source')

  const tags = normalizeTags(input.tags)
  if (tags.length > FRAGMENT_MAX_TAGS) return fragmentError('too_many_tags')

  const at = (input.now ?? new Date()).toISOString()
  const fragment: Fragment = {
    id: input.id ?? fragmentId(input.kind, text, input.source, at),
    kind: input.kind,
    text,
    title: (input.title ?? '').trim() || defaultTitle(text),
    tags,
    createdAt: at,
    updatedAt: at,
  }
  if (input.source) fragment.source = { ...input.source }
  if (input.description !== undefined) fragment.description = input.description.trim()
  if (input.ink)
    fragment.ink = input.ink.map((s) => ({ ...s, points: s.points.map((p) => ({ ...p })) }))
  if (input.zoom !== undefined) fragment.zoom = input.zoom
  return { ok: true, fragment }
}

/**
 * FRG-001 rule 5: undo a save. The saved fragment is dropped, not tombstoned,
 * because nothing else has seen it yet.
 */
export function undoSave(
  fragments: Fragment[],
  fragmentId: string,
): FragmentResult<{ fragments: Fragment[]; removed: Fragment }> {
  const index = fragments.findIndex((f) => f.id === fragmentId)
  if (index < 0) return fragmentError('missing_fragment')
  const removed = fragments[index]!
  return {
    ok: true,
    fragments: [...fragments.slice(0, index), ...fragments.slice(index + 1)],
    removed,
  }
}

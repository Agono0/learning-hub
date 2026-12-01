/**
 * Wiki paths and namespaces (spec 05.43 KNW-560, KNW-561).
 *
 * A slash in a title makes a namespace path: `projects/alpha/plan`. Titles stay
 * unique as KNW-001 says; a path is an added convention on top of the title,
 * not a folder tree, so nothing here is stored - the path is read out of the
 * title every time it is needed.
 *
 * Rules, as the spec numbers them:
 *  1. the separator is a slash;
 *  2. a path has at most 6 segments;
 *  3. a segment is 1 to 80 characters after trim;
 *  4. an empty segment is rejected;
 *  5. the whole title is at most 255 characters;
 *  6. segments keep their case and are compared case insensitively;
 *  7. a literal slash inside a segment is written as two slashes;
 *  8. a rename changes the full path, because the path is the title.
 *
 * KNW-561 reads a namespace out of the same parse: direct children first, then
 * the deeper ones, each child with its count. A namespace that no note claims
 * is virtual - it is derived here and never written anywhere.
 *
 * Pure: no clock, storage or network.
 */

export const PATH_SEPARATOR = '/'
/** The escape for a literal slash inside a segment (KNW-560 rule 7). */
export const PATH_ESCAPE = '//'
export const PATH_MAX_SEGMENTS = 6
export const PATH_SEGMENT_MIN_LENGTH = 1
export const PATH_SEGMENT_MAX_LENGTH = 80
export const PATH_MAX_LENGTH = 255

export type PathProblem =
  'empty-path' | 'empty-segment' | 'too-many-segments' | 'segment-too-long' | 'path-too-long'

export class NotePathError extends Error {
  constructor(
    readonly problem: PathProblem,
    message: string,
  ) {
    super(message)
    this.name = 'NotePathError'
  }
}

export interface NotePath {
  /** Segments as written, trimmed, with a literal slash restored inside each. */
  segments: string[]
  /** The canonical title: segments joined by one slash, literal slashes doubled. */
  path: string
  /** The last segment: the note's own name inside its namespace. */
  name: string
  /** The namespace the note sits in, or null at the top level. */
  namespace: string | null
}

/** True when the character at `index` starts an escaped literal slash. */
const isEscape = (text: string, index: number): boolean =>
  text[index] === PATH_SEPARATOR && text[index + 1] === PATH_SEPARATOR

/**
 * Splits a title into segments, honouring the doubled-slash escape (rule 7).
 * A single slash separates; two slashes are one literal slash inside a segment.
 */
export function splitNotePath(title: string): string[] {
  const segments: string[] = []
  let current = ''
  for (let i = 0; i < title.length; i++) {
    if (isEscape(title, i)) {
      current += PATH_SEPARATOR
      i++
      continue
    }
    if (title[i] === PATH_SEPARATOR) {
      segments.push(current)
      current = ''
      continue
    }
    current += title[i]
  }
  segments.push(current)
  return segments
}

/** Escapes a literal slash inside one segment so a title round-trips (rule 7). */
export function escapeSegment(segment: string): string {
  return segment.split(PATH_SEPARATOR).join(PATH_ESCAPE)
}

/**
 * Parses and validates a title as a path (rules 1 to 7). The returned `path` is
 * canonical: one slash between segments, literal slashes doubled, every segment
 * trimmed. A title that is already canonical parses to itself.
 */
export function parseNotePath(title: string): NotePath {
  if (title.length > PATH_MAX_LENGTH) {
    throw new NotePathError(
      'path-too-long',
      `A title is at most ${PATH_MAX_LENGTH} characters, and this one is ${title.length}.`,
    )
  }
  const raw = splitNotePath(title)
  const segments = raw.map((segment) => segment.trim())
  if (segments.length === 1 && segments[0] === '') {
    throw new NotePathError('empty-path', 'A title cannot be empty.')
  }
  if (segments.length > PATH_MAX_SEGMENTS) {
    throw new NotePathError(
      'too-many-segments',
      `A path has at most ${PATH_MAX_SEGMENTS} segments, and this one has ${segments.length}.`,
    )
  }
  for (const segment of segments) {
    if (segment === '') {
      throw new NotePathError('empty-segment', 'A path cannot hold an empty segment.')
    }
    if (segment.length > PATH_SEGMENT_MAX_LENGTH) {
      throw new NotePathError(
        'segment-too-long',
        `A segment is at most ${PATH_SEGMENT_MAX_LENGTH} characters, and "${segment}" is ${segment.length}.`,
      )
    }
  }
  const path = segments.map(escapeSegment).join(PATH_SEPARATOR)
  return {
    segments,
    path,
    name: segments[segments.length - 1] as string,
    namespace:
      segments.length > 1 ? segments.slice(0, -1).map(escapeSegment).join(PATH_SEPARATOR) : null,
  }
}

/** True when the title is a valid path, without throwing. */
export function isNotePath(title: string): boolean {
  try {
    parseNotePath(title)
    return true
  } catch {
    return false
  }
}

/**
 * The comparison key (rule 6): segments keep their case in the title, and two
 * titles that differ only in case are the same path. The separator inside the
 * key is a NUL, so a literal slash in a segment can never collide with it.
 */
export function notePathKey(title: string): string {
  const { segments } = parseNotePath(title)
  return segments.map((segment) => segment.toLocaleLowerCase()).join('\u0000')
}

/** Rule 6: `Projects/Alpha` and `projects/alpha` are the same path. */
export function sameNotePath(a: string, b: string): boolean {
  return notePathKey(a) === notePathKey(b)
}

/** Builds a canonical path from segments, validating it as a title. */
export function joinNotePath(segments: readonly string[]): string {
  return parseNotePath(segments.map(escapeSegment).join(PATH_SEPARATOR)).path
}

/** The parent namespace of a path, or null at the top level (KNW-561). */
export function parentNotePath(title: string): string | null {
  const { segments } = parseNotePath(title)
  if (segments.length < 2) return null
  return segments.slice(0, -1).map(escapeSegment).join(PATH_SEPARATOR)
}

/**
 * Rule 8: a rename is a new title, so the full path moves with it. Renaming
 * only the last segment keeps the namespace; passing a path replaces it.
 */
export function renameNotePath(currentTitle: string, nextNameOrPath: string): string {
  const current = parseNotePath(currentTitle)
  const next = parseNotePath(nextNameOrPath)
  if (next.segments.length > 1) return next.path
  return joinNotePath([...current.segments.slice(0, -1), next.name])
}

export interface NamespaceNote {
  /** The note's title, which is its path. */
  title: string
  /** Used for the per child count (KNW-561 rule 5). */
  count?: number
  updatedAt?: number | null
}

export interface NamespaceListing {
  /** The namespace path, canonical, or '' for the top level. */
  path: string
  /** Children directly inside this namespace, sorted (rule 4). */
  direct: NamespaceNote[]
  /** Notes deeper than one level, collapsed (rule 1). */
  deeper: NamespaceNote[]
  /** True when no note carries this namespace as its own path (rule 2). */
  virtual: boolean
}

export type NamespaceSort = 'title' | 'updated'

/**
 * KNW-561: what a namespace page shows. Direct children come first, then the
 * deeper ones collapsed, each list sorted by title or by update time. A
 * namespace nothing claims is `virtual`, which is derived here and stored
 * nowhere (rule 6), and the children are unaffected by a missing parent (rule
 * 8): the listing never looks at the parent note at all.
 */
export function listNamespace(
  namespace: string,
  notes: readonly NamespaceNote[],
  sort: NamespaceSort = 'title',
): NamespaceListing {
  const target = namespace === '' ? '' : parseNotePath(namespace).path
  const targetKey = target === '' ? '' : notePathKey(namespace)
  const direct: NamespaceNote[] = []
  const deeper: NamespaceNote[] = []
  for (const note of notes) {
    const parsed = parseNotePath(note.title)
    const own = parsed.namespace ?? ''
    const ownKey = own === '' ? '' : notePathKey(own)
    if (ownKey === targetKey) {
      direct.push(note)
      continue
    }
    // Rule 1: anything further down is collapsed into one list, matched on the
    // case-insensitive key so a differently cased namespace is still the same.
    if (targetKey === '' || ownKey.startsWith(`${targetKey}\u0000`)) deeper.push(note)
  }
  // The top level always exists; any other namespace is virtual until a note claims it.
  const claims = target === '' || notes.some((note) => notePathKey(note.title) === targetKey)
  const order = (a: NamespaceNote, b: NamespaceNote): number => {
    if (sort === 'updated') {
      const at = a.updatedAt ?? 0
      const bt = b.updatedAt ?? 0
      if (at !== bt) return bt - at
    }
    return a.title.localeCompare(b.title)
  }
  direct.sort(order)
  deeper.sort(order)
  // Rule 6: a namespace no note claims is virtual, derived here and stored nowhere.
  return { path: target, direct, deeper, virtual: !claims }
}

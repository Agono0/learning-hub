/**
 * Extract and split rules (spec 05.50, KNW-630 and KNW-631).
 *
 * Pure planning: these functions decide what a new note is called, what text it
 * holds, and what the source is left with. They write nothing, so the route or
 * the transaction can run the whole plan and refuse before touching a note.
 */

/** Longest selection an extract may carry (KNW-630 rule 7). */
export const EXTRACT_MAX_CHARS = 20000

/** Longest title an extract takes from its first line (KNW-630 rule 2). */
export const EXTRACT_TITLE_MAX = 80

export type ExtractRefusal = 'empty-selection' | 'too-long' | 'no-edit-rights'

export interface ExtractInput {
  /** The source note's text. */
  doc: string
  /** Start of the selection, a UTF-16 offset into `doc`. */
  start: number
  /** End of the selection, exclusive. */
  end: number
}

export interface ExtractPlan {
  ok: true
  /** The new note's title, from the selection's first line of content. */
  title: string
  /** The new note's body: the selection, unchanged. */
  body: string
}

export type ExtractResult = ExtractPlan | { ok: false; code: ExtractRefusal }

/**
 * Title of a new note cut from a selection: the first line that holds content,
 * trimmed and cut at 80 characters. A selection that starts with blank lines
 * still gets the title a person would type, rather than an empty one.
 */
export function extractTitle(selection: string): string {
  for (const line of selection.split('\n')) {
    const text = line.trim()
    if (text !== '') return Array.from(text).slice(0, EXTRACT_TITLE_MAX).join('').trimEnd()
  }
  return ''
}

/**
 * Plan an extract of `[start, end)` from `doc`. The range is clamped to the
 * document, an empty selection and a selection over the limit are refused here
 * rather than at the write, and the body is the selection with its block ids
 * intact.
 */
export function planExtract(input: ExtractInput): ExtractResult {
  const start = Math.max(0, Math.min(input.start, input.doc.length))
  const end = Math.max(start, Math.min(input.end, input.doc.length))
  const selection = input.doc.slice(start, end)
  if (selection.trim() === '') return { ok: false, code: 'empty-selection' }
  if (selection.length > EXTRACT_MAX_CHARS) return { ok: false, code: 'too-long' }
  return { ok: true, title: extractTitle(selection), body: selection }
}

export interface ExtractWriteOptions {
  /** Replace the selection with a link or an embed (KNW-630 rule 3). */
  mode: 'link' | 'embed'
  /** What the replacement points at; the new note's title when omitted. */
  target?: string
  /** Whether the person may edit the source (KNW-630 rule 5). */
  canEdit?: boolean
}

export interface ExtractWrite extends ExtractPlan {
  /** The replacement left in the source. */
  replacement: string
  /** The source text after the selection is replaced. */
  sourceText: string
}

export type ExtractWriteResult = ExtractWrite | { ok: false; code: ExtractRefusal }

/**
 * Plan the whole extract: the new note, the link or embed that replaces the
 * selection, and the source text that is left. Refuses when the person cannot
 * edit the source, so a caller never writes a note the source cannot point at.
 */
export function applyExtract(
  input: ExtractInput,
  options: ExtractWriteOptions,
): ExtractWriteResult {
  if (options.canEdit === false) return { ok: false, code: 'no-edit-rights' }
  const plan = planExtract(input)
  if (!plan.ok) return plan
  const target = options.target ?? plan.title
  const replacement = options.mode === 'embed' ? `![[${target}]]` : `[[${target}]]`
  const start = Math.max(0, Math.min(input.start, input.doc.length))
  const end = Math.max(start, Math.min(input.end, input.doc.length))
  return {
    ...plan,
    replacement,
    sourceText: `${input.doc.slice(0, start)}${replacement}${input.doc.slice(end)}`,
  }
}

/** Most notes one split may create (KNW-631 rule 5). */
export const SPLIT_MAX_NOTES = 50

export interface SplitInput {
  /** The source note's text. */
  doc: string
  /** Heading level to split on: 1, 2 or 3 (KNW-631 rule 1). */
  level: 1 | 2 | 3
  /** Titles already taken in the workspace, so a new one does not clash. */
  existingTitles?: Iterable<string>
  /** The source note's tags, copied to every new note (KNW-631 rule 7). */
  tags?: string[]
}

export interface SplitNote {
  title: string
  body: string
  tags: string[]
}

export interface SplitPlan {
  ok: true
  notes: SplitNote[]
  /** Content before the first heading: it stays in the source (KNW-631 rule 6). */
  preamble: string
}

export type SplitResult =
  | SplitPlan
  | { ok: false; code: 'no-sections' }
  | {
      ok: false
      code: 'too-many-sections'
      /** The limit the refusal names, so the sentence never hardcodes it (#3946). */
      params: { max: number }
    }

const HEADING_RE = /^(#{1,6})[ \t]+(.*?)[ \t]*#*[ \t]*$/

interface Section {
  title: string
  body: string
}

/** Split a document into sections at one heading level, ignoring headings in code. */
function sectionsAtLevel(doc: string, level: number): { sections: Section[]; preamble: string } {
  const lines = doc.split('\n')
  const sections: Section[] = []
  const preamble: string[] = []
  let current: { title: string; lines: string[] } | null = null
  let inFence = false
  let fenceChar = ''
  for (const line of lines) {
    const fence = /^\s*(`{3,}|~{3,})/.exec(line)
    if (fence) {
      const char = fence[1][0]
      if (!inFence) {
        inFence = true
        fenceChar = char
      } else if (char === fenceChar) {
        inFence = false
      }
    }
    const heading = inFence ? null : HEADING_RE.exec(line)
    // A heading with no text names nothing to split on, so it stays as text.
    if (heading && heading[2].trim() === '') {
      if (current) current.lines.push(line)
      else preamble.push(line)
      continue
    }
    if (heading) {
      const depth = heading[1].length
      if (depth === level) {
        if (current) sections.push({ title: current.title, body: trimBlank(current.lines) })
        current = { title: heading[2].trim(), lines: [] }
        continue
      }
      if (depth < level) {
        if (current) {
          current.lines.push(line)
          sections.push({ title: current.title, body: trimBlank(current.lines) })
          current = null
        } else {
          preamble.push(line)
        }
        continue
      }
    }
    if (current) current.lines.push(line)
    else preamble.push(line)
  }
  if (current) sections.push({ title: current.title, body: trimBlank(current.lines) })
  return { sections, preamble: trimBlank(preamble) }
}

function trimBlank(lines: string[]): string {
  const copy = [...lines]
  while (copy.length > 0 && copy[0].trim() === '') copy.shift()
  while (copy.length > 0 && copy[copy.length - 1].trim() === '') copy.pop()
  return copy.join('\n')
}

/**
 * A title that does not clash: the title itself when it is free, otherwise the
 * first free `Title 2`, `Title 3` and so on (KNW-631 rule 3).
 */
export function uniqueTitle(title: string, taken: Iterable<string>): string {
  const used = taken instanceof Set ? taken : new Set(taken)
  if (!used.has(title)) return title
  let n = 2
  while (used.has(`${title} ${n}`)) n++
  return `${title} ${n}`
}

/**
 * Plan a split of `doc` at `level`: one note per section, the content before the
 * first heading left in the source, and the source's tags copied to each note.
 */
export function planSplitByHeadings(input: SplitInput): SplitResult {
  const { sections, preamble } = sectionsAtLevel(input.doc, input.level)
  if (sections.length === 0) return { ok: false, code: 'no-sections' }
  if (sections.length > SPLIT_MAX_NOTES)
    return { ok: false, code: 'too-many-sections', params: { max: SPLIT_MAX_NOTES } }
  const tags = [...(input.tags ?? [])]
  const taken = new Set<string>(input.existingTitles ?? [])
  const notes = sections.map((s) => {
    const title = uniqueTitle(s.title, taken)
    taken.add(title)
    return { title, body: s.body, tags: [...tags] }
  })
  return { ok: true, notes, preamble }
}

/** What a source note carries that a split may pass on (KNW-633). */
export interface SourceMeta {
  /** Id of the note being split; stored on every new note. */
  noteId: string
  spaceId: string
  /** Copied verbatim: this module does not interpret a workspace's visibility values. */
  visibility: string
  tags: string[]
  aliases: string[]
  properties: Record<string, string>
}

export interface SplitMetaOptions {
  /** The person doing the split; they own the new notes, not the source's author. */
  owner: string
  /** When the split runs, as an ISO timestamp. */
  now: string
  /** Custom properties to copy; anything not named here stays behind. */
  copyProperties?: string[]
}

export interface SplitNoteMeta {
  spaceId: string
  visibility: string
  tags: string[]
  /** Always empty: aliases belong to the source and do not travel (KNW-633 rule 3). */
  aliases: string[]
  properties: Record<string, string>
  owner: string
  createdAt: string
  /** The source note, so a new note can point back at where it came from. */
  extractedFrom: string
}

/**
 * Metadata for a note a split creates: space and visibility inherited from the
 * source, tags copied, aliases left behind, custom properties only when named,
 * the splitter as owner, created now, and a link back to the source.
 */
export function inheritSplitMeta(source: SourceMeta, options: SplitMetaOptions): SplitNoteMeta {
  const copy = options.copyProperties ?? []
  const properties: Record<string, string> = {}
  for (const key of copy) {
    const value = source.properties[key]
    if (value !== undefined) properties[key] = value
  }
  return {
    spaceId: source.spaceId,
    visibility: source.visibility,
    tags: [...source.tags],
    aliases: [],
    properties,
    owner: options.owner,
    createdAt: options.now,
    extractedFrom: source.noteId,
  }
}

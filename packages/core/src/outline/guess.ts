/**
 * OTL-004: when a document has no outline, guess one from type sizes, and say
 * that it is a guess.
 *
 * Rules that matter: the guess is labelled (`guessed`), the reader can rename an
 * entry (which makes it theirs and no longer a guess), it is local until it is
 * edited, and the feature can be switched off.
 */
import { OUTLINE_MAX_DEPTH } from './types'
import type { Outline, OutlineEntry } from './types'
import { headingKey } from '../blocks/refs'

export interface TextLine {
  text: string
  /** Type size in points, as the extractor measured it. */
  fontSize: number
  page?: number
  wordStart?: number
}

export interface GuessOptions {
  /** OTL-004 rule 4: the reader can turn the guess off and get an empty outline. */
  enabled?: boolean
  /** Lines at least this much larger than body text are headings. */
  headingRatio?: number
  /** The body size, when the extractor knows it. */
  bodySize?: number
}

export const GUESS_HEADING_RATIO = 1.15
export const GUESS_MIN_HEADING_RATIO = 1.05

/** Sizes that stand out from the body text, largest first, capped at six levels. */
export function headingSizes(lines: TextLine[], options: GuessOptions = {}): number[] {
  const body = options.bodySize ?? bodySizeOf(lines)
  const ratio = Math.max(GUESS_MIN_HEADING_RATIO, options.headingRatio ?? GUESS_HEADING_RATIO)
  const sizes = new Set<number>()
  for (const line of lines) {
    if (line.fontSize > body * ratio) sizes.add(Number(line.fontSize.toFixed(1)))
  }
  return [...sizes].sort((a, b) => b - a).slice(0, OUTLINE_MAX_DEPTH)
}

/** The size most of the text is set in: the mode, not the mean, so a title cannot drag it up. */
export function bodySizeOf(lines: TextLine[]): number {
  const counts = new Map<number, number>()
  for (const line of lines) {
    const size = Number(line.fontSize.toFixed(1))
    counts.set(size, (counts.get(size) ?? 0) + 1)
  }
  let best = 0
  let bestCount = -1
  for (const [size, count] of counts) {
    if (count > bestCount || (count === bestCount && size < best)) {
      best = size
      bestCount = count
    }
  }
  return best || 12
}

export function guessOutline(lines: TextLine[], options: GuessOptions = {}): Outline {
  if (options.enabled === false) {
    return {
      entries: [],
      source: 'guessed',
      guessed: false,
      dropped: 0,
      truncated: 0,
      emptyKey: 'outline.empty',
    }
  }
  const sizes = headingSizes(lines, options)
  const entries: OutlineEntry[] = []
  const stack: OutlineEntry[] = []
  let ordinal = 0
  for (const line of lines) {
    const size = Number(line.fontSize.toFixed(1))
    const depth = sizes.indexOf(size) + 1
    if (depth <= 0) continue
    const title = line.text.trim()
    if (!title) continue
    ordinal += 1
    const entry: OutlineEntry = {
      id: `outline-guessed-${depth}-${headingKey(title).slice(0, 60) || 'section'}-${ordinal}`,
      title,
      depth,
      children: [],
      guessed: true,
    }
    if (line.page !== undefined) entry.page = line.page
    if (line.wordStart !== undefined) entry.wordStart = line.wordStart
    while (stack.length > 0 && stack[stack.length - 1]!.depth >= depth) stack.pop()
    const parent = stack[stack.length - 1]
    if (parent) parent.children.push(entry)
    else entries.push(entry)
    stack.push(entry)
  }
  const outline: Outline = {
    entries,
    source: 'guessed',
    guessed: entries.length > 0,
    dropped: 0,
    truncated: 0,
  }
  if (entries.length === 0) outline.emptyKey = 'outline.empty'
  return outline
}

/** OTL-004 rule 2: renaming an entry makes it the reader's, so it is no longer a guess. */
export function renameEntry(outline: Outline, id: string, title: string): Outline {
  const clean = title.trim()
  if (!clean) return outline
  const walk = (list: OutlineEntry[]): OutlineEntry[] =>
    list.map((entry) =>
      entry.id === id
        ? { ...entry, title: clean, guessed: false, children: walk(entry.children) }
        : { ...entry, children: walk(entry.children) },
    )
  const entries = walk(outline.entries)
  const guessed = entries.some(function any(e: OutlineEntry): boolean {
    return e.guessed === true || e.children.some(any)
  })
  return { ...outline, entries, guessed }
}

/** OTL-004 rule 5: an untouched guess is local; only an edited one is saved. */
export function shouldSave(outline: Outline): boolean {
  return outline.source === 'guessed' && !outline.guessed && outline.entries.length > 0
}

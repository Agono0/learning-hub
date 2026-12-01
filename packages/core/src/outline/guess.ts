/**
 * A generated outline when the document has none (spec 18/48 OTL-004).
 *
 * Headings are guessed from type size: the size most of the text uses is the body, and larger sizes rank as
 * levels. Everything guessed is marked as guessed, because a guess shown as fact is a lie about the document.
 * A guessed title can be edited, and the guess is only kept once a title has been edited: until then it is
 * computed again on the next open, and a reader who never touched it never has an outline stored for them.
 */
import { OUTLINE_MAX_DEPTH } from './build'

export interface TextLine {
  text: string
  fontSize: number
  page: number
}

export interface GuessedEntry {
  id: string
  title: string
  depth: number
  page: number
  /** Always true: a guessed entry is never presented as the document's own outline. */
  guessed: true
  /** True once the reader changed the title, which is what makes the guess worth keeping. */
  edited: boolean
}

export type GuessResult =
  { kind: 'guessed'; entries: GuessedEntry[] } | { kind: 'off' } | { kind: 'none' }

const MAX_TITLE = 120

/**
 * The body size: the size most of the text is set in, counted in characters rather than lines, so two long
 * paragraphs beat three short headings. Counting lines let a title size win a tie against the body text.
 */
function mostCommonSize(lines: readonly TextLine[]): number {
  const weight = new Map<number, number>()
  for (const line of lines) {
    const size = Math.round(line.fontSize * 10) / 10
    weight.set(size, (weight.get(size) ?? 0) + line.text.trim().length)
  }
  let best = 0
  let bestWeight = -1
  for (const [size, chars] of weight) {
    if (chars > bestWeight || (chars === bestWeight && size < best)) {
      best = size
      bestWeight = chars
    }
  }
  return best
}

export function guessOutline(
  lines: readonly TextLine[],
  opts: { enabled?: boolean } = {},
): GuessResult {
  if (opts.enabled === false) return { kind: 'off' }
  const usable = lines.filter((l) => l.text.trim() !== '' && Number.isFinite(l.fontSize))
  if (usable.length === 0) return { kind: 'none' }
  const body = mostCommonSize(usable)
  const headingSizes = [...new Set(usable.map((l) => Math.round(l.fontSize * 10) / 10))]
    .filter((size) => size > body * 1.05)
    .sort((a, b) => b - a)
    .slice(0, OUTLINE_MAX_DEPTH)
  if (headingSizes.length === 0) return { kind: 'none' }
  const entries: GuessedEntry[] = []
  usable.forEach((line, index) => {
    const size = Math.round(line.fontSize * 10) / 10
    const depth = headingSizes.indexOf(size)
    if (depth === -1) return
    const title = line.text.replace(/\s+/g, ' ').trim()
    if (title.length > MAX_TITLE) return
    entries.push({
      id: `g.${index + 1}`,
      title,
      depth,
      page: line.page,
      guessed: true,
      edited: false,
    })
  })
  return entries.length === 0 ? { kind: 'none' } : { kind: 'guessed', entries }
}

export function renameGuessed(
  entries: readonly GuessedEntry[],
  id: string,
  title: string,
): GuessedEntry[] {
  const clean = title.replace(/\s+/g, ' ').trim().slice(0, MAX_TITLE)
  return entries.map((entry) =>
    entry.id === id && clean !== '' ? { ...entry, title: clean, edited: true } : entry,
  )
}

/** A guess is stored only after the reader edited it; until then it is computed again each time. */
export function shouldSaveGuess(entries: readonly GuessedEntry[]): boolean {
  return entries.some((entry) => entry.edited)
}

/**
 * Footnote-style notes on words (spec 18.39 LKP-005). A small mark on a word, with the note one tap away.
 */

export interface WordNote {
  id: string
  word: string
  /** Rule 1: the note belongs to a range in the text, not to the word everywhere it appears. */
  start: number
  end: number
  note: string
}

export interface NoteMark {
  /** Rule 2: a symbol plus a label, so the mark is never colour alone. */
  symbol: string
  label: string
}

const SYMBOLS = ['†', '‡', '§', '¶']

/** Rule 2: the symbol cycles by position and the label always carries the number. */
export function noteMark(index: number): NoteMark {
  return { symbol: SYMBOLS[index % SYMBOLS.length]!, label: String(index + 1) }
}

/** Rule 1: a note attaches to a real range, and an empty range is refused rather than attached to nothing. */
export function attachWordNote(
  notes: readonly WordNote[],
  input: Omit<WordNote, 'id'> & { id: string },
): WordNote[] {
  if (input.end <= input.start || input.note.trim() === '') return [...notes]
  const overlapping = notes.filter((n) => n.start < input.end && input.start < n.end)
  // One note per range: a second note on the same words replaces the first rather than stacking two marks.
  return [
    ...notes.filter((n) => !overlapping.includes(n)),
    { ...input, note: input.note.trim() },
  ].sort((a, b) => a.start - b.start)
}

/** Rule 4: what the popover shows for a mark, in reading order. */
export function notesAt(notes: readonly WordNote[], position: number): WordNote | null {
  return notes.find((n) => position >= n.start && position < n.end) ?? null
}

/** Rule 5: the export lists the notes with their words, numbered the way the marks are. */
export function exportWordNotes(text: string, notes: readonly WordNote[]): string {
  const body = [...notes]
    .sort((a, b) => a.start - b.start)
    .map((n, i) => {
      const mark = noteMark(i)
      return `${mark.symbol}${mark.label} ${n.word}: ${n.note}`
    })
  return [text, '', ...body].join('\n')
}

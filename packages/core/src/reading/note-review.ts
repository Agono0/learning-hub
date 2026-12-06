/**
 * Review a literature note as a card (spec 18/06 RWF-012).
 *
 * A note becomes one card: the heading is the front and the first kept quote is the back, so the
 * question is "what did I take from this?" and the answer is the passage that made me keep it. The
 * card links back to the note and, through the note, to the source.
 *
 * The schedule is the normal one. There is no reading schedule beside it (rule 3): a card made from
 * a note is a card, graded through the one grading path, and suspending it leaves the note alone
 * (rule 4). Deleting the note asks about the card rather than taking it along (rule 5), which is why
 * the delete prompt is built here as data the surface renders.
 *
 * Pure: the draft is what the card API takes, and the rules are tested without a database.
 */
import type { LiteratureQuote } from './literature-note'

/** The `cards.source` value a note card carries, so a card list can label where it came from. */
export const NOTE_REVIEW_SOURCE = 'reading-note'

/** A note, as the review builder needs it. */
export interface ReviewableNote {
  id: number
  title: string
  /** The note's bullets in reading order; the first non-empty one is the answer. */
  bullets: readonly { id: number; content: string }[]
  /** The source the note is about, when it still exists. */
  sourceId?: number | null
}

export interface NoteCardDraft {
  front: string
  back: string
  noteId: number
  /** The bullet the answer came from, when the note has bullets. */
  bulletId: number | null
  sourceId: number | null
  source: typeof NOTE_REVIEW_SOURCE
  tags: string[]
}

export type NoteCardRefusal = 'no-title' | 'no-quote'

export interface NoteCardResult {
  draft: NoteCardDraft | null
  refusal: NoteCardRefusal | null
}

/**
 * The first kept quote: the first bullet with words in it. Bullet Markdown markers and blockquote
 * markers are stripped, because the card's back is read as the passage, not as a note line.
 */
export function firstQuote(note: Pick<ReviewableNote, 'bullets'>): {
  bulletId: number
  text: string
} | null {
  for (const bullet of note.bullets) {
    const text = bullet.content
      .replace(/^\s*(?:[-*+]|\d+\.)\s+/, '')
      .replace(/^\s*>\s?/, '')
      .trim()
    if (text !== '') return { bulletId: bullet.id, text }
  }
  return null
}

/**
 * Rule 1: the card's front and back. A note with no heading has nothing to ask and a note with no
 * quote has nothing to answer with, so both refuse with a reason the surface can say out loud
 * instead of making an empty card.
 */
export function noteCardDraft(note: ReviewableNote): NoteCardResult {
  const front = note.title.trim()
  if (front === '') return { draft: null, refusal: 'no-title' }
  const quote = firstQuote(note)
  if (quote === null) return { draft: null, refusal: 'no-quote' }
  return {
    draft: {
      front,
      back: quote.text,
      noteId: note.id,
      bulletId: quote.bulletId,
      sourceId: note.sourceId ?? null,
      source: NOTE_REVIEW_SOURCE,
      tags: ['reading-note'],
    },
    refusal: null,
  }
}

/** Rule 2: the card links to the note; a card built here always carries its note id. */
export function cardLinksNote(card: { noteId?: number | null }): boolean {
  return typeof card.noteId === 'number' && card.noteId > 0
}

/** Rule 4: suspending the card is not a change to the note; the note's own status is untouched. */
export function noteStatusAfterSuspend(): 'unchanged' {
  return 'unchanged'
}

/** Rule 5: deleting a note asks about its card. The options are the ones the prompt offers. */
export type NoteDeleteChoice = 'keep-card' | 'delete-card' | 'cancel'

export interface NoteDeletePrompt {
  questionKey: string
  choices: readonly NoteDeleteChoice[]
  /** The card that would be affected, when the note has one. */
  cardId: number | null
}

export function noteDeletePrompt(cardId: number | null): NoteDeletePrompt | null {
  if (cardId === null) return null
  return {
    questionKey: 'l18.inbox.note.deleteAsksCard',
    choices: ['keep-card', 'delete-card', 'cancel'],
    cardId,
  }
}

/** The quotes a note card can be built from, in the order the note shows them. */
export function quotesForReview(quotes: readonly LiteratureQuote[]): LiteratureQuote[] {
  return quotes.filter((quote) => quote.text.trim() !== '')
}

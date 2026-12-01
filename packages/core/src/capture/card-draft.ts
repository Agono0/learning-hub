/**
 * Clip into learning: card and cloze drafts (spec 17.01, CLP-012).
 *
 * A selection or a highlight becomes a flashcard draft without leaving the page: the front is the
 * selected term and the back is the surrounding sentence (rule 1). A cloze draft wraps the
 * selection in the cloze marker and keeps the full sentence as context (rule 2). The source URL and
 * the exact quote are stored on the card (rule 3). With no deck chosen the draft goes to the drafts
 * deck (rule 4), an empty back is refused with a message rather than saved broken (rule 5), and the
 * page never navigates away while unsaved draft text exists (rule 6).
 *
 * Pure: the in page panel and the ingest studio both build the same draft through this module.
 */

/** CLP-012 rule 2: the cloze marker, matching the card format the rest of the app uses. */
export const CLOZE_OPEN = '{{'
export const CLOZE_CLOSE = '}}'

/** CLP-012 rule 4: the deck a draft goes to when none is chosen. */
export const DRAFTS_DECK = 'drafts'

export interface DraftInput {
  selection: string
  /** The sentence the selection sits in, used for the back and for cloze context. */
  sentence: string
  sourceUrl: string
  deckId?: string | null
}

export type DraftRefusal = 'empty-front' | 'empty-back'

export interface CardDraft {
  front: string
  back: string
  deckId: string
  sourceUrl: string
  sourceQuote: string
}

export type DraftResult = { ok: true; draft: CardDraft } | { ok: false; refusal: DraftRefusal }

/** CLP-012 rules 1, 3 and 4: front from the selection, back from the sentence, source on the card. */
export function cardDraft(input: DraftInput): DraftResult {
  const front = input.selection.trim()
  if (front === '') return { ok: false, refusal: 'empty-front' }
  const back = input.sentence.trim()
  if (back === '') return { ok: false, refusal: 'empty-back' }
  return {
    ok: true,
    draft: {
      front,
      back,
      deckId: input.deckId?.trim() || DRAFTS_DECK,
      sourceUrl: input.sourceUrl,
      sourceQuote: front,
    },
  }
}

export interface ClozeDraft {
  /** The sentence with the selection wrapped in the cloze marker. */
  text: string
  context: string
  deckId: string
  sourceUrl: string
  sourceQuote: string
}

export type ClozeResult = { ok: true; draft: ClozeDraft } | { ok: false; refusal: DraftRefusal }

/**
 * CLP-012 rule 2: the cloze keeps the whole sentence, and the selection is marked inside it. When
 * the selection does not appear in the sentence, the marker wraps the selection and the sentence
 * becomes the context, so nothing is silently lost.
 */
export function clozeDraft(input: DraftInput): ClozeResult {
  const selection = input.selection.trim()
  if (selection === '') return { ok: false, refusal: 'empty-front' }
  const sentence = input.sentence.trim()
  if (sentence === '') return { ok: false, refusal: 'empty-back' }
  const marked = CLOZE_OPEN + selection + CLOZE_CLOSE
  const text = sentence.includes(selection)
    ? sentence.replace(selection, marked)
    : marked + ' ' + sentence
  return {
    ok: true,
    draft: {
      text,
      context: sentence,
      deckId: input.deckId?.trim() || DRAFTS_DECK,
      sourceUrl: input.sourceUrl,
      sourceQuote: selection,
    },
  }
}

/** CLP-012 rule 5: a refusal is shown as a message, never saved as a broken card. */
export function draftRefusalMessage(refusal: DraftRefusal): { template: string } {
  return {
    template: refusal === 'empty-front' ? 'capture.draft.emptyFront' : 'capture.draft.emptyBack',
  }
}

/** CLP-012 rule 6: an open draft with unsaved text blocks navigation away. */
export function mayNavigateAway(unsavedText: string): boolean {
  return unsavedText.trim() === ''
}

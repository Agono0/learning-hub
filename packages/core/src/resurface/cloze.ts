/**
 * Cloze cards from a reading excerpt (spec 18.68 HLX-004).
 *
 * The prompt builder is `sourceToClozePrompt` in `reading.ts`. The guardrail is
 * here: a model can answer with an "answer" it made up, and a card whose answer
 * is not in the excerpt teaches the reader something the text never said. Each
 * card is checked against the excerpt and a failed card is dropped and counted,
 * so the screen can say how many and why.
 */

import { normalizeArabic } from '../i18n/arabic-text'

export interface ClozeCard {
  text: string
  answers: string[]
  hint?: string
}

export interface ClozeCheck {
  kept: ClozeCard[]
  dropped: number
}

/** Rule 2: the same 12000 characters the prompt sends, so the check tests what the model saw. */
export const CLOZE_EXCERPT_MAX = 12_000

export function excerptCut(text: string): string {
  return text.slice(0, CLOZE_EXCERPT_MAX)
}

const MARKS = /[\u064B-\u065F\u0670]/

function flatten(text: string): string {
  return text.replace(/\s+/g, ' ').trim()
}

/** Rule 3: every answer of every card has to appear in the excerpt, verbatim. */
export function verifyClozeAnswers(text: string, cards: ClozeCard[]): ClozeCheck {
  const excerpt = flatten(excerptCut(text))
  const loose = MARKS.test(excerpt)
  const foldedExcerpt = loose
    ? normalizeArabic(excerpt, {
        lowercase: false,
        foldAlef: false,
        foldYa: false,
        mapDigits: false,
      })
    : excerpt
  const kept: ClozeCard[] = []
  let dropped = 0
  for (const card of cards) {
    const answers = card.answers.map((answer) => flatten(answer)).filter((answer) => answer !== '')
    const ok =
      answers.length > 0 &&
      answers.every((answer) => {
        if (!loose && !MARKS.test(answer)) return foldedExcerpt.includes(answer)
        const folded = normalizeArabic(answer, {
          lowercase: false,
          foldAlef: false,
          foldYa: false,
          mapDigits: false,
        })
        return foldedExcerpt.includes(folded)
      })
    if (ok) kept.push(card)
    else dropped += 1
  }
  return { kept, dropped }
}

/** Rule 4: the sentence under the review list. */
export function countText(check: ClozeCheck): { key: string; params: Record<string, string> } {
  return {
    key: 'l7d.resurface.clozeCount',
    params: { n: String(check.kept.length), m: String(check.dropped) },
  }
}

/** Rule 5: without a provider the feature is hidden and the rule based suggestions stay. */
export function clozeAvailable(provider: string | null | undefined): boolean {
  return typeof provider === 'string' && provider.trim() !== ''
}

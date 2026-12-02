/**
 * Prompt wording rules (spec 18.60 NDG-006). Neutral, short, a choice. Linted, not reviewed by eye.
 */

/** Rule 1: words that push. A prompt using any of these fails the lint. */
export const PRESSURE_WORDS = [
  'should',
  'must',
  'hurry',
  'last chance',
  "don't miss",
  'dont miss',
  'streak',
  'failed',
  'behind',
  'guilt',
  'guilty',
  'now or never',
  'يجب',
  'أسرع',
  'لا تفوّت',
  'تأخرت',
  'فشلت',
]

export interface PromptCopy {
  title: string
  body: string
  buttons: readonly string[]
}

export interface WordingProblem {
  field: 'title' | 'body' | 'buttons'
  problem: 'pressure_word' | 'too_long' | 'too_many_buttons' | 'no_choice'
  detail: string
}

/** Rule 2: two buttons at most. Rule 3: short. */
export const MAX_TITLE_CHARS = 60
export const MAX_BODY_CHARS = 140
export const MAX_BUTTONS = 2

/**
 * Rules 1 to 3 as a check a test can call. Rule 4's Arabic review is a human step; the Arabic pressure words are in
 * the list above so the same lint covers both languages rather than only the one it was written in.
 */
export function lintPrompt(copy: PromptCopy): WordingProblem[] {
  const problems: WordingProblem[] = []
  const lower = (s: string) => s.toLowerCase()
  for (const word of PRESSURE_WORDS) {
    if (lower(copy.title).includes(word)) {
      problems.push({ field: 'title', problem: 'pressure_word', detail: word })
    }
    if (lower(copy.body).includes(word)) {
      problems.push({ field: 'body', problem: 'pressure_word', detail: word })
    }
  }
  if (copy.title.length > MAX_TITLE_CHARS) {
    problems.push({ field: 'title', problem: 'too_long', detail: String(copy.title.length) })
  }
  if (copy.body.length > MAX_BODY_CHARS) {
    problems.push({ field: 'body', problem: 'too_long', detail: String(copy.body.length) })
  }
  if (copy.buttons.length > MAX_BUTTONS) {
    problems.push({
      field: 'buttons',
      problem: 'too_many_buttons',
      detail: String(copy.buttons.length),
    })
  }
  // Rule 3's other half: a prompt that offers no way out is not a choice.
  if (copy.buttons.length === 0) {
    problems.push({ field: 'buttons', problem: 'no_choice', detail: '0' })
  }
  return problems
}

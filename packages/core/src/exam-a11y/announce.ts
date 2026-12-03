import { formatNumber, type NumeralSystem } from '../exam-arabic/numerals'

/**
 * ARE-120: the screen reader exam flow. Each question is a labelled group, moving between questions
 * announces number and state, time warnings are assertive while autosave confirmations are throttled,
 * and the question map states answered, unanswered and flagged as text (spec 24.8).
 */
export interface Announcement {
  text: string
  politeness: 'assertive' | 'polite'
  deduped: boolean
}

/** Rule 1: question number of total, then prompt, then the answer control. */
export function questionGroupLabel(input: {
  index: number
  total: number
  prompt: string
  answered: boolean
  flagged: boolean
  language: 'ar' | 'en'
}): { label: string; role: 'group' } {
  const state =
    input.language === 'ar'
      ? input.answered
        ? 'تمت الإجابة'
        : 'بلا إجابة'
      : input.answered
        ? 'answered'
        : 'unanswered'
  const flag = input.flagged ? (input.language === 'ar' ? 'معلّم' : 'flagged') : ''
  const numerals: NumeralSystem = input.language === 'ar' ? 'arabic-indic' : 'western'
  const position =
    input.language === 'ar'
      ? `السؤال ${formatNumber(input.index, numerals)} من ${formatNumber(input.total, numerals)}`
      : `Question ${input.index} of ${input.total}`
  return { label: [position, state, flag, input.prompt].filter(Boolean).join('. '), role: 'group' }
}

/** Rule 2: a move announces the new number and its state, never the old one. */
export function navigationAnnouncement(input: {
  index: number
  total: number
  answered: boolean
  flagged: boolean
  language?: 'ar' | 'en'
}): Announcement {
  const language = input.language ?? 'en'
  const numerals: NumeralSystem = language === 'ar' ? 'arabic-indic' : 'western'
  const state =
    language === 'ar'
      ? input.answered
        ? 'تمت الإجابة'
        : 'بلا إجابة'
      : input.answered
        ? 'answered'
        : 'unanswered'
  const flag = input.flagged ? (language === 'ar' ? '، معلّم' : ', flagged') : ''
  const text =
    language === 'ar'
      ? `السؤال ${formatNumber(input.index, numerals)} من ${formatNumber(input.total, numerals)}، ${state}${flag}`
      : `Question ${input.index} of ${input.total}, ${state}${flag}`
  return { text, politeness: 'polite', deduped: false }
}

/** Rule 3: time warnings are assertive; autosave chatter is throttled to one a minute. */
export function announceEvent(
  kind: 'time_warning' | 'autosave' | 'submitted',
  lastAutosaveAt: number | null,
  now: number,
): Announcement {
  if (kind === 'time_warning') {
    return { text: 'Time warning', politeness: 'assertive', deduped: false }
  }
  if (kind === 'autosave') {
    const throttled = lastAutosaveAt !== null && now - lastAutosaveAt < 60_000
    return { text: throttled ? '' : 'Answer saved', politeness: 'polite', deduped: throttled }
  }
  return { text: 'Exam submitted', politeness: 'assertive', deduped: false }
}

/** Rule 4: map state is text, never colour alone. */
export function mapStateText(
  cells: readonly { index: number; answered: boolean; flagged: boolean }[],
): { text: string; answered: number; unanswered: number; flagged: number } {
  const answered = cells.filter((cell) => cell.answered).length
  const flagged = cells.filter((cell) => cell.flagged).length
  const unanswered = cells.length - answered
  return {
    text: `${answered} answered, ${unanswered} unanswered, ${flagged} flagged`,
    answered,
    unanswered,
    flagged,
  }
}

/** Rule 5: a dictation question offers the transcript alternative for deaf users. */
export function dictationAlternative(language: 'ar' | 'en'): {
  transcriptOffered: true
  markedAsDifferentSkill: true
  label: string
} {
  return {
    transcriptOffered: true,
    markedAsDifferentSkill: true,
    label:
      language === 'ar'
        ? 'بديل نصي للسؤال الصوتي'
        : 'Transcript alternative for this audio question',
  }
}

/**
 * Learning HUB: direction inside an exam (ARE-029, ARE-063, ARE-064).
 *
 * The one rule everything else hangs from: the exam surface follows the exam's
 * own content language, not the app's UI locale (ARE-063 rule 1). A learner
 * reading an Arabic paper in an English app still gets an RTL exam.
 *
 * Display only. The shared bidi helpers in `i18n` do the character work; this
 * file decides what an exam does with them.
 */
import type { TextDirection } from '../i18n/direction-rules'
import { isolate } from '../i18n/isolate'

function isArabic(language: string): boolean {
  const tag = language.trim().toLowerCase().replace('_', '-')
  return tag === 'ar' || tag.startsWith('ar-')
}

/**
 * The direction of the whole exam surface (ARE-063 rule 1). The UI locale is
 * accepted only so callers stop passing the wrong thing: it does not decide.
 */
export function examSurfaceDirection(examLanguage: string): TextDirection {
  return isArabic(examLanguage) ? 'rtl' : 'ltr'
}

export interface ExamNavPlacement {
  /** Question numbers stay on the inline-start side in both directions. */
  questionNumberSide: 'inline-start'
  /** Previous and next swap per LAN-004. */
  previousSide: 'start' | 'end'
  nextSide: 'start' | 'end'
  /** The timer and its chip are direction-neutral and stay where they are. */
  timerSide: 'end'
}

/**
 * Where the exam chrome sits (ARE-063 rule 2): question numbers always on the
 * inline-start side, and the two navigation buttons swapped in RTL so "next"
 * still means forward for the reader.
 */
export function examNavPlacement(direction: TextDirection): ExamNavPlacement {
  const rtl = direction === 'rtl'
  return {
    questionNumberSide: 'inline-start',
    previousSide: rtl ? 'end' : 'start',
    nextSide: rtl ? 'start' : 'end',
    timerSide: 'end',
  }
}

export interface ExamBlockPresentation {
  /** The `dir` the block renders with. */
  dir: TextDirection
  /** `left` only for a pure Latin block inside an RTL question (rule 3). */
  align: 'start' | 'left'
}

const HAS_ARABIC = /[\u0600-\u06ff]/
const HAS_LATIN = /[A-Za-z]/

/**
 * How one question block or answer option renders inside the exam (ARE-064
 * rule 3). A block with any Arabic in it takes the surface direction, because
 * that is the language of the question. A block that is pure Latin inside an RTL
 * question renders LTR and left-aligned rather than mirrored, so a vocabulary
 * pair or a code fragment reads the way it was written.
 */
export function examBlockPresentation(text: string, surface: TextDirection): ExamBlockPresentation {
  const arabic = HAS_ARABIC.test(text)
  if (!arabic && HAS_LATIN.test(text) && surface === 'rtl') return { dir: 'ltr', align: 'left' }
  return { dir: surface, align: 'start' }
}

/**
 * An interpolated value wrapped for rendering (ARE-064 rule 1). Every value that
 * goes into exam text crosses this boundary, so a Latin name inside an Arabic
 * sentence cannot reorder the punctuation around it.
 */
export function examInterpolation(value: string): string {
  return isolate(value)
}

/**
 * A whole sentence built from a template and its values, with each value
 * isolated first. Templates come from the catalogs; the values never do.
 */
export function examSentence(template: string, values: readonly string[]): string {
  return template.replace(/\{(\d+)\}/g, (whole, index: string) => {
    const value = values[Number(index)]
    return value === undefined ? whole : examInterpolation(value)
  })
}

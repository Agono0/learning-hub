/**
 * Socratic Escalation Ladder (Learning Sciences - Chi 2009; VanLehn 2011).
 *
 * Implements a 4-rung pedagogical scaffolding sequence for oral and conversational
 * retrieval practice:
 * Rung 1: Nudge (re-orient attention without leaking cues)
 * Rung 2: Structural/Phonemic Hint (first letter, syllable, word shape)
 * Rung 3: Partial Worked Example / Cloze (masked completion)
 * Rung 4: Full Solution with Re-derivation (ONLY unlocked after >= 1 attempt)
 */

export interface SocraticCardContext {
  topic: string
  prompt: string
  targetAnswer: string
  explanation?: string
}

export interface SocraticTurnInput {
  context: SocraticCardContext
  userTranscript: string
  currentRung: number // 1..4
  attemptCount: number
  history?: Array<{ role: 'user' | 'assistant'; text: string }>
}

export interface SocraticTurnOutput {
  spokenReply: string
  nextRung: number
  revealedAnswer: boolean
}

const HINT_REGEX = /\b(hint|clue|stuck|don'?t know|no idea|just tell|give up|answer|help)\b/i

/**
 * The same help requests in Arabic (spec 46.05 MTC-501, Arabic gap). JavaScript's `\b` only sees
 * ASCII letters, so the English pattern never fires on Arabic text. These patterns run on the
 * normalized text from `normalizeArabicForHints` and use Unicode letter boundaries instead.
 * Each entry is a regex source: hint, help, stuck, I don't know (three forms), no idea, tell me,
 * give up, and the answer word.
 */
const ARABIC_HINT_PATTERNS = [
  String.raw`تلميح(?:ة|ات)?`,
  String.raw`مساعدة`,
  String.raw`ساعدن[يى]`,
  String.raw`ساعديني`,
  String.raw`عالق[ةه]?`,
  String.raw`لا\s+اعرف`,
  String.raw`لا\s+اعلم`,
  String.raw`لا\s+ادري`,
  String.raw`لا\s+فكر[ةه]`,
  String.raw`استسلم`,
  String.raw`اخبرني|اخبريني`,
  String.raw`الاجاب[ةه]|الجواب`,
]

const ARABIC_HINT_REGEX = new RegExp(
  `(?<![\\p{L}\\p{M}])(?:${ARABIC_HINT_PATTERNS.join('|')})(?![\\p{L}\\p{M}])`,
  'u',
)

/**
 * Strips the marks that change how an Arabic word is written but not which word it is: harakat
 * and the superscript alef (U+064B to U+065F, U+0670), tatweel (U+0640), and the hamza and madda
 * forms of alef, which all fold to a bare alef. The hint patterns are written against this form.
 */
function normalizeArabicForHints(text: string): string {
  return text.replace(/[ً-ٰٟـ]/g, '').replace(/[أإآٱ]/g, 'ا')
}

const graphemeSegmenter =
  typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
    : null

/**
 * Splits text into the characters a reader sees: an Arabic letter with its harakat is one unit.
 * Code units and code points both split a letter from its mark, so the ladder counts and slices
 * by these units instead. Falls back to code points where `Intl.Segmenter` is missing.
 */
export function toGraphemes(text: string): string[] {
  if (!graphemeSegmenter) return Array.from(text)
  return Array.from(graphemeSegmenter.segment(text), (part) => part.segment)
}

/**
 * Whether a learner turn is a request for help rather than an attempt at the answer.
 *
 * One rule for both hosts: the ladder escalates on a help request, and a help request is not an
 * attempt, so it must not satisfy the generation guard that unlocks the full solution (spec 46.05
 * MTC-504). Exported so the voice-tutor page counts attempts exactly the way the ladder does,
 * instead of keeping a second copy of the pattern. Arabic and English requests both count.
 */
export function isHintRequestText(text: string): boolean {
  return HINT_REGEX.test(text) || ARABIC_HINT_REGEX.test(normalizeArabicForHints(text))
}

/** A turn in a tutor dialogue, as both the page and the ladder see it. */
export interface SocraticDialogueTurn {
  role: 'user' | 'assistant'
  text: string
}

/**
 * How many genuine retrieval attempts a dialogue contains: learner turns that are not help
 * requests. A learner who asks for a hint four times has made zero attempts, which is what the
 * generation guard needs to know.
 */
export function countSocraticAttempts(turns: readonly SocraticDialogueTurn[]): number {
  return turns.filter((t) => t.role === 'user' && !isHintRequestText(t.text)).length
}

/**
 * Creates a masked cloze string for the target answer. Counts and slices by grapheme, so an
 * Arabic letter is never cut from its harakat.
 * e.g., "Photosynthesis" -> "Photo______"
 * "Cellular Respiration" -> "Cellular Resp______"
 */
export function buildAnswerCloze(target: string): string {
  const clean = target.trim()
  if (!clean) return '______'

  const words = clean.split(/\s+/)
  if (words.length > 1) {
    const firstWord = words[0]!
    const rest = toGraphemes(words.slice(1).join(' '))
    const prefixLen = rest.length > 3 ? 3 : 1
    const prefix = rest.slice(0, prefixLen).join('')
    return `${firstWord} ${prefix}${'―'.repeat(Math.max(3, rest.length - prefixLen))}`
  }

  const chars = toGraphemes(clean)
  const prefixLen = Math.max(1, Math.min(4, Math.floor(chars.length / 3)))
  const prefix = chars.slice(0, prefixLen).join('')
  return `${prefix}${'―'.repeat(Math.max(3, chars.length - prefixLen))}`
}

/**
 * Evaluates the next Socratic turn deterministically using card/lesson context.
 * Guarantees zero cognitive offloading by refusing to reveal Rung 4 on zero attempts.
 */
export function evaluateSocraticTurn(input: SocraticTurnInput): SocraticTurnOutput {
  const { context, userTranscript, currentRung, attemptCount } = input
  const isHintRequest = isHintRequestText(userTranscript)
  const isInitial = !userTranscript.trim()

  const nextRung = isHintRequest ? Math.min(4, currentRung + 1) : currentRung

  if (isInitial) {
    return {
      spokenReply: `Let's explore "${context.topic}". Focus on this question: "${context.prompt}". In your own words, what comes to mind first?`,
      nextRung: 1,
      revealedAnswer: false,
    }
  }

  // Generation Guard: Prevent skipping straight to the answer without a genuine retrieval attempt
  if (nextRung === 4 && attemptCount === 0) {
    return {
      spokenReply: `Before I reveal the verified answer, make an active prediction. Even an educated guess strengthens recall. What is your intuition for "${context.prompt}"?`,
      nextRung: 2,
      revealedAnswer: false,
    }
  }

  const target = context.targetAnswer.trim()
  const targetChars = toGraphemes(target)
  const firstLetter = (targetChars[0] ?? '').toUpperCase()
  const cloze = buildAnswerCloze(target)

  switch (nextRung) {
    case 1:
      return {
        spokenReply: `Consider the fundamental mechanism: for "${context.prompt}", what core rule or definition applies here?`,
        nextRung: 1,
        revealedAnswer: false,
      }
    case 2:
      return {
        spokenReply: `Here is a structural hint: the target answer starts with "${firstLetter}" and has about ${targetChars.length} characters. Can you name it?`,
        nextRung: 2,
        revealedAnswer: false,
      }
    case 3:
      return {
        spokenReply: `Let's fill in the partial framework: "${cloze}". What completes this term?`,
        nextRung: 3,
        revealedAnswer: false,
      }
    case 4:
    default:
      return {
        spokenReply: `Here is the verified target: "${target}". To anchor it permanently: what core concept makes "${target}" the right solution for "${context.prompt}"?`,
        nextRung: 4,
        revealedAnswer: true,
      }
  }
}

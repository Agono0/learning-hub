/**
 * Read aloud and the sentence it is speaking (spec 18/07 RAX-005).
 *
 * Speech engines report where they are as a character offset into the string they were given, which is only
 * useful if the page knows which sentence that offset falls in. So the text is split once, the split keeps
 * each sentence's offsets in the original string, and a spoken offset maps back to a sentence without a
 * second copy of the text. Collapsed and hidden blocks never enter the string at all: a screen reader that
 * reads a closed disclosure is worse than one that reads nothing.
 */

export interface Sentence {
  text: string
  /** Offset of the sentence's first character in the source text. */
  start: number
  /** Offset just past its last character. */
  end: number
}

/** Full stops that end a sentence in the scripts the reader carries: Latin, Arabic, Urdu, CJK. */
const TERMINATORS = new Set(['.', '!', '?', '؟', '۔', '。', '！', '？', '…'])
/** Characters that may follow a terminator and still belong to the same sentence (a closing quote, a bracket). */
const TRAILING = new Set(['"', "'", '”', '’', ')', ']', '»'])
/** Abbreviations that end with a full stop and do not end a sentence. */
const ABBREVIATIONS = new Set([
  'mr',
  'mrs',
  'ms',
  'dr',
  'prof',
  'e.g',
  'i.e',
  'etc',
  'vs',
  'fig',
  'no',
  'al',
])

/**
 * Splits text into sentences with their offsets. A terminator ends a sentence when the character after it is
 * whitespace or the end of the text, and when the word before it is not a known abbreviation. A run of
 * whitespace between sentences is not part of either.
 */
export function splitSentences(text: string): Sentence[] {
  const out: Sentence[] = []
  const push = (start: number, end: number) => {
    const raw = text.slice(start, end)
    const trimmed = raw.trim()
    if (trimmed === '') return
    const lead = raw.length - raw.trimStart().length
    const from = start + lead
    out.push({ text: trimmed, start: from, end: from + trimmed.length })
  }
  let start = 0
  let i = 0
  while (i < text.length) {
    const ch = text[i]!
    if (ch === '\n') {
      // A blank line is always a break; a single newline inside a paragraph is a space for speech.
      push(start, i)
      start = i + 1
      i += 1
      continue
    }
    if (TERMINATORS.has(ch)) {
      let j = i + 1
      while (j < text.length && TRAILING.has(text[j]!)) j += 1
      const next = text[j]
      const atBreak = next === undefined || /\s/.test(next)
      if (atBreak && !endsWithAbbreviation(text.slice(start, i))) {
        push(start, j)
        start = j
        i = j
        continue
      }
      i = j
      continue
    }
    i += 1
  }
  push(start, text.length)
  return out
}

function endsWithAbbreviation(before: string): boolean {
  const word = before.trim().split(/\s+/).pop() ?? ''
  return ABBREVIATIONS.has(word.toLowerCase().replace(/\.$/, ''))
}

/** The index of the sentence a spoken character offset falls in, or -1 when the text is empty. */
export function sentenceAt(sentences: Sentence[], offset: number): number {
  if (sentences.length === 0) return -1
  if (offset <= sentences[0]!.start) return 0
  let low = 0
  let high = sentences.length - 1
  let found = sentences.length - 1
  while (low <= high) {
    const mid = (low + high) >> 1
    const s = sentences[mid]!
    if (s.end > offset) {
      found = mid
      high = mid - 1
    } else {
      low = mid + 1
    }
  }
  return found
}

export interface SpeechBlock {
  text: string
  /** Hidden from the reader (a closed disclosure, an off-screen duplicate, an excluded answer). */
  hidden?: boolean
  /** A collapsed disclosure: present, but not on the page until it is opened. */
  collapsed?: boolean
}

/**
 * The text speech is allowed to read: the visible blocks, joined by a blank line so the splitter treats each
 * block as at least one sentence. The per-block boundaries are kept so a highlight can be placed on the block
 * the sentence came from.
 */
export interface SpeechText {
  text: string
  sentences: Sentence[]
  /** For each sentence, the index of the block it came from. */
  blockOf: number[]
}

export function speechText(blocks: SpeechBlock[]): SpeechText {
  const parts: string[] = []
  const blockOf: number[] = []
  const sentences: Sentence[] = []
  let offset = 0
  blocks.forEach((block, index) => {
    if (block.hidden || block.collapsed) return
    const body = block.text.replace(/\s+/g, ' ').trim()
    if (body === '') return
    if (parts.length > 0) offset += 2 // the blank line between blocks
    parts.push(body)
    for (const s of splitSentences(body)) {
      sentences.push({ text: s.text, start: s.start + offset, end: s.end + offset })
      blockOf.push(index)
    }
    offset += body.length
  })
  return { text: parts.join('\n\n'), sentences, blockOf }
}

export interface SpokenHighlight {
  /** Index into the speech text's sentences. */
  sentence: number
  /** Index of the block the sentence sits in. */
  block: number
  text: string
}

/** Where the spoken offset is, in a form the page can mark. Null when there is nothing to read. */
export function spokenHighlight(speech: SpeechText, offset: number): SpokenHighlight | null {
  const sentence = sentenceAt(speech.sentences, offset)
  if (sentence < 0) return null
  return {
    sentence,
    block: speech.blockOf[sentence] ?? 0,
    text: speech.sentences[sentence]!.text,
  }
}

/** The read aloud controls, in the order the toolbar shows them. */
export interface SpeechControl {
  id: 'play' | 'speed' | 'voice' | 'annotations'
  labelKey: string
  /** The key that toggles play while the reader has focus, per RAX-005 rule 1. */
  key?: string
}

export const SPEECH_CONTROLS: readonly SpeechControl[] = [
  { id: 'play', labelKey: 'l6.reader.tts.play', key: 'space' },
  { id: 'speed', labelKey: 'l6.reader.tts.speed' },
  { id: 'voice', labelKey: 'l6.reader.tts.voice' },
  { id: 'annotations', labelKey: 'l6.reader.tts.annotations' },
]

/** The speeds offered, slowest first. */
export const SPEECH_RATES = [0.75, 1, 1.25, 1.5, 2] as const

/** The rate to run at, clamped to the offered list's range so a stored odd value cannot break speech. */
export function speechRate(stored: unknown): number {
  const n = typeof stored === 'number' ? stored : Number(stored)
  if (!Number.isFinite(n)) return 1
  const min = SPEECH_RATES[0]!
  const max = SPEECH_RATES[SPEECH_RATES.length - 1]!
  return Math.min(max, Math.max(min, n))
}

/**
 * What "read annotations" says for a page: each note's quote, then its note. Nothing when the page has none,
 * which is a sentence in itself rather than silence.
 */
export function annotationsSpeech(annotations: { quote: string; note?: string | null }[]): string {
  if (annotations.length === 0) return ''
  return annotations
    .map((a) => {
      const quote = a.quote.replace(/\s+/g, ' ').trim()
      const note = (a.note ?? '').replace(/\s+/g, ' ').trim()
      return note === '' ? quote : `${quote} ${note}`
    })
    .filter((line) => line !== '')
    .join('\n\n')
}

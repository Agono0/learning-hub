/**
 * Hands-free voice commands (MTC-405, MTC-406 rule 4).
 *
 * The studio used `transcript.includes('good')`, so any answer containing the word graded
 * the card, and "showing" revealed it. A command is now only recognised as a whole word at
 * the START of the transcript, which is how a learner actually speaks one ("good", "show
 * answer", "again please"), and never from the middle of a spoken answer.
 */

export type SpeechCommand =
  'reveal' | 'grade_again' | 'grade_hard' | 'grade_good' | 'grade_easy' | 'skip'

const COMMANDS: ReadonlyArray<readonly [readonly string[], SpeechCommand]> = [
  [['reveal', 'flip', 'show'], 'reveal'],
  [['easy'], 'grade_easy'],
  [['good'], 'grade_good'],
  [['hard'], 'grade_hard'],
  [['again', 'repeat'], 'grade_again'],
  [['skip'], 'skip'],
]

/** How many leading words may carry a command ("show me the answer" still reveals). */
export const SPEECH_COMMAND_MAX_WORDS = 4

/** Lower-cased word tokens, with punctuation dropped. */
function words(transcript: string): string[] {
  return transcript
    .toLowerCase()
    .split(/[^\p{L}\p{N}']+/u)
    .filter((w) => w.length > 0)
}

/**
 * The command a transcript asks for, or null.
 *
 * Only the leading words are considered, and only up to `SPEECH_COMMAND_MAX_WORDS` of them,
 * so a spoken answer that happens to contain a command word grades nothing.
 */
export function parseSpeechCommand(transcript: string): SpeechCommand | null {
  const head = words(transcript).slice(0, SPEECH_COMMAND_MAX_WORDS)
  if (head.length === 0) return null
  const first = head[0]!
  for (const [aliases, command] of COMMANDS) {
    if (aliases.includes(first)) return command
  }
  return null
}

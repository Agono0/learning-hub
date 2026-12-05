/** The most transcript characters sent to the grader. */
export const FEYNMAN_TRANSCRIPT_LIMIT = 16000

export interface FeynmanMessage {
  role: string
  content: string
}

/**
 * The teach-back transcript for the grader. When it is over the limit the END is kept: the learner's
 * last explanation is the part most likely to repair earlier gaps. Empty messages are dropped, so a
 * session with nothing said yields an empty string.
 */
export function buildFeynmanTranscript(
  messages: readonly FeynmanMessage[],
  limit = FEYNMAN_TRANSCRIPT_LIMIT,
): string {
  const text = messages
    .filter((m) => typeof m.content === 'string' && m.content.trim() !== '')
    .map((m) => `${m.role === 'user' ? 'Learner' : 'Student-questioner'}: ${m.content}`)
    .join('\n')
  return text.length > limit ? text.slice(text.length - limit) : text
}

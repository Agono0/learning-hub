/**
 * ARE-125: hearing accommodations in exams. Nothing depends on hearing: dictation has a transcript
 * variant, every audio cue has a visual twin, and audio without a transcript fails the content health
 * check (spec 24.8).
 */
/** Rule 1: the transcript variant is a different skill and is labelled as such. */
export function dictationVariant(question: { id: string; hasTranscript: boolean }): {
  usable: boolean
  skill: 'listening' | 'reading'
  reason: string
} {
  return question.hasTranscript
    ? { usable: true, skill: 'reading', reason: 'transcript_available' }
    : { usable: false, skill: 'listening', reason: 'no_transcript' }
}

/** Rule 2: time warnings and completions never rely on sound. */
export function cue(kind: 'time_warning' | 'submitted'): {
  kind: 'time_warning' | 'submitted'
  sound: false
  visualBanner: true
  haptic: true
} {
  return { kind, sound: false, visualBanner: true, haptic: true }
}

/** Rule 3: an audio question with no transcript fails the health check. */
export function audioHealthCheck(
  content: readonly { id: string; hasAudio: boolean; hasTranscript: boolean }[],
): {
  failures: string[]
  passes: boolean
} {
  const failures = content
    .filter((item) => item.hasAudio && !item.hasTranscript)
    .map((item) => item.id)
  return { failures, passes: failures.length === 0 }
}

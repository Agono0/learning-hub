/**
 * Message keys owned by lane `are-sitting` for the two things the sitting screen grew
 * (spec 24/15 ARE-174 to ARE-181 oral and practical exams, 24/18 ARE-196 to ARE-202 exam
 * integrity, 24/72 ARE-540 to ARE-543 proctoring consent).
 *
 * The integrity half is written so a learner can read what happens to them and what never
 * does: every line names a thing, and the never-collected list is itemised because the spec
 * says it must be (ARE-540 rule 2). No line claims a capability the app does not have
 * (ARE-202 rule 3), and the decline path carries no persuasion (ARE-541 rule 2).
 *
 * Add this lane's keys here, in both locales, and nowhere else. Keys must be unique across
 * the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  // ── The deadline: an answer that arrived after the sitting ended ──────────
  'exam.sitting.deadlinePassed': 'Time ran out for this sitting. Your answer was not saved.',
  // ── Integrity: the disclosure before the sitting starts ──────────────────
  'exam.integrity.sheet.title': 'Before you start: what this sitting records',
  'exam.integrity.mode.allow': 'This exam records nothing about how you sit it.',
  'exam.integrity.mode.warn':
    'This exam records when you leave the app for more than five seconds, and shows the count to your teacher.',
  'exam.integrity.mode.end':
    'This exam ends the sitting if you leave the app for more than five seconds. Your answers stay saved.',
  'exam.integrity.sheet.collectedTitle': 'What is recorded',
  'exam.integrity.sheet.neverTitle': 'What is never recorded',
  'exam.integrity.collected.focus': 'When you leave the app, and for how long. Nothing else.',
  'exam.integrity.never.camera': 'No camera, and no photographs.',
  'exam.integrity.never.microphone': 'No microphone.',
  'exam.integrity.never.screen': 'No screen recording and no screenshots.',
  'exam.integrity.never.otherApps': 'Nothing from other apps, and no app names.',
  'exam.integrity.never.keystrokes': 'No keystrokes, and nothing you type outside an answer.',
  'exam.integrity.never.clipboard': 'Nothing from your clipboard.',
  'exam.integrity.consent.agree': 'Record it, and start',
  'exam.integrity.consent.decline': 'Continue without recording',
  'exam.integrity.sheet.noPressure':
    'Either answer is fine. Declining is not shared with anyone else in the workspace.',
  'exam.integrity.statement.default':
    'I will answer this paper myself, without help, and I understand that leaving the app is recorded.',
  'exam.integrity.declinedNotice':
    'This sitting records nothing: you declined the integrity signals, so none are being kept.',
  'exam.integrity.notice.recording': 'Focus signals on. Times you left the app: {count}.',
  'exam.integrity.signalsNotProof':
    'These are signals to look at, not proof of anything. They never change a score on their own.',

  // ── Oral answers: the recorder, the transcript, the retention ────────────
  'exam.oral.title': 'Speak your answer',
  'exam.oral.speakQuestion': 'Read the question aloud',
  'exam.oral.unavailable':
    'This browser has no speech support, so answers here are typed instead. Nothing is recorded.',
  'exam.oral.record': 'Start recording',
  'exam.oral.stop': 'Stop and keep this take',
  'exam.oral.rerecord': 'Record again',
  'exam.oral.state.idle': 'Not started',
  'exam.oral.state.recording': 'Recording',
  'exam.oral.state.recorded': 'Take kept on this device',
  'exam.oral.playable': 'Ready to play back here',
  'exam.oral.transcript': 'What you said (optional, and what a grader on another device reads)',
  'exam.oral.retention.title': 'Keep this recording',
  'exam.oral.retention.keep': 'Until I delete it',
  'exam.oral.retention.afterGrading': 'Delete it after grading',
  'exam.oral.retention.days': 'Delete it after {days} days',
  'exam.oral.save': 'Save this answer',
  'exam.oral.saved': 'Answer saved',
  'exam.oral.neverAudio':
    'Question {id}: the recording stays on this device. The answer row keeps a reference, never the audio.',

  // ── Oral grading: the rubric beside the answer ───────────────────────────
  'exam.oral.grading.title': 'Grade the spoken answers',
  'exam.oral.grading.summary': '{marked} of {total} marked',
  'exam.oral.grading.question': 'Question {id}',
  'exam.oral.grading.noTranscript': 'No transcript was typed for this answer.',
  'exam.oral.grading.mediaGone': 'The recording was deleted. The answer and its mark stay.',
  'exam.oral.grading.mediaHere': 'The recording is on the device that made it.',
  'exam.oral.grading.choose': 'Choose a level',
  'exam.oral.grading.comment': 'Comment on this criterion',
  'exam.oral.grading.save': 'Save this mark',
  'exam.oral.grading.mark': '{points} of {max}',
  'exam.oral.grading.incomplete': 'some criteria are unmarked',
  'exam.oral.grading.notAutomatic':
    'A rubric mark is a person’s judgement. It is stored with the rubric it was made against, and editing the rubric later does not change it.',
  'exam.oral.grading.failed':
    'That mark was not saved. The answer still shows the mark it had before.',
}

/**
 * The passage gate for the Free Recall page (RPR-101): a passage must be at least 40 characters once
 * trimmed before the learner can leave the edit phase. The threshold lives here so the label, the
 * button state and the test all read one number instead of three copies of 40.
 */
export const MIN_PASSAGE_LENGTH = 40

/** Whether a passage is long enough to study: trimmed length, so padding never counts. */
export function canStartStudy(text: string): boolean {
  return text.trim().length >= MIN_PASSAGE_LENGTH
}

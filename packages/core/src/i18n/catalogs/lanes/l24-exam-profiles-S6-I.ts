/**
 * Exam profile keys added by section 6 slice I: the Duplicate action that wires ARE-018's copy rule
 * (`core/exam-profiles/duplicate.ts`) to a button. Registered by the section's shared-edit commit,
 * so this slice never touches the catalog aggregators.
 */
export const en: Record<string, string> = {
  'exam.profiles.confirmTemplate': 'Confirm weekly template replacement',
  'exam.profiles.planProgress': 'Plan progress',
  'exam.profiles.planningMode': 'Planning mode',
  'exam.profiles.duplicate': 'Duplicate',
  'exam.profiles.duplicate.done':
    '{name} is saved as a separate copy. Editing it never changes the original.',
  'exam.profiles.duplicate.failed': 'The copy could not be made.',
}

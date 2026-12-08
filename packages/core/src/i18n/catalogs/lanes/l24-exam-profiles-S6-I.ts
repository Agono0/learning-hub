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
  'exam.prep.mode.guided': 'Guided plan',
  'exam.prep.mode.advanced': 'Advanced',
  'exam.prep.controls.title': 'Your exam',
  'exam.prep.savedExam': 'Saved exam',
  'exam.prep.chooseDate': 'Choose an exam date…',
  'exam.prep.anyDate': 'Or any date',
  'exam.prep.perDay': 'Reviews per study day',
  'exam.prep.targetRecall': 'Target recall (%)',
  'exam.prep.restDays': 'Rest days',
  'exam.prep.cramMode': 'Cram mode',
  'exam.prep.rankByGain': 'Rank what is left by gain per minute',
  'exam.prep.cramWindow': 'Cram window (days before the exam)',
  'exam.prep.dateNote':
    'A date counts through the end of that day. The schedule is a suggestion from a model. It does not review anything for you.',
  'exam.prep.empty.title': 'Pick an exam date',
  'exam.prep.empty.body':
    'Choose a saved exam or any date to see a day-by-day review schedule toward it.',
  'exam.prep.working': 'Working it out…',
  'exam.prep.buildFailed': 'Could not build the schedule. Check the date and try again.',
  'exam.prep.nothingStudied':
    'You have not studied any of these cards yet, so there is nothing to schedule.',
  'exam.prep.datePassed': 'This date has passed. There is nothing to schedule.',
  'exam.prep.baseline': 'No more reviews',
  'exam.prep.planned': 'If all planned reviews are made',
  'exam.prep.plannedReviews': 'Planned reviews',
  'exam.prep.belowTarget': 'Cards below {target}',
  'exam.prep.overLimit':
    'Some days had more useful reviews than the daily limit. Raising the limit would add them.',
  'exam.prep.cram.title': 'Cram mode',
  'exam.prep.days.title': 'Day by day',
  'exam.prep.days.note':
    "The percentage on each day is the model's average exam-day recall after that day's reviews, if all of them are made and remembered.",
}

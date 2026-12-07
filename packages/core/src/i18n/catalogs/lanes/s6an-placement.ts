/**
 * Message keys owned by section 6 slice S6-AN: the learner placement check (ONB-1, LMS-081).
 *
 * The screen also reads the `placement.*` keys S6-J already wrote in `./s6j-product-areas` (title,
 * body, start, skip, item, result, noBank, already, retake); this lane adds only what those do not
 * say. Keys must be unique across the whole catalog (`packages/core/tests/i18n-lanes.test.ts`). The
 * registration in `./en-lanes`, `./ar-lanes` and `./files` is a generated, shared file the section
 * orchestra applies once (see SHARED-EDITS-S6-AN.md), so until that lands `t()` returns the key.
 */
export const en: Record<string, string> = {
  'placementCheck.meta':
    '{count, plural, zero {no questions} one {# question} two {# questions} few {# questions} many {# questions} other {# questions}}, about {minutes, plural, zero {# minutes} one {# minute} two {# minutes} few {# minutes} many {# minutes} other {# minutes}}',
  'placementCheck.skipNote':
    'Skipping starts the course at its first lesson. Nothing is saved when you skip.',
  'placementCheck.multiHint': 'Choose every answer that applies.',
  'placementCheck.true': 'True',
  'placementCheck.false': 'False',
  'placementCheck.submit': 'See where I start',
  'placementCheck.submitting': 'Placing you…',
  'placementCheck.answerOne': 'Answer at least one question before you finish.',
  'placementCheck.result.count': '{right} of {total} right',
  'placementCheck.result.byUnit': 'By unit',
  'placementCheck.result.unitLine': '{unit}: {right} of {asked}',
  'placementCheck.note.rough':
    'A short check is a rough placement. It counts the questions you got right in each unit. It does not measure speed or effort, and it gives no grade.',
  'placementCheck.note.adjusts': 'The plan adjusts as you work.',
  'placementCheck.note.opens':
    'No lesson is locked. Every published lesson stays open; the placement only changes which lessons the plan schedules first.',
  'placementCheck.skipped.title': 'You skipped the check',
  'placementCheck.skipped.body': 'The course starts at its first lesson. Nothing was saved.',
  'placementCheck.skipped.start': 'Start at {lesson}',
  'placementCheck.retake.button': 'Take the check again',
  'placementCheck.back': 'Back to the course',
  'placementCheck.noCourse': 'Open this page from a course.',
  'placementCheck.notOpen': 'This course is not open yet, so there is nothing to place you in.',
  'placementCheck.tooSoon': 'The check can be taken again after {date}.',
  'placementCheck.loadFailed': 'The placement check could not be loaded.',
  'placementCheck.submitFailed': 'Your answers could not be saved. Try again.',
  'placementCheck.plan.note':
    'Your plan starts at {unit}, where your placement check put you. Earlier units come after it, and every lesson stays open.',
  'placementCheck.link': 'Not sure where to start? Take the short placement check.',
  'placementCheck.link.done': 'Your placement: {unit}. See it or take the check again.',
}

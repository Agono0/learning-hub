/**
 * The bridge between a parsed course and the two publish checks.
 *
 * The checklist (`@learning-hub/core/authoring/publish-check`) and the link check
 * (`@learning-hub/core/authoring/link-check`) read a lesson draft: a title, its objectives, its
 * exercises with their answer keys, a duration, a language tag and every text field the placeholder
 * scan looks at. The studio holds an LHCF course. This module is the one place that turns one into
 * the other, so a field added to a lesson is handled here instead of in each panel that reads a
 * lesson.
 *
 * Nothing here decides whether a lesson may publish; it only says what the lesson contains. A
 * lesson whose exercises carry no answer key is passed through with none, and the checklist is what
 * fails it.
 */
import type { LhcfCourse, LhcfLesson } from '@learning-hub/core/curriculum'
import type { Exercise, LessonDraft } from '@learning-hub/core/authoring/publish-check'

type LhcfExercise = LhcfLesson['exercises'][number]

const BLANK = /\{\{([^{}]+)\}\}/g

/** A cloze blank's accepted answers are `{{first|other}}`; the first one is the answer key. */
function clozeAnswers(text: string): string[] {
  const out: string[] = []
  for (const match of text.matchAll(BLANK)) out.push(match[1]!.split('|')[0]!.trim())
  return out
}

/**
 * The answer key of one exercise, and which of the checklist's four kinds it is. `free-text` is the
 * only kind the checklist excuses from needing an answer, so it is kept for the two exercise types
 * that are graded against a rubric or by hand.
 */
function answersOf(exercise: LhcfExercise): { kind: Exercise['kind']; correctAnswers: string[] } {
  switch (exercise.type) {
    case 'mcq':
      return { kind: 'choice', correctAnswers: [exercise.options.at(exercise.answer) ?? ''] }
    case 'multi':
      return {
        kind: 'choice',
        correctAnswers: exercise.answers.map((index) => exercise.options.at(index) ?? ''),
      }
    case 'truefalse':
      return { kind: 'choice', correctAnswers: [String(exercise.answer)] }
    case 'numeric':
      return { kind: 'choice', correctAnswers: [String(exercise.answer)] }
    case 'typein':
      return { kind: 'choice', correctAnswers: [...exercise.answers] }
    case 'cloze':
      return { kind: 'choice', correctAnswers: clozeAnswers(exercise.text) }
    case 'ordering':
      return { kind: 'ordering', correctAnswers: [...exercise.items] }
    case 'parsons':
      return { kind: 'ordering', correctAnswers: [...exercise.lines] }
    case 'matching':
      return {
        kind: 'match',
        correctAnswers: exercise.pairs.map((pair) => `${pair.left} → ${pair.right}`),
      }
    case 'categorize':
      return {
        kind: 'match',
        correctAnswers: exercise.categories.flatMap((category) =>
          category.items.map((item) => `${category.name}: ${item}`),
        ),
      }
    case 'code':
      return {
        kind: 'choice',
        correctAnswers: [
          ...(exercise.solution ? [exercise.solution] : []),
          ...(exercise.tests ?? []).map((test) => JSON.stringify(test.expected)),
        ],
      }
    case 'freetext':
      return { kind: 'free-text', correctAnswers: [] }
  }
}

/** The draft the publish checklist reads, built from one lesson and the course that holds it. */
export function lessonDraftOf(lesson: LhcfLesson, course: LhcfCourse): LessonDraft {
  const exercises = lesson.exercises.map((exercise, index) => ({
    id: exercise.id ?? `${lesson.slug}-${index + 1}`,
    ...answersOf(exercise),
  }))
  // Every text the placeholder scan reads: the author's own words, not the learner's answers.
  const texts = [
    lesson.title,
    lesson.objective,
    lesson.summary ?? '',
    ...lesson.theory.map((section) => `${section.heading ?? ''}\n${section.body}`),
    ...lesson.workedExamples.flatMap((example) => [
      example.title ?? '',
      example.problem,
      ...example.steps,
      example.answer ?? '',
    ]),
    ...lesson.keyTerms.flatMap((term) => [term.term, term.definition]),
    ...lesson.resources.map((resource) => resource.title),
    ...lesson.exercises.flatMap((exercise) => [exercise.prompt, exercise.explanation ?? '']),
    ...lesson.reflection,
  ]
  return {
    title: lesson.title,
    objectives: [lesson.objective],
    exercises,
    durationMinutes: lesson.estMinutes ?? null,
    language: course.language ?? null,
    texts,
  }
}

/** Every link a lesson names, in the order it appears, once each. */
export function externalLinksOf(lesson: LhcfLesson): string[] {
  return [...new Set(lesson.resources.map((resource) => resource.url))]
}

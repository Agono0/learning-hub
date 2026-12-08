/**
 * Course outline (spec 20/21 syllabus, LMS-208). Pure logic: no I/O, no clock, no access
 * decision. The course page, the Markdown export and the authoring audit all read this one
 * outline, so the syllabus a learner sees and the syllabus an author exports cannot disagree.
 * `locked` arrives from the caller; this module never decides who may open a lesson.
 */

export interface OutlineLessonInput {
  id: number
  title: string
  type?: string | null
  objective?: string | null
  estMinutes?: number | null
  /** Card count for the lesson. */
  exercises?: number | null
  locked?: boolean
  /** The learner's state, as the caller read it. This module never infers it. */
  status?: string | null
}

export interface OutlineModuleInput {
  id: number
  title: string
  lessons: OutlineLessonInput[]
}

export type OutlineLessonStatus = 'not_started' | 'in_progress' | 'completed'

export interface OutlineLesson {
  id: number
  /** 1-based position in the whole course, so the export reads as one sequence. */
  position: number
  title: string
  type: string
  objective: string | null
  estMinutes: number | null
  cardCount: number
  locked: boolean
  status: OutlineLessonStatus
}

export interface OutlineModule {
  id: number
  position: number
  title: string
  lessonCount: number
  cardCount: number
  estMinutes: number
  lessons: OutlineLesson[]
}

export interface CourseOutline {
  title: string
  moduleCount: number
  lessonCount: number
  cardCount: number
  estMinutes: number
  modules: OutlineModule[]
}

export type OutlineFindingCode =
  | 'no_modules'
  | 'empty_module'
  | 'untitled_module'
  | 'lesson_without_cards'
  | 'lesson_without_objective'
  | 'duplicate_lesson_title'

export type OutlineSeverity = 'blocking' | 'warning' | 'note'

export interface OutlineFinding {
  code: OutlineFindingCode
  severity: OutlineSeverity
  moduleId: number | null
  lessonId: number | null
  /**
   * The values the message names, so a reader's catalog can word the code (#7903). `message` stays
   * beside them: the API body and the log line are English, and a client with no catalog for the
   * code keeps the sentence rather than showing a dotted key.
   */
  params?: { title?: string; position?: number; first?: number }
  message: string
}

/** Unknown or missing statuses read as not started; the caller's value is never widened. */
function readStatus(value: string | null | undefined): OutlineLessonStatus {
  return value === 'completed' || value === 'in_progress' ? value : 'not_started'
}

function positive(value: number | null | undefined): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.round(value) : 0
}

/** Builds the syllabus from the course's modules. Counts are summed, never taken from a caller. */
export function buildCourseOutline(input: {
  title: string
  modules: OutlineModuleInput[]
}): CourseOutline {
  let position = 0
  const modules: OutlineModule[] = input.modules.map((module, index) => {
    const lessons: OutlineLesson[] = module.lessons.map((lesson) => {
      position += 1
      return {
        id: lesson.id,
        position,
        title: lesson.title,
        type: lesson.type ?? 'lesson',
        objective: lesson.objective ?? null,
        estMinutes: lesson.estMinutes ?? null,
        cardCount: positive(lesson.exercises),
        locked: Boolean(lesson.locked),
        status: readStatus(lesson.status),
      }
    })
    return {
      id: module.id,
      position: index + 1,
      title: module.title,
      lessonCount: lessons.length,
      cardCount: lessons.reduce((sum, lesson) => sum + lesson.cardCount, 0),
      estMinutes: lessons.reduce((sum, lesson) => sum + positive(lesson.estMinutes), 0),
      lessons,
    }
  })
  return {
    title: input.title,
    moduleCount: modules.length,
    lessonCount: position,
    cardCount: modules.reduce((sum, module) => sum + module.cardCount, 0),
    estMinutes: modules.reduce((sum, module) => sum + module.estMinutes, 0),
    modules,
  }
}

/**
 * Structural checks on an outline. A `blocking` finding means the course has no syllabus at all;
 * the others are what an author would fix next. Nothing here reads or changes learner records.
 */
export function auditCourseOutline(outline: CourseOutline): OutlineFinding[] {
  const findings: OutlineFinding[] = []
  if (outline.modules.length === 0) {
    findings.push({
      code: 'no_modules',
      severity: 'blocking',
      moduleId: null,
      lessonId: null,
      message: 'The course has no modules, so it has no syllabus.',
    })
  }
  const firstSeen = new Map<string, number>()
  for (const module of outline.modules) {
    if (module.title.trim() === '') {
      findings.push({
        code: 'untitled_module',
        severity: 'warning',
        moduleId: module.id,
        lessonId: null,
        params: { position: module.position },
        message: `Module ${module.position} has no title.`,
      })
    }
    if (module.lessons.length === 0) {
      findings.push({
        code: 'empty_module',
        severity: 'warning',
        moduleId: module.id,
        lessonId: null,
        params: { title: module.title.trim() || `Module ${module.position}` },
        message: `${module.title.trim() || `Module ${module.position}`} has no lessons.`,
      })
    }
    for (const lesson of module.lessons) {
      if (lesson.cardCount === 0) {
        findings.push({
          code: 'lesson_without_cards',
          severity: 'warning',
          moduleId: module.id,
          lessonId: lesson.id,
          params: { title: lesson.title },
          message: `${lesson.title} has no cards, so there is nothing to do in it.`,
        })
      }
      if (!lesson.objective || lesson.objective.trim() === '') {
        findings.push({
          code: 'lesson_without_objective',
          severity: 'note',
          moduleId: module.id,
          lessonId: lesson.id,
          params: { title: lesson.title },
          message: `${lesson.title} states no objective.`,
        })
      }
      const key = lesson.title.trim().toLowerCase()
      if (key === '') continue
      const first = firstSeen.get(key)
      if (first === undefined) {
        firstSeen.set(key, lesson.position)
      } else {
        findings.push({
          code: 'duplicate_lesson_title',
          severity: 'note',
          moduleId: module.id,
          lessonId: lesson.id,
          params: { title: lesson.title, first },
          message: `${lesson.title} appears more than once (first at lesson ${first}).`,
        })
      }
    }
  }
  return findings
}

/** The syllabus as Markdown, for the export and for pasting into a plan or a doc. */
export function outlineToMarkdown(outline: CourseOutline, findings: OutlineFinding[] = []): string {
  const lines: string[] = [
    `# ${outline.title}`,
    '',
    `${outline.moduleCount} modules, ${outline.lessonCount} lessons, ${outline.cardCount} cards, about ${outline.estMinutes} minutes.`,
    '',
  ]
  for (const module of outline.modules) {
    lines.push(`## ${module.position}. ${module.title}`, '')
    for (const lesson of module.lessons) {
      const bits = [`${lesson.cardCount} ${lesson.cardCount === 1 ? 'card' : 'cards'}`]
      if (lesson.estMinutes) bits.push(`~${lesson.estMinutes} min`)
      lines.push(`- ${lesson.position}. ${lesson.title} (${bits.join(', ')})`)
    }
    lines.push('')
  }
  if (findings.length > 0) {
    lines.push('## Outline checks', '')
    for (const finding of findings) lines.push(`- ${finding.severity}: ${finding.message}`)
    lines.push('')
  }
  return lines.join('\n')
}

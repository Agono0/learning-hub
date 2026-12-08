/**
 * Reading a syllabus back in (spec 20/21, LMS-208). Pure logic: no I/O, no clock, no access
 * decision, and no writes. The Markdown that `outlineToMarkdown` writes is the Markdown this reads,
 * so a course can be exported, edited in any text editor and compared against the course it came
 * from before anyone commits to changing it.
 */

export interface ParsedLesson {
  title: string
  cardCount: number | null
  estMinutes: number | null
}

export interface ParsedModule {
  title: string
  lessons: ParsedLesson[]
}

export interface ParsedOutline {
  title: string | null
  modules: ParsedModule[]
}

export type ImportFindingCode =
  | 'no_title'
  | 'no_modules'
  | 'lesson_outside_module'
  | 'empty_lesson_title'
  | 'unreadable_line'

/**
 * Every code a reader can be handed, so a surface that words a finding from its code can be held to
 * the whole list (#7903).
 */
export const IMPORT_FINDING_CODES: readonly ImportFindingCode[] = [
  'no_title',
  'no_modules',
  'lesson_outside_module',
  'empty_lesson_title',
  'unreadable_line',
]

export interface ImportFinding {
  code: ImportFindingCode
  line: number
  /**
   * The values the message names, so a reader's catalog can word the code (#7903). `message` stays
   * beside them: the API body and the log line are English, and a client with no catalog for the
   * code keeps the sentence rather than showing a dotted key.
   */
  params?: { title?: string; text?: string }
  message: string
}

export interface ParsedSyllabus {
  outline: ParsedOutline
  findings: ImportFinding[]
}

const MODULE_LINE = /^##\s+(?:\d+\.\s*)?(.+?)\s*$/
const LESSON_LINE = /^[-*]\s+(?:\d+\.\s*)?(.+?)\s*$/
const LESSON_META = /^(.*?)\s*\(([^()]*)\)\s*$/
const CARDS = /(\d+)\s+cards?\b/i
const MINUTES = /~?\s*(\d+)\s*min\b/i

function readMeta(text: string): {
  title: string
  cardCount: number | null
  estMinutes: number | null
} {
  const meta = LESSON_META.exec(text)
  if (!meta) return { title: text, cardCount: null, estMinutes: null }
  const inside = meta[2] ?? ''
  const cards = CARDS.exec(inside)
  const minutes = MINUTES.exec(inside)
  return {
    title: (meta[1] ?? '').trim(),
    cardCount: cards ? Number(cards[1]) : null,
    estMinutes: minutes ? Number(minutes[1]) : null,
  }
}

/**
 * Reads the exported syllabus format. Anything the reader cannot place becomes a finding with its
 * line number instead of being silently dropped, so a preview can say "line 12 was ignored".
 */
export function parseOutlineMarkdown(markdown: string): ParsedSyllabus {
  const findings: ImportFinding[] = []
  const modules: ParsedModule[] = []
  let title: string | null = null
  let current: ParsedModule | null = null
  let inChecks = false

  markdown.split(/\r?\n/).forEach((raw, index) => {
    const line = raw.trim()
    const number = index + 1
    if (line === '') return
    if (line.startsWith('# ')) {
      if (title === null) title = line.slice(2).trim()
      return
    }
    // The summary line this module's writer emits carries counts we recompute, not lessons.
    if (/^\d+\s+modules?,/i.test(line)) return
    if (inChecks) return
    if (line.startsWith('## ')) {
      if (/^##\s+outline checks$/i.test(line)) {
        current = null
        inChecks = true
        return
      }
      inChecks = false
      const module = MODULE_LINE.exec(line)
      const name = (module?.[1] ?? '').trim()
      current = { title: name, lessons: [] }
      modules.push(current)
      if (name === '') {
        findings.push({
          code: 'empty_lesson_title',
          line: number,
          message: `Line ${number}: the module heading has no name.`,
        })
      }
      return
    }
    if (/^[-*]\s+/.test(line)) {
      const lesson = readMeta((LESSON_LINE.exec(line)?.[1] ?? '').trim())
      if (!current) {
        findings.push({
          code: 'lesson_outside_module',
          line: number,
          params: { title: lesson.title },
          message: `Line ${number}: "${lesson.title}" is not under a module heading, so it was ignored.`,
        })
        return
      }
      if (lesson.title === '') {
        findings.push({
          code: 'empty_lesson_title',
          line: number,
          message: `Line ${number}: the lesson has no title.`,
        })
        return
      }
      current.lessons.push(lesson)
      return
    }
    findings.push({
      code: 'unreadable_line',
      line: number,
      params: { text: line.slice(0, 60) },
      message: `Line ${number}: "${line.slice(0, 60)}" is neither a heading nor a lesson.`,
    })
  })

  if (title === null || title === '') {
    findings.push({
      code: 'no_title',
      line: 1,
      message: 'The syllabus has no "# Course title" line.',
    })
  }
  if (modules.length === 0) {
    findings.push({ code: 'no_modules', line: 1, message: 'The syllabus has no modules.' })
  }
  return { outline: { title, modules }, findings }
}

export type OutlineChangeKind = 'added' | 'removed' | 'renamed' | 'moved' | 'recounted'

export interface OutlineChange {
  kind: OutlineChangeKind
  module: string
  lesson: string
  detail: string
}

export interface OutlineDiff {
  changes: OutlineChange[]
  added: number
  removed: number
  renamed: number
  moved: number
  recounted: number
}

interface FlatLesson {
  module: string
  moduleIndex: number
  title: string
  cardCount: number | null
}

function flatten(modules: ParsedModule[]): FlatLesson[] {
  return modules.flatMap((module, moduleIndex) =>
    module.lessons.map((lesson) => ({
      module: module.title,
      moduleIndex,
      title: lesson.title,
      cardCount: lesson.cardCount,
    })),
  )
}

const key = (title: string) => title.trim().toLowerCase()

/**
 * Compares the syllabus a course has now with the syllabus read from text. Lessons are matched by
 * title, case and spacing aside, so a rename shows as a rename rather than a delete plus an add.
 * Position changes are reported as moves, and a changed card count as a recount.
 */
export function diffCourseOutlines(current: ParsedModule[], incoming: ParsedModule[]): OutlineDiff {
  const before = flatten(current)
  const after = flatten(incoming)
  const changes: OutlineChange[] = []
  const remaining = new Map<string, FlatLesson[]>()
  for (const lesson of before) {
    const list = remaining.get(key(lesson.title)) ?? []
    list.push(lesson)
    remaining.set(key(lesson.title), list)
  }

  const matchedBefore = new Set<FlatLesson>()
  const unmatchedAfter: FlatLesson[] = []
  for (const lesson of after) {
    const pool = remaining.get(key(lesson.title))
    const hit = pool?.find((candidate) => !matchedBefore.has(candidate))
    if (!hit) {
      unmatchedAfter.push(lesson)
      continue
    }
    matchedBefore.add(hit)
    if (hit.moduleIndex !== lesson.moduleIndex) {
      changes.push({
        kind: 'moved',
        module: lesson.module,
        lesson: lesson.title,
        detail: `moved from "${hit.module}" to "${lesson.module}"`,
      })
    }
    if (lesson.cardCount !== null && hit.cardCount !== null && lesson.cardCount !== hit.cardCount) {
      changes.push({
        kind: 'recounted',
        module: lesson.module,
        lesson: lesson.title,
        detail: `${hit.cardCount} cards became ${lesson.cardCount}`,
      })
    }
  }

  for (const lesson of before) {
    if (!matchedBefore.has(lesson)) {
      changes.push({
        kind: 'removed',
        module: lesson.module,
        lesson: lesson.title,
        detail: `removed from "${lesson.module}"`,
      })
    }
  }
  for (const lesson of unmatchedAfter) {
    changes.push({
      kind: 'added',
      module: lesson.module,
      lesson: lesson.title,
      detail: `added to "${lesson.module}"`,
    })
  }

  const count = (kind: OutlineChangeKind) => changes.filter((c) => c.kind === kind).length
  return {
    changes,
    added: count('added'),
    removed: count('removed'),
    renamed: count('renamed'),
    moved: count('moved'),
    recounted: count('recounted'),
  }
}

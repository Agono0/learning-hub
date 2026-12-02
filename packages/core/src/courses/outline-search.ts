/**
 * Searching a syllabus (spec 20/21, LMS-208). Pure logic: no I/O, no clock, no access decision.
 * The search lives here rather than in the panel so the page, the export and any other reader filter
 * the same way: a lesson matches on its own title, and a module matches on its title.
 */

import type { CourseOutline, OutlineModule } from './outline'

export interface OutlineSearchResult {
  query: string
  /** Modules with the lessons that matched; a module whose title matches keeps all its lessons. */
  modules: OutlineModule[]
  shown: number
  total: number
  /** The ids of the modules kept because their own title matched. */
  matchedByModuleTitle: number[]
}

const normalise = (value: string) => value.trim().toLowerCase()

/** Case-insensitive substring search. An empty query returns the whole outline unchanged. */
export function searchOutline(outline: CourseOutline, query: string): OutlineSearchResult {
  const needle = normalise(query)
  if (needle === '') {
    return {
      query: '',
      modules: outline.modules,
      shown: outline.lessonCount,
      total: outline.lessonCount,
      matchedByModuleTitle: [],
    }
  }

  const matchedByModuleTitle: number[] = []
  const modules: OutlineModule[] = []
  for (const module of outline.modules) {
    if (normalise(module.title).includes(needle)) {
      matchedByModuleTitle.push(module.id)
      modules.push(module)
      continue
    }
    const lessons = module.lessons.filter((lesson) => normalise(lesson.title).includes(needle))
    if (lessons.length > 0) modules.push({ ...module, lessons })
  }

  return {
    query,
    modules,
    shown: modules.reduce((sum, module) => sum + module.lessons.length, 0),
    total: outline.lessonCount,
    matchedByModuleTitle,
  }
}

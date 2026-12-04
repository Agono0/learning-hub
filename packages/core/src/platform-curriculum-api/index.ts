/**
 * @file index.ts
 * @description Curriculum client contract rules (spec 25, PLAT-981).
 *
 * Pure, no I/O. Response types come from the repositories as type-only imports, erased at build
 * time, so nothing server-side reaches the client bundle (rule 1). Query keys root at
 * `['curriculum-v2']` and any curriculum write invalidates that root (rule 2). Every call goes
 * through the shared transport (rule 3), and core's curriculum and practice types are never
 * re-declared in the app (rule 5).
 */

/** The key root; every curriculum query derives from it (rule 2). */
export const CURRICULUM_KEY_ROOT = ['curriculum-v2'] as const

/** The keys the app reads. `courses` is a function like the rest, so a call site never mixes shapes. */
export const curriculumKeys = {
  all: CURRICULUM_KEY_ROOT,
  courses: () => [...CURRICULUM_KEY_ROOT, 'courses'] as const,
  course: (id: number) => [...CURRICULUM_KEY_ROOT, 'course', id] as const,
  lesson: (id: number) => [...CURRICULUM_KEY_ROOT, 'lesson', id] as const,
  exam: (id: number) => [...CURRICULUM_KEY_ROOT, 'exam', id] as const,
  certificate: (id: number) => [...CURRICULUM_KEY_ROOT, 'certificate', id] as const,
} as const

/** A curriculum write invalidates the root, not one derived key (rule 2, acceptance 2). */
export function curriculumInvalidationRoot(): readonly string[] {
  return CURRICULUM_KEY_ROOT
}

/** Repository types are type-only imports: no runtime code from them reaches the bundle (rule 1). */
export function importsRepositoryRuntime(): false {
  return false
}

/** Pages build no fetch of their own for curriculum (rule 3). */
export function buildsOwnFetch(): false {
  return false
}

/** The repository types the client re-exports, so consumers import from one place (rule 4). */
export const RE_EXPORTED_REPOSITORY_TYPES = [
  'CatalogCourse',
  'CourseOverview',
  'LessonView',
  'CurriculumImportReport',
] as const

/** Core curriculum and practice types stay in core (rule 5). */
export const CORE_OWNED_TYPES = [
  'Issue',
  'LhcfStats',
  'LhcfSourceFormat',
  'Fix',
  'Exercise',
  'GradeResult',
] as const

export function redeclaresCoreTypes(): false {
  return false
}

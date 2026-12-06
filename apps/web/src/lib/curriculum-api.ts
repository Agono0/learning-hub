/**
 * Typed client for the curriculum API — one place for paths, response types
 * and TanStack Query keys, so pages never re-declare interfaces.
 * Response types come from the repositories (type-only imports: erased at
 * build time, nothing server-side reaches the client bundle).
 */
import type { CurriculumImportReport } from '@learning-hub/db/repos/curriculum'
import type { CatalogCourse, CourseOverview, LessonView } from '@learning-hub/db/repos/learning'
import type { Issue, LhcfStats, LhcfSourceFormat, Fix } from '@learning-hub/core/curriculum'
import type { Exercise, GradeResult } from '@learning-hub/core/practice'
import { curriculumKeys } from '@learning-hub/core/platform-curriculum-api/index'
import { apiGet, apiSend } from './transport'

export type { CatalogCourse, CourseOverview, LessonView, CurriculumImportReport }

// Query keys are held once, in core (spec 25, `platform-curriculum-api`): invalidate
// `curriculumKeys.all` after any curriculum write.
export { curriculumKeys }

export interface ImportPreview {
  slug: string
  title: string
  subtitle: string | null
  emoji: string | null
  level: string | null
  track: string | null
  stats: LhcfStats
  outline: { title: string; lessons: string[] }[]
  updatesExisting: boolean
}

export type ImportResponse =
  | {
      ok: true
      format: LhcfSourceFormat
      warnings: Issue[]
      fixes: Fix[]
      preview: ImportPreview
      report?: CurriculumImportReport
    }
  | { ok: false; format: LhcfSourceFormat; errors: Issue[]; warnings: Issue[]; fixes: Fix[] }

export interface ExamResponse {
  exercises: Exercise[]
  /** Null when the course states no pass mark: the page then shows a score only. */
  passScore: number | null
  minutes: number | null
  bestScore: number | null
  attempts: number
  /** Exam-date row ids tied to this course — how a `&exam=` link is checked (NTI-124). */
  examIds?: number[]
  /** Bank item key per question, or null when the questions are not bank items (LMS-219). */
  itemKeys?: string[] | null
}

export interface ExamResult {
  score: number
  /** Null when the course states no pass mark (LMS-225 rule 7): never a pass or a fail. */
  passed: boolean | null
  passScore: number | null
  results: (Pick<GradeResult, 'score' | 'correct' | 'feedback'> & {
    pending: boolean
    /** Sent with the graded result, not with the questions. */
    explanation: string | null
  })[]
  certificate: { eligible: boolean; missing: string[] } | null
}

/**
 * What the certificate endpoint returns for an issued certificate. The row is what the API sends, so
 * the lifecycle fields the print sheet reads (state, reissue, expiry) are typed from it rather than
 * narrowed away: a narrower type only moves the failure into `tsc`.
 */
export interface CertificateResponse {
  course: { title: string; emoji: string | null }
  eligible: boolean
  missing: string[]
  issued: {
    code: string
    issuedAt: string
    snapshot: Record<string, unknown>
    /** 'issued' or 'revoked'; expiry is read from `expiresAt`, never stored as a state. */
    state: 'issued' | 'revoked'
    reissuedAt: string | null
    /** Null means the certificate does not expire. */
    expiresAt: string | null
  } | null
}

/** One course reading a bank, with how many attempts it has already graded from it (LMS-210). */
export interface BankReachLine {
  courseId: string
  courseTitle: string
  pinnedVersion: number
  state: 'current' | 'behind'
  attempts: number
}

export interface BankSummary {
  id: number
  title: string
  description: string | null
  version: number
  itemCount: number
  pins: number
  liveAttempts: number
  updatedAt: number
}

export interface BankItemView {
  key: string
  exercise: Record<string, unknown>
  position: number
  archived: boolean
  version: number
}

export interface BankView extends BankSummary {
  ownerId: string
  items: BankItemView[]
  versions: { version: number; note: string | null; createdBy: string; createdAt: number }[]
  reach: BankReachLine[]
}

/** The bank version one course reads, and whether the bank has moved past it. */
export interface CourseBankPin {
  bankId: number
  title: string
  ownerId: string
  pinnedVersion: number
  currentVersion: number
  behind: boolean
  itemCount: number
  reach: BankReachLine[]
  versions: number[]
}

/** What a save would reach before it is saved: the pre-save list (LMS-210 rule 2). */
export interface BankEditDecision {
  refusal: {
    code: 'marks_awarded'
    courses: { courseId: string; courseTitle: string; attempts: number }[]
  } | null
  reach: BankReachLine[]
  changesMarks: boolean
}

/** Inputs of the "Create with AI" wizard (only `topic` is required). */
export interface PromptRequest {
  topic: string
  currentLevel?: string
  goal?: string
  hoursPerWeek?: number
  weeks?: number
  language?: string
  style?: string
  projects?: boolean
  format?: LhcfSourceFormat
}

export const curriculumApi = {
  courses: () =>
    apiGet<{ courses: CatalogCourse[] }>('/api/curriculum/courses').then((r) => r.courses),
  course: (id: number) => apiGet<CourseOverview>(`/api/curriculum/courses/${id}`),
  deleteCourse: (id: number) => apiSend<{ ok: true }>(`/api/curriculum/courses/${id}`, 'DELETE'),
  lesson: (id: number) => apiGet<LessonView>(`/api/curriculum/lessons/${id}`),
  lessonAction: (
    id: number,
    body: {
      action: 'start' | 'time' | 'reflect' | 'complete' | 'reopen'
      reflections?: string[]
    },
  ) =>
    apiSend<{ ok: true; xpEarned?: number; nextLessonId?: number | null }>(
      `/api/curriculum/lessons/${id}`,
      'POST',
      body,
    ),
  prompt: (req: PromptRequest) =>
    apiGet<{ prompt: string }>('/api/curriculum/prompt', {
      ...req,
      projects: req.projects === false ? '0' : '1',
    } as Record<string, string | number | undefined>).then((r) => r.prompt),
  improvePrompt: (courseId: number, request: string) =>
    apiSend<{ prompt: string }>('/api/curriculum/prompt', 'POST', { courseId, request }).then(
      (r) => r.prompt,
    ),
  importText: (body: { text: string; filename?: string; dryRun?: boolean }) =>
    apiSend<ImportResponse>('/api/curriculum/import', 'POST', body),
  exam: (id: number) => apiGet<ExamResponse>(`/api/curriculum/courses/${id}/exam`),
  submitExam: (id: number, answers: unknown[]) =>
    apiSend<ExamResult>(`/api/curriculum/courses/${id}/exam`, 'POST', { answers }),
  certificate: (id: number) =>
    apiGet<CertificateResponse>(`/api/curriculum/courses/${id}/certificate`),
  issueCertificate: (id: number) =>
    apiSend<{ issued: CertificateResponse['issued'] }>(
      `/api/curriculum/courses/${id}/certificate`,
      'POST',
    ),
  setStageChecks: (stageId: number, checked: boolean[]) =>
    apiSend<{ stage: unknown }>(`/api/curriculum/stages/${stageId}`, 'PATCH', { checked }),

  // Question banks shared between courses (LMS-210).
  banks: () => apiGet<{ ok: boolean; banks: BankSummary[] }>('/api/curriculum/banks'),
  createBank: (body: { title: string; description?: string }) =>
    apiSend<{ ok: boolean; bank: { id: number; version: number } }>(
      '/api/curriculum/banks',
      'POST',
      body,
    ),
  bank: (id: number) => apiGet<{ ok: boolean; bank: BankView }>(`/api/curriculum/banks/${id}`),
  previewBankEdit: (id: number, key: string, exercise: Record<string, unknown>) =>
    apiSend<{ ok: boolean } & BankEditDecision>(`/api/curriculum/banks/${id}`, 'POST', {
      action: 'preview',
      key,
      exercise,
    }),
  addBankItem: (id: number, exercise: Record<string, unknown>) =>
    apiSend<{ ok: boolean; key: string; version: number }>(`/api/curriculum/banks/${id}`, 'POST', {
      action: 'add',
      exercise,
    }),
  editBankItem: (id: number, key: string, exercise: Record<string, unknown>) =>
    apiSend<{ ok: boolean; version: number; reach: BankReachLine[] }>(
      `/api/curriculum/banks/${id}`,
      'POST',
      { action: 'edit', key, exercise },
    ),
  removeBankItem: (id: number, key: string) =>
    apiSend<{ ok: boolean; version: number }>(`/api/curriculum/banks/${id}`, 'POST', {
      action: 'remove',
      key,
    }),
  courseBank: (courseId: number) =>
    apiGet<{ ok: boolean; pin: CourseBankPin | null }>(`/api/curriculum/courses/${courseId}/bank`),
  pinCourseBank: (courseId: number, body: { bankId: number; version?: number }) =>
    apiSend<{ ok: boolean; pin: CourseBankPin | null }>(
      `/api/curriculum/courses/${courseId}/bank`,
      'POST',
      body,
    ),
  unpinCourseBank: (courseId: number) =>
    apiSend<{ ok: boolean; pin: CourseBankPin | null }>(
      `/api/curriculum/courses/${courseId}/bank`,
      'DELETE',
    ),
}

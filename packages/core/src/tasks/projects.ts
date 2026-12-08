/**
 * Tasks — projects (S3-05): the SP-parity project model for the task system.
 *
 * Parallel to the course-oriented `projects` table (schema.ts): SP projects
 * organize TASKS (backlog flag, notes, color, archive/duplicate). The DB
 * layer persists this shape in `task_projects` (S3-01 batch A); S3-22
 * renders it. Pure model + ops, immutable, no I/O — `now` is injected.
 */
import { TaskDomainError } from './shared'

// ── Schema ──────────────────────────────────────────────────────────────────

/** One validation problem: the field, and what is wrong with it. */
export interface ProjectIssue {
  path: readonly PropertyKey[]
  message: string
}

export type ProjectParseResult<T> =
  | { success: true; data: T }
  | { success: false; error: { issues: ProjectIssue[] } }

/**
 * What every caller used on this module's schemas: `parse` returns the value or
 * throws, `safeParse` returns the issues. A zod schema satisfies this shape
 * structurally, so a caller can pass either.
 */
export interface ProjectValidator<T> {
  parse(raw: unknown): T
  safeParse(raw: unknown): ProjectParseResult<T>
}

/**
 * The project model — mirrors `task_projects` (S3-01). `id === 0` means
 * "not persisted yet" (draft from {@link createProject}).
 */
export interface TaskProject {
  /** Row id; `0` for unpersisted drafts. */
  id: number
  /**
   * Project title, at most 200 chars. The MIN-LENGTH rule lives at the domain
   * layer ({@link validateProject}), not here: a hand-built row with an
   * empty title must PARSE so the validator can report it as a rule
   * violation (SP's validate-at-domain-layer). Inputs (`createProjectInput`
   * / `updateProjectInput`) stay strict — they reject `''` at the boundary.
   */
  title: string
  /** Free-form project notes (S3-93 links standalone notes to this field). */
  notes: string | null
  /**
   * SP's backlog flag: backlog projects are ideas/parked work, excluded
   * from active counts until promoted.
   */
  backlogFlag: boolean
  /** Palette color key for the UI (null = neutral). */
  color: string | null
  /** Archive timestamp; null = active (S3-11's project-side archive). */
  archivedAt: string | null
  createdAt: string
  updatedAt: string
}

/** Input for {@link createProject} — only the title is required. */
export interface CreateProjectInput {
  /** Trimmed before it is checked, so a title of spaces is refused. */
  title: string
  notes?: string | null
  backlogFlag?: boolean
  color?: string | null
}

/** Input for {@link updateProject} — every field optional, constraints kept. */
export type UpdateProjectInput = Partial<CreateProjectInput>

type Checked<T> = { ok: true; data: T } | { ok: false; issues: ProjectIssue[] }

function isPlainObject(raw: unknown): raw is Record<string, unknown> {
  return typeof raw === 'object' && raw !== null && !Array.isArray(raw)
}

function text(value: unknown, path: readonly PropertyKey[], min = 0, max?: number): ProjectIssue[] {
  if (typeof value !== 'string') return [{ path, message: 'Expected a string' }]
  if (value.length < min) {
    return [{ path, message: `String must contain at least ${min} character(s)` }]
  }
  if (max !== undefined && value.length > max) {
    return [{ path, message: `String must contain at most ${max} character(s)` }]
  }
  return []
}

function nullableText(
  value: unknown,
  path: readonly PropertyKey[],
  max: number,
): ProjectIssue[] {
  if (value === null) return []
  return text(value, path, 0, max)
}

function checkProject(raw: unknown, path: readonly PropertyKey[]): Checked<TaskProject> {
  if (!isPlainObject(raw)) return { ok: false, issues: [{ path, message: 'Expected an object' }] }
  const issues: ProjectIssue[] = []
  const id = raw.id
  if (typeof id !== 'number' || Number.isNaN(id)) {
    issues.push({ path: [...path, 'id'], message: 'Expected a number' })
  } else if (!Number.isInteger(id)) {
    issues.push({ path: [...path, 'id'], message: 'Expected an integer' })
  } else if (id < 0) {
    issues.push({ path: [...path, 'id'], message: 'Number must be greater than or equal to 0' })
  }
  issues.push(...text(raw.title, [...path, 'title'], 0, 200))
  issues.push(...nullableText(raw.notes, [...path, 'notes'], 10_000))
  if (typeof raw.backlogFlag !== 'boolean') {
    issues.push({ path: [...path, 'backlogFlag'], message: 'Expected a boolean' })
  }
  issues.push(...nullableText(raw.color, [...path, 'color'], 40))
  if (raw.archivedAt !== null && typeof raw.archivedAt !== 'string') {
    issues.push({ path: [...path, 'archivedAt'], message: 'Expected a string or null' })
  }
  issues.push(...text(raw.createdAt, [...path, 'createdAt'], 1))
  issues.push(...text(raw.updatedAt, [...path, 'updatedAt'], 1))
  if (issues.length > 0) return { ok: false, issues }
  return {
    ok: true,
    data: {
      id: raw.id as number,
      title: raw.title as string,
      notes: raw.notes as string | null,
      backlogFlag: raw.backlogFlag as boolean,
      color: raw.color as string | null,
      archivedAt: raw.archivedAt as string | null,
      createdAt: raw.createdAt as string,
      updatedAt: raw.updatedAt as string,
    },
  }
}

/**
 * The input schema: the title is trimmed before its length is checked, so a
 * title of spaces is refused rather than saved, and the parsed title is the
 * trimmed one. A patch may omit every field; only the create form requires the
 * title.
 */
function checkInput(
  raw: unknown,
  path: readonly PropertyKey[],
  rule: { requireTitle: boolean },
): Checked<UpdateProjectInput> {
  if (!isPlainObject(raw)) return { ok: false, issues: [{ path, message: 'Expected an object' }] }
  const issues: ProjectIssue[] = []
  const data: UpdateProjectInput = {}
  if (raw.title === undefined) {
    if (rule.requireTitle) {
      issues.push({ path: [...path, 'title'], message: 'Expected a string' })
    }
  } else if (typeof raw.title !== 'string') {
    issues.push({ path: [...path, 'title'], message: 'Expected a string' })
  } else {
    const title = raw.title.trim()
    if (title.length < 1) {
      issues.push({ path: [...path, 'title'], message: 'A project needs a title' })
    } else if (title.length > 200) {
      issues.push({
        path: [...path, 'title'],
        message: 'String must contain at most 200 character(s)',
      })
    } else {
      data.title = title
    }
  }
  if (raw.notes !== undefined) {
    const found = nullableText(raw.notes, [...path, 'notes'], 10_000)
    if (found.length > 0) issues.push(...found)
    else data.notes = raw.notes as string | null
  }
  if (raw.backlogFlag !== undefined) {
    if (typeof raw.backlogFlag !== 'boolean') {
      issues.push({ path: [...path, 'backlogFlag'], message: 'Expected a boolean' })
    } else {
      data.backlogFlag = raw.backlogFlag
    }
  }
  if (raw.color !== undefined) {
    const found = nullableText(raw.color, [...path, 'color'], 40)
    if (found.length > 0) issues.push(...found)
    else data.color = raw.color as string | null
  }
  return issues.length > 0 ? { ok: false, issues } : { ok: true, data }
}

function describe(issues: readonly ProjectIssue[]): string {
  return issues
    .map((issue) => `${issue.path.map(String).join('.') || '(root)'}: ${issue.message}`)
    .join('; ')
}

function schemaOf<T>(
  check: (raw: unknown, path: readonly PropertyKey[]) => Checked<T>,
): ProjectValidator<T> {
  return {
    parse(raw: unknown): T {
      const result = check(raw, [])
      if (!result.ok) throw new Error(describe(result.issues))
      return result.data
    },
    safeParse(raw: unknown): ProjectParseResult<T> {
      const result = check(raw, [])
      return result.ok
        ? { success: true, data: result.data }
        : { success: false, error: { issues: result.issues } }
    },
  }
}

export const taskProjectSchema = schemaOf(checkProject)

export const createProjectInputSchema = schemaOf<CreateProjectInput>((raw, path) => {
  const result = checkInput(raw, path, { requireTitle: true })
  // The create rule refuses a missing title, so a success here always has one.
  return result.ok ? { ok: true, data: result.data as CreateProjectInput } : result
})

/** Input for {@link updateProject}: the same constraints, every field optional. */
export const updateProjectInputSchema = schemaOf<UpdateProjectInput>((raw, path) =>
  checkInput(raw, path, { requireTitle: false }),
)

// ── Ops ─────────────────────────────────────────────────────────────────────

/**
 * Build a new project from validated input. Pure: `now` stamps the
 * timestamps; the result has `id: 0` (repo assigns the row id), active
 * (archivedAt null), not in backlog by default.
 */
export function createProject(input: CreateProjectInput, now: string): TaskProject {
  const v = createProjectInputSchema.parse(input)
  return {
    id: 0,
    title: v.title,
    notes: v.notes ?? null,
    backlogFlag: v.backlogFlag ?? false,
    color: v.color ?? null,
    archivedAt: null,
    createdAt: now,
    updatedAt: now,
  }
}

/** Apply a validated patch immutably; `updatedAt` always bumps. */
export function updateProject(
  project: TaskProject,
  patch: UpdateProjectInput,
  now: string,
): TaskProject {
  const v = updateProjectInputSchema.parse(patch)
  return { ...project, ...v, updatedAt: now }
}

/**
 * Archive a project (SP: finished/shelved projects leave active lists).
 * Idempotent; the archivedAt timestamp records when it was shelved.
 */
export function archiveProject(project: TaskProject, now: string): TaskProject {
  if (project.archivedAt !== null) return project
  return { ...project, archivedAt: now, updatedAt: now }
}

/** Restore an archived project to active (S3-75 trophy reopen flow). */
export function restoreProject(project: TaskProject, now: string): TaskProject {
  if (project.archivedAt === null) return project
  return { ...project, archivedAt: null, updatedAt: now }
}

/**
 * SP-style duplicate: `(copy)` suffix, fresh id (0), active, notes/color/
 * backlog copied. Throws {@link TaskDomainError} (`project-archived`) when
 * duplicating an archived project — restore it first (SP blocks copies of
 * shelved projects; archive/restore is the explicit path).
 */
export function duplicateProject(
  project: TaskProject,
  now: string,
  overrides: UpdateProjectInput = {},
): TaskProject {
  if (project.archivedAt !== null) {
    throw new TaskDomainError('project-archived', 'Restore this project before duplicating it.')
  }
  const v = updateProjectInputSchema.parse(overrides)
  return {
    ...project,
    ...v,
    id: 0,
    title: (v.title ?? `${project.title} (copy)`).slice(0, 200),
    archivedAt: null,
    createdAt: now,
    updatedAt: now,
  }
}

// ── Selection helpers (view-level, pure) ────────────────────────────────────

/**
 * Active (non-archived) projects in stable order: backlog last, then
 * creation order (SP lists active projects first, backlog at the bottom).
 */
export function activeProjects(projects: TaskProject[]): TaskProject[] {
  return projects
    .filter((p) => p.archivedAt === null)
    .sort((a, b) =>
      a.backlogFlag === b.backlogFlag
        ? a.createdAt.localeCompare(b.createdAt)
        : a.backlogFlag
          ? 1
          : -1,
    )
}

/** Archived projects, most recently archived first (S3-75 archive section). */
export function archivedProjects(projects: TaskProject[]): TaskProject[] {
  return projects
    .filter((p) => p.archivedAt !== null)
    .sort((a, b) => (a.archivedAt ?? '').localeCompare(b.archivedAt ?? '') * -1)
}

// ── Validation ──────────────────────────────────────────────────────────────

/** Domain-rule check result (habits.ts style). */
export interface ProjectValidation {
  ok: boolean
  errors: string[]
  warnings: string[]
}

/**
 * Project rules: title present (schema covers, belt for hand-built rows),
 * backlog projects should have a note (advisory — why is it parked?),
 * archived projects should not carry the backlog flag (advisory — restore
 * or clear the flag to keep the lists honest).
 */
export function validateProject(project: TaskProject): ProjectValidation {
  const errors: string[] = []
  const warnings: string[] = []

  if (project.title.trim().length === 0) errors.push('A project needs a title.')
  if (project.backlogFlag && (project.notes === null || project.notes.trim().length === 0)) {
    warnings.push('Backlog projects benefit from a note — why is this parked?')
  }
  if (project.archivedAt !== null && project.backlogFlag) {
    warnings.push('This project is both archived and in the backlog — clear one of the two.')
  }

  return { ok: errors.length === 0, errors, warnings }
}

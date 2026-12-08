/**
 * Reusable exam blueprints (spec 24/22 ARE-222, validation ARE-227).
 *
 * The rules live in `@learning-hub/core/exam-blueprints`; this file stores them.
 * Invariants kept here:
 * - a blueprint holds structure only, so applying one creates a profile with no
 *   questions and never copies content (rule 1);
 * - applying deep-copies the config, so editing a blueprint afterwards cannot
 *   change an exam built from it (rule 4);
 * - a blueprint is validated before it is saved, and the same engine runs on a
 *   manually built exam, so one rule set covers both (ARE-227 rule 4).
 */
import { and, desc, eq, isNull } from 'drizzle-orm'
import {
  applyExamBlueprint,
  validateExamBlueprint,
  type ExamBlueprint,
  type ExamBlueprintDraft,
  type ExamBlueprintIssue,
  type ExamBlueprintValidationOptions,
} from '@learning-hub/core/exam-blueprints'
import type { ExamProfileDraft } from '@learning-hub/core/exam-profiles'
import { getDb, type LearningHubDB } from '../client'
import { ValidationError } from '../review-service'
import { examBlueprints } from '../schema'
import {
  createExamProfile,
  getExamProfile,
  type ExamProfileOptions,
  type ExamWorkspaceOptions,
} from './exam-profiles'
import { installScopeMatches } from './install-scope'

export interface ExamBlueprintOptions {
  db?: LearningHubDB
  now?: Date
  /**
   * The workspace to read or write in. Set by the template routes; left out by older callers,
   * which then see every workspace's rows as before. A write with none set lands in `local`.
   */
  workspaceId?: string | null
}

const nowIso = (opts: ExamBlueprintOptions) => (opts.now ?? new Date()).toISOString()

function toBlueprint(row: typeof examBlueprints.$inferSelect): ExamBlueprint {
  return {
    id: row.id,
    nameEn: row.nameEn,
    nameAr: row.nameAr,
    config: row.config,
    provenance: row.provenance ?? null,
    authorCredit: row.authorCredit,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    retiredAt: row.retiredAt,
  }
}

/** Every live blueprint, newest first; retired ones only on request. */
export function listExamBlueprints(
  opts: ExamBlueprintOptions & { includeRetired?: boolean } = {},
): ExamBlueprint[] {
  const db = opts.db ?? getDb()
  const scope =
    opts.workspaceId === undefined ? undefined : installScopeMatches(examBlueprints.workspaceId, opts.workspaceId)
  const where = opts.includeRetired
    ? scope
    : scope
      ? and(scope, isNull(examBlueprints.retiredAt))
      : isNull(examBlueprints.retiredAt)
  const query = db.select().from(examBlueprints)
  const rows = (where ? query.where(where) : query).orderBy(desc(examBlueprints.updatedAt)).all()
  return rows.map(toBlueprint)
}

/** One blueprint by id, retired or not. */
export function getExamBlueprint(
  id: number,
  opts: ExamBlueprintOptions = {},
): ExamBlueprint | null {
  const db = opts.db ?? getDb()
  const where =
    opts.workspaceId === undefined
      ? eq(examBlueprints.id, id)
      : and(eq(examBlueprints.id, id), installScopeMatches(examBlueprints.workspaceId, opts.workspaceId))
  const row = db.select().from(examBlueprints).where(where).get()
  return row ? toBlueprint(row) : null
}

/** Validate a blueprint draft against ARE-227 without saving it. */
export function validateExamBlueprintDraft(
  draft: ExamBlueprintDraft,
  options: ExamBlueprintValidationOptions = {},
): ExamBlueprintIssue[] {
  return validateExamBlueprint(draft.config, options)
}

/**
 * Save a blueprint. A structure that breaks a rule is refused, naming every
 * issue, so an invalid blueprint can never be applied later.
 */
export function createExamBlueprint(
  draft: ExamBlueprintDraft,
  opts: ExamBlueprintOptions = {},
): ExamBlueprint {
  const issues = validateExamBlueprint(draft.config)
  if (issues.some((i) => i.severity === 'error')) {
    throw new ValidationError(
      `Invalid exam blueprint: ${issues
        .filter((i) => i.severity === 'error')
        .map((i) => i.code)
        .join(', ')}`,
    )
  }
  const db = opts.db ?? getDb()
  const at = nowIso(opts)
  const row = db
    .insert(examBlueprints)
    .values({
      nameEn: draft.nameEn,
      nameAr: draft.nameAr,
      config: draft.config,
      provenance: draft.provenance,
      authorCredit: draft.authorCredit.trim(),
      workspaceId: opts.workspaceId ?? 'local',
      createdAt: at,
      updatedAt: at,
    })
    .returning()
    .get()
  return toBlueprint(row)
}

/** Edit a blueprint. Returns null for an unknown or retired blueprint. */
export function updateExamBlueprint(
  id: number,
  draft: ExamBlueprintDraft,
  opts: ExamBlueprintOptions = {},
): ExamBlueprint | null {
  const db = opts.db ?? getDb()
  const current = getExamBlueprint(id, { db })
  if (!current || current.retiredAt) return null
  const issues = validateExamBlueprint(draft.config)
  if (issues.some((i) => i.severity === 'error')) {
    throw new ValidationError(
      `Invalid exam blueprint: ${issues
        .filter((i) => i.severity === 'error')
        .map((i) => i.code)
        .join(', ')}`,
    )
  }
  const at = nowIso(opts)
  const row = db
    .update(examBlueprints)
    .set({
      nameEn: draft.nameEn,
      nameAr: draft.nameAr,
      config: draft.config,
      provenance: draft.provenance,
      authorCredit: draft.authorCredit.trim(),
      updatedAt: at,
    })
    .where(eq(examBlueprints.id, id))
    .returning()
    .get()
  return row ? toBlueprint(row) : null
}

/** Retire a blueprint: it keeps its row and stops being offered. */
export function retireExamBlueprint(id: number, opts: ExamBlueprintOptions = {}): boolean {
  const db = opts.db ?? getDb()
  const current = getExamBlueprint(id, { db })
  if (!current) return false
  db.update(examBlueprints)
    .set({ retiredAt: nowIso(opts) })
    .where(eq(examBlueprints.id, id))
    .run()
  return true
}

/**
 * Build a profile from a blueprint (ARE-222 rule 1). The new profile gets a
 * deep copy of the structure and nothing else: zero questions, no link back to
 * the blueprint, so editing either one afterwards leaves the other alone.
 */
export function createProfileFromBlueprint(
  id: number,
  draft: Omit<ExamProfileDraft, 'config'>,
  opts: ExamBlueprintOptions & ExamWorkspaceOptions,
): ReturnType<typeof createExamProfile> | null {
  const db = opts.db ?? getDb()
  const blueprint = getExamBlueprint(id, { db, workspaceId: opts.workspaceId })
  if (!blueprint) return null
  const applied = applyExamBlueprint(blueprint)
  return createExamProfile(
    { ...draft, config: applied.config },
    { db, workspaceId: opts.workspaceId },
  )
}

/** True when a live blueprint with this name exists, for the save dialog. */
export function examBlueprintNameTaken(nameEn: string, opts: ExamBlueprintOptions = {}): boolean {
  const db = opts.db ?? getDb()
  return (
    db
      .select({ id: examBlueprints.id })
      .from(examBlueprints)
      .where(
        and(
          eq(examBlueprints.nameEn, nameEn),
          isNull(examBlueprints.retiredAt),
          ...(opts.workspaceId === undefined
            ? []
            : [installScopeMatches(examBlueprints.workspaceId, opts.workspaceId)]),
        ),
      )
      .get() !== undefined
  )
}

/** The profile a blueprint was saved from, when it still exists. */
export function blueprintSourceProfile(
  id: number,
  opts: ExamBlueprintOptions & ExamWorkspaceOptions,
): ReturnType<typeof getExamProfile> {
  const db = opts.db ?? getDb()
  const blueprint = getExamBlueprint(id, { db })
  const ref = blueprint?.provenance?.ref
  if (!ref) return null
  const profileId = Number(ref)
  if (!Number.isInteger(profileId)) return null
  return getExamProfile(profileId, { db, workspaceId: opts.workspaceId })
}

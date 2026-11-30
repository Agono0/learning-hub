/**
 * A completion audit that recomputes from stored records (spec LMS-130). Pure: the caller reads
 * `lesson_progress`, `course_project_stages` progress and `course_exam_attempts` and passes them in.
 * Nothing comes from a cached flag. The audit reports; it never changes a record.
 */

export interface CompletionRule {
  version: number
  /** Fraction of lessons that must be completed, from 0 to 1. */
  minLessonCompletion: number
  requireFinalExam: boolean
  /** Exam pass score as a fraction. */
  examPassScore: number
  requireProjects: boolean
}

export interface AuditRecords {
  lessons: { id: string; completed: boolean }[]
  stages: { id: string; completed: boolean }[]
  /** Stored exam attempts, each with its score as a fraction. */
  examAttempts: { id: string; score: number }[]
  hasFinalExam: boolean
}

export interface AuditItem {
  key: 'lessons' | 'exam' | 'projects'
  met: boolean
  /** The record ids that decided this item, so a disagreement traces to a row. */
  decidedBy: string[]
  detail: string
}

export type AuditResult =
  | { status: 'no_rule'; message: string }
  | { status: 'no_learners'; message: string }
  | {
      status: 'done'
      complete: boolean
      ruleVersion: number
      ranAt: number
      contentVersion: number
      items: AuditItem[]
    }

export function runCompletionAudit(
  rule: CompletionRule | null,
  records: AuditRecords,
  meta: { enrolledLearners: number; now: number; contentVersion: number },
): AuditResult {
  if (!rule)
    return { status: 'no_rule', message: 'No rule set. The audit will not declare complete.' }
  if (meta.enrolledLearners === 0) {
    return {
      status: 'no_learners',
      message: 'No learner is enrolled, so there is nothing to audit.',
    }
  }
  const items: AuditItem[] = []
  const needed = Math.ceil(rule.minLessonCompletion * records.lessons.length)
  const doneLessons = records.lessons.filter((l) => l.completed)
  items.push({
    key: 'lessons',
    met: doneLessons.length >= needed,
    decidedBy: doneLessons.map((l) => l.id).sort(),
    detail: `${doneLessons.length} of ${records.lessons.length} lessons complete, ${needed} needed`,
  })
  if (rule.requireFinalExam && records.hasFinalExam) {
    const best = records.examAttempts.reduce<{ id: string; score: number } | null>(
      (b, a) => (b === null || a.score > b.score ? a : b),
      null,
    )
    items.push({
      key: 'exam',
      met: best !== null && best.score >= rule.examPassScore,
      decidedBy: best ? [best.id] : [],
      detail: best
        ? `best score ${Math.round(best.score * 100)}%, ${Math.round(rule.examPassScore * 100)}% needed`
        : 'no exam attempt recorded',
    })
  }
  if (rule.requireProjects) {
    const done = records.stages.filter((s) => s.completed)
    items.push({
      key: 'projects',
      met: done.length >= records.stages.length,
      decidedBy: done.map((s) => s.id).sort(),
      detail: `${done.length} of ${records.stages.length} project stages complete`,
    })
  }
  return {
    status: 'done',
    complete: items.every((i) => i.met),
    ruleVersion: rule.version,
    ranAt: meta.now,
    contentVersion: meta.contentVersion,
    items,
  }
}

/** A course edited after the audit makes the result out of date; the screen must say so. */
export function auditIsStale(
  result: AuditResult,
  current: { contentVersion: number; ruleVersion: number },
): boolean {
  return (
    result.status === 'done' &&
    (result.contentVersion !== current.contentVersion || result.ruleVersion !== current.ruleVersion)
  )
}

/** A stable string form, so two runs on unchanged records compare byte for byte. */
export function auditFingerprint(result: AuditResult): string {
  return JSON.stringify(result, (_k, v) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b)))
      : v,
  )
}

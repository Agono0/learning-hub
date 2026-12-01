import { describe, expect, it } from 'vitest'
import {
  auditFingerprint,
  auditIsStale,
  runCompletionAudit,
  type AuditRecords,
  type CompletionRule,
} from '../src/courses/completion-audit'

const rule: CompletionRule = {
  version: 2,
  minLessonCompletion: 1,
  requireFinalExam: true,
  examPassScore: 0.7,
  requireProjects: true,
}
const records: AuditRecords = {
  lessons: [
    { id: 'l1', completed: true },
    { id: 'l2', completed: true },
  ],
  stages: [{ id: 's1', completed: true }],
  examAttempts: [
    { id: 'e1', score: 0.5 },
    { id: 'e2', score: 0.8 },
  ],
  hasFinalExam: true,
}
const meta = { enrolledLearners: 3, now: 1000, contentVersion: 4 }

describe('completion audit', () => {
  it('computes from records and names the deciding rows', () => {
    const r = runCompletionAudit(rule, records, meta)
    expect(r.status).toBe('done')
    if (r.status !== 'done') return
    expect(r.complete).toBe(true)
    expect(r.items.find((i) => i.key === 'exam')?.decidedBy).toEqual(['e2'])
    expect(r.items.find((i) => i.key === 'lessons')?.decidedBy).toEqual(['l1', 'l2'])
  })
  it('refuses to declare complete without a rule and states no learners', () => {
    expect(runCompletionAudit(null, records, meta).status).toBe('no_rule')
    expect(runCompletionAudit(rule, records, { ...meta, enrolledLearners: 0 }).status).toBe(
      'no_learners',
    )
  })
  it('reports not met when the exam or a stage is short', () => {
    const r = runCompletionAudit(
      rule,
      {
        ...records,
        examAttempts: [{ id: 'e1', score: 0.5 }],
        stages: [{ id: 's1', completed: false }],
      },
      meta,
    )
    expect(r.status === 'done' && r.complete).toBe(false)
    expect(r.status === 'done' && r.items.filter((i) => !i.met).map((i) => i.key)).toEqual([
      'exam',
      'projects',
    ])
  })
  it('skips the exam item when the course has no final exam', () => {
    const r = runCompletionAudit(rule, { ...records, hasFinalExam: false }, meta)
    expect(r.status === 'done' && r.items.map((i) => i.key)).toEqual(['lessons', 'projects'])
  })
  it('is out of date after a content or rule change', () => {
    const r = runCompletionAudit(rule, records, meta)
    expect(auditIsStale(r, { contentVersion: 4, ruleVersion: 2 })).toBe(false)
    expect(auditIsStale(r, { contentVersion: 5, ruleVersion: 2 })).toBe(true)
    expect(auditIsStale(r, { contentVersion: 4, ruleVersion: 3 })).toBe(true)
  })
  it('gives the same result byte for byte on unchanged records', () => {
    const a = auditFingerprint(runCompletionAudit(rule, records, meta))
    const b = auditFingerprint(runCompletionAudit(rule, structuredClone(records), meta))
    expect(a).toBe(b)
  })
})

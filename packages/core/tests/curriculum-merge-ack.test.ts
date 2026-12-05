import { describe, expect, it } from 'vitest'
import {
  acknowledgeProgress,
  applyResolutions,
  checkProgressAck,
  impactFingerprint,
  mergeCourses,
  progressAckState,
} from '../src/curriculum/authoring'
import { edit, makeCourse } from './authoring-fixtures'

describe('LMS-279 progress acknowledgement', () => {
  it('needs nothing when the merge touches no lesson', () => {
    const s = progressAckState([])
    expect(s.required).toBe(false)
    expect(checkProgressAck([], null)).toEqual({ ok: true })
  })

  it('blocks until acknowledged', () => {
    const impact = [
      'Lesson "sorting" is removed. Learner progress is stored by lesson slug, so progress on it no longer maps to anything.',
    ]
    const v = checkProgressAck(impact, null)
    expect(v).toMatchObject({ ok: false, reason: 'missing' })
    const ack = acknowledgeProgress(impact, new Date('2026-12-02T20:00:00Z'))
    expect(ack.at).toBe('2026-12-02T20:00:00.000Z')
    expect(checkProgressAck(impact, ack)).toEqual({ ok: true })
  })

  it('goes stale when the impact changes after the acknowledgement', () => {
    const a = ['Lesson "a" is removed.']
    const ack = acknowledgeProgress(a, new Date(0))
    const v = checkProgressAck([...a, 'Lesson "b" is removed.'], ack)
    expect(v).toMatchObject({ ok: false, reason: 'stale' })
  })

  it('the fingerprint ignores order and duplicates but not content', () => {
    expect(impactFingerprint(['b', 'a', 'a'])).toBe(impactFingerprint(['a', 'b']))
    expect(impactFingerprint(['a'])).not.toBe(impactFingerprint(['b']))
    expect(impactFingerprint([])).toBe('0:' + impactFingerprint([]).split(':')[1])
  })

  it('works on a real merge that removes a lesson', () => {
    const base = makeCourse()
    const ours = edit((c) => {
      c.modules[0]!.lessons.splice(1, 1)
    })
    const r = mergeCourses(base, ours, makeCourse())
    const impact = r.status === 'clean' ? r.progressImpact : applyResolutions(r, {}).progressImpact
    expect(impact.length).toBeGreaterThan(0)
    expect(checkProgressAck(impact, null).ok).toBe(false)
    expect(checkProgressAck(impact, acknowledgeProgress(impact, new Date(0))).ok).toBe(true)
  })
})

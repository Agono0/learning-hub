/** What the printed certificate may hold (LMS-231, LMS-233): score opt-in, no ids, print rules. */
import { describe, expect, it } from 'vitest'
import {
  SHEET_FORBIDDEN_KEYS,
  SHEET_PRINT_CSS,
  sheetFacts,
  sheetStateKey,
} from '../src/courses/certificate-sheet'

const base = {
  snapshot: {
    title: 'Drawing',
    lessons: 12,
    estHours: 6,
    examScore: 0.876,
    projects: ['Portrait'],
  },
  fallbackTitle: 'Fallback',
  issuedAt: '2026-05-01T00:00:00.000Z',
  code: 'ABCD234567',
  state: 'issued' as const,
}

describe('sheetFacts', () => {
  it('leaves the score and the projects out by default', () => {
    const f = sheetFacts({ ...base, includeScore: false })
    expect(f.scorePercent).toBeNull()
    expect(f.projects).toEqual([])
    expect(f).toMatchObject({ title: 'Drawing', lessons: 12, hours: 6, code: 'ABCD234567' })
  })

  it('includes the rounded score only when chosen', () => {
    expect(sheetFacts({ ...base, includeScore: true }).scorePercent).toBe(88)
    expect(
      sheetFacts({ ...base, snapshot: { title: 'x' }, includeScore: true }).scorePercent,
    ).toBeNull()
  })

  it('never carries a learner or device id, even if the snapshot has one', () => {
    const f = sheetFacts({
      ...base,
      snapshot: { ...base.snapshot, userId: 'u1', deviceId: 'd1' } as never,
      includeScore: true,
    })
    const keys = JSON.stringify(f)
    for (const k of SHEET_FORBIDDEN_KEYS) expect(keys).not.toContain(k)
    expect(keys).not.toContain('u1')
  })

  it('uses the stored title, falls back when it is blank, and hides zero hours', () => {
    expect(sheetFacts({ ...base, snapshot: { title: '  ' }, includeScore: false }).title).toBe(
      'Fallback',
    )
    expect(sheetFacts({ ...base, snapshot: { estHours: 0 }, includeScore: false }).hours).toBeNull()
  })
})

describe('print rules and state', () => {
  it('lets the printer choose A4 or Letter and keeps a margin', () => {
    expect(SHEET_PRINT_CSS).toContain('size: auto')
    expect(SHEET_PRINT_CSS).toContain('margin')
  })
  it('says nothing for a current certificate and names the other states', () => {
    expect(sheetStateKey('issued')).toBeNull()
    expect(sheetStateKey('revoked')).toBe('l9.sheet.state.revoked')
    expect(sheetStateKey('expired')).toBe('l9.sheet.state.expired')
  })
})

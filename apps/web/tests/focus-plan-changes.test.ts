/**
 * Plan changes during a session (spec 08 file 18, AMB-1802, F17). The rules are the core module's;
 * these cases hold that the screen applies them and decides none of them itself.
 */
import { describe, expect, it } from 'vitest'
import { applyPlanRefresh, rowsToShow, type PlanBlockRow } from '@/lib/focus-plan'

const row = (id: number, start: number, label: string): PlanBlockRow => ({
  id,
  date: '2026-12-04',
  startMinute: start,
  endMinute: start + 45,
  minutes: 45,
  label,
})
const a = row(1, 540, 'Statistics')
const b = row(2, 660, 'Reading')

describe('a refresh brings a change from another tab', () => {
  it('drops a deleted block and leaves the session running and its task alone', () => {
    const r = applyPlanRefresh({
      shown: [a, b],
      rows: [b],
      lockActive: false,
      sessionTask: 'Essay',
    })
    expect(r.deleted).toBe(true)
    expect(r.sessionContinues).toBe(true)
    expect(r.sessionTask).toBe('Essay')
    expect(r.starts).toBe(false)
    expect(r.confirms).toBe(false)
    expect(
      rowsToShow({ shown: [a, b], fetched: [b], lockActive: false, sessionTask: 'Essay' }).rows,
    ).toEqual([b])
  })

  it('a rename changes the line and never the session task', () => {
    const renamed = { ...a, label: 'Stats revision' }
    const r = applyPlanRefresh({
      shown: [a, b],
      rows: [renamed, b],
      lockActive: false,
      sessionTask: 'Statistics',
    })
    expect(r.renamedTitles).toEqual(['Stats revision'])
    expect(r.sessionTask).toBe('Statistics')
    expect(r.changed).toBe(true)
  })

  it('an inserted block is drawn and never started', () => {
    const r = applyPlanRefresh({ shown: [a], rows: [a, b], lockActive: false, sessionTask: 'x' })
    expect(r.inserted).toBe(true)
    expect(r.starts).toBe(false)
  })

  it('holds the change while the focus lock is on', () => {
    const out = rowsToShow({ shown: [a, b], fetched: [b], lockActive: true, sessionTask: 'x' })
    expect(out.rows).toEqual([a, b])
    expect(out.changed).toBe(true)
  })

  it('says nothing changed when the same rows come back', () => {
    const r = applyPlanRefresh({ shown: [a, b], rows: [a, b], lockActive: false, sessionTask: 'x' })
    expect(r.changed).toBe(false)
    expect(r.note).toBeNull()
  })

  it('carries one wrap up note when something changed', () => {
    const r = applyPlanRefresh({ shown: [a], rows: [], lockActive: false, sessionTask: 'x' })
    expect(r.note).toMatch(/plan changed/i)
  })
})

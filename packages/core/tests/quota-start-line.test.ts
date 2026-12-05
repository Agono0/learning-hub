import { describe, expect, it } from 'vitest'
import { METERS } from '../src/usage/meter'
import {
  API_COUNTING_LINES,
  START_LINES,
  metersWithoutStartLine,
  quotaDelta,
  startLineFor,
} from '../src/usage/start-line'

describe('start lines (QCT-001 rule 5)', () => {
  it('names a start line for every meter, and none for an unknown limit', () => {
    expect(metersWithoutStartLine()).toEqual([])
    for (const m of METERS) expect(startLineFor(m.limitKey)).toBeTruthy()
    expect(startLineFor('nope')).toBeNull()
  })
  it('keeps each start line to one sentence', () => {
    for (const line of Object.values(START_LINES)) {
      expect(line.match(/[.!?](\s|$)/g)?.length).toBe(1)
    }
  })
})

describe('automation runs (QCT-001 rules 1 and 2)', () => {
  it('counts at the first action, once', () => {
    expect(quotaDelta({ kind: 'automation-run', stage: 'requested' }).delta).toBe(0)
    expect(quotaDelta({ kind: 'automation-run', stage: 'first-action-started' }).delta).toBe(1)
    expect(
      quotaDelta({ kind: 'automation-run', stage: 'first-action-started', alreadyCounted: true })
        .delta,
    ).toBe(0)
  })
  it('never counts a refused run, a mid-run failure or a replay', () => {
    for (const stage of ['refused-before-start', 'failed-mid-run', 'replayed'] as const) {
      expect(quotaDelta({ kind: 'automation-run', stage }).delta).toBe(0)
    }
  })
  it('counts a started-then-failed-then-replayed run exactly once across its life', () => {
    const life = [
      quotaDelta({ kind: 'automation-run', stage: 'first-action-started' }),
      quotaDelta({ kind: 'automation-run', stage: 'failed-mid-run', alreadyCounted: true }),
      quotaDelta({ kind: 'automation-run', stage: 'replayed', alreadyCounted: true }),
    ]
    expect(life.reduce((n, d) => n + d.delta, 0)).toBe(1)
  })
})

describe('exports, writes and API calls (QCT-001 rules 3 and 4, QCT-002)', () => {
  it('counts an export at render start, not at request', () => {
    expect(quotaDelta({ kind: 'export-job', stage: 'requested' }).delta).toBe(0)
    expect(quotaDelta({ kind: 'export-job', stage: 'refused-before-render' }).delta).toBe(0)
    expect(quotaDelta({ kind: 'export-job', stage: 'render-started' }).delta).toBe(1)
  })
  it('keeps an export charged once when it fails after render start (decided reading of rule 3)', () => {
    let meter = 0
    for (const stage of ['requested', 'render-started', 'failed-after-render-start'] as const) {
      meter += quotaDelta({ kind: 'export-job', stage, alreadyCounted: meter > 0 }).delta
    }
    expect(meter).toBe(1)
    expect(quotaDelta({ kind: 'export-job', stage: 'failed-after-render-start' }).delta).toBe(0)
  })
  it('never charges a write the limit refused', () => {
    expect(quotaDelta({ kind: 'write', refusedByLimit: true }).delta).toBe(0)
    expect(quotaDelta({ kind: 'write', refusedByLimit: false }).delta).toBe(1)
  })
  it('counts a rate-limited call but not a bad key, a malformed body or an unknown route', () => {
    const d = (
      outcome: 'served' | 'rate-limited' | 'bad-credential' | 'malformed-body' | 'unknown-route',
    ) => quotaDelta({ kind: 'api-call', outcome }).delta
    expect([d('served'), d('rate-limited')]).toEqual([1, 1])
    expect([d('bad-credential'), d('malformed-body'), d('unknown-route')]).toEqual([0, 0, 0])
    expect(API_COUNTING_LINES).toHaveLength(3)
  })
  it('gives every decision a reason', () => {
    expect(quotaDelta({ kind: 'write', refusedByLimit: true }).reason).toMatch(/refused/)
  })
})

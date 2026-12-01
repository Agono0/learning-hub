import { describe, expect, it } from 'vitest'
import {
  OFFBOARDING_STEPS,
  exportAndDeletionTerms,
  offboardingRecord,
  runStep,
  startOffboarding,
  type OffboardingRun,
} from '../src/admin/offboarding'

const start = {
  id: 'run1',
  workspaces: ['w1', 'w2'],
  ownerId: 'u1',
  secondOwnerId: 'u2',
  confirmedStepList: [...OFFBOARDING_STEPS],
  confirmedAt: '2026-06-01T09:00:00Z',
}

function started(): OffboardingRun {
  const result = startOffboarding(start)
  if (!result.ok) throw new Error(result.reason)
  return result.run
}

describe('offboarding an organization (OFC-001 to OFC-003)', () => {
  it('starts from one confirmation of the whole ordered list and mails both owners', () => {
    const result = startOffboarding(start)
    if (!result.ok) throw new Error(result.reason)
    expect(result.run.steps.map((s) => s.step)).toEqual(['export', 'settle', 'delete', 'close'])
    expect(result.run.steps.every((s) => s.state === 'pending')).toBe(true)
    expect(result.mails.to).toEqual(['u1', 'u2'])
    expect(result.mails.kind).toBe('offboarding_started')
  })

  it('refuses a confirm list that is not the whole ordered list', () => {
    expect(startOffboarding({ ...start, confirmedStepList: ['export', 'delete'] }).ok).toBe(false)
    expect(
      startOffboarding({ ...start, confirmedStepList: ['delete', 'export', 'settle', 'close'] }).ok,
    ).toBe(false)
  })

  it('stops the run on a failed step and never runs a later step over it', () => {
    const run = started()
    const failed = runStep({
      run,
      step: 'export',
      outcome: { ok: false, detail: 'the export job could not start' },
      at: '2026-06-01T09:10:00Z',
    })
    expect(failed.ok).toBe(false)
    expect(failed.run.paused).toBe(true)
    expect(failed.run.steps[0]?.state).toBe('failed')
    expect(failed.reason).toContain('resume from this step')
    const blocked = runStep({
      run: failed.run,
      step: 'delete',
      outcome: { ok: true, detail: 'deleted' },
      at: '2026-06-01T09:20:00Z',
    })
    expect(blocked.ok).toBe(false)
    expect(blocked.reason).toContain('unforgivable order')
  })

  it('walks the steps in order and finishes only after the deletions', () => {
    let run = started()
    for (const step of ['export', 'settle', 'delete'] as const) {
      const result = runStep({
        run,
        step,
        outcome: { ok: true, detail: `${step} done` },
        at: '2026-06-02T09:00:00Z',
      })
      expect(result.ok).toBe(true)
      run = result.run
    }
    expect(run.steps.filter((s) => s.state === 'done')).toHaveLength(3)
    const terms = exportAndDeletionTerms({
      workspaces: ['w1', 'w2'],
      exportLinks: [
        { workspaceId: 'w1', url: 'https://example/export/1', expiresAt: '2026-06-09' },
      ],
      deletionWindows: [
        { workspaceId: 'w1', lapsesAt: '2026-06-10T09:00:00Z' },
        { workspaceId: 'w2', lapsesAt: '2026-06-12T09:00:00Z' },
      ],
    })
    expect(terms.finishWaitsUntil).toBe('2026-06-12T09:00:00Z')
    expect(terms.note).toContain('not instant')
  })

  it('records what was exported, settled and deleted, and what outlives the close', () => {
    const record = offboardingRecord({
      run: started(),
      exports: [{ workspaceId: 'w1', ref: 'export-1', expiresAt: '2026-06-09' }],
      settlements: [{ workspaceId: 'w1', outcome: 'settled, nothing owed' }],
      deletions: [{ workspaceId: 'w1', at: '2026-06-10T09:00:00Z' }],
      finishedAt: null,
    })
    expect(record.workspaces[0]).toEqual({
      workspaceId: 'w1',
      exportRef: 'export-1',
      exportExpiresAt: '2026-06-09',
      settleOutcome: 'settled, nothing owed',
      deletedAt: '2026-06-10T09:00:00Z',
    })
    expect(record.workspaces[1]?.exportRef).toBe('no export recorded')
    expect(record.obligationsOutliving.join(' ')).toContain('retention schedules keep running')
  })
})

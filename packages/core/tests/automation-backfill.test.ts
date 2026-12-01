/** Backfill: when a rule meets history (ARH-001, ARH-002). */
import { describe, expect, it } from 'vitest'
import {
  AutomationError,
  assertBackfillable,
  canBackfill,
  planBackfill,
  runKey,
  type AutomationRule,
  type BackfillSource,
  type RunGuard,
} from '../src/automations'

const rule = (over: Partial<AutomationRule> = {}): AutomationRule => ({
  id: 'r1',
  workspaceId: 'w',
  ownerId: 'u',
  name: 'Welcome',
  description: '',
  enabled: true,
  trigger: { type: 'form_submitted', formId: 'f1' },
  conditions: [{ path: 'payload.vip', operator: 'is', value: 'yes' }],
  actions: [{ type: 'send_notification', params: { title: 'Hi {{payload.name}}' } }],
  createdAt: 1,
  updatedAt: 1,
  ...over,
})

const src = (id: string, createdAt: string, values: Record<string, unknown>): BackfillSource => ({
  id,
  createdAt,
  data: { payload: values },
})

const permissive = { admit: () => ({ ok: true }) } as unknown as RunGuard

describe('canBackfill (rule 5)', () => {
  it('only a form-submission rule has a history to meet', () => {
    expect(canBackfill(rule())).toBe(true)
    expect(
      canBackfill(
        rule({
          trigger: { type: 'schedule', schedule: { every: 'day', at: '09:00', timeZone: 'UTC' } },
        }),
      ),
    ).toBe(false)
    expect(() => assertBackfillable(rule({ trigger: { type: 'manual' } }))).toThrowError(
      AutomationError,
    )
  })
})

describe('planBackfill', () => {
  const sources = [
    src('s2', '2026-01-02T00:00:00Z', { vip: 'yes', name: 'New' }),
    src('s1', '2026-01-01T00:00:00Z', { vip: 'yes', name: 'Old' }),
    src('s3', '2026-01-03T00:00:00Z', { vip: 'no', name: 'Skip' }),
  ]

  it('counts the matching history and plans one run per match (rules 1-2)', () => {
    const plan = planBackfill(rule(), sources, { guard: permissive, now: 10 })
    expect(plan.matched).toBe(2)
    expect(plan.runnable.map((r) => r.sourceId).sort()).toEqual(['s1', 's2'])
    expect(plan.duplicates).toBe(0)
    expect(plan.remaining).toBe(0)
  })

  it('renders the sample from the OLDEST match through the real planner (ARH-002)', () => {
    const plan = planBackfill(rule(), sources, { guard: permissive, now: 10 })
    expect(plan.sample?.sourceId).toBe('s1')
    expect(plan.sample?.actions[0]?.params['title']).toBe('Hi Old')
  })

  it('a source already run under the same key is a duplicate, never a second send (rule 3)', () => {
    const seen = new Set([runKey('r1', 's1')])
    const plan = planBackfill(rule(), sources, { seen, guard: permissive, now: 10 })
    expect(plan.runnable.map((r) => r.sourceId)).toEqual(['s2'])
    expect(plan.duplicates).toBe(1)
  })

  it('the quota cut is counted as remaining, never borrowed (rule 4)', () => {
    let left = 1
    const guard = {
      admit: () => (left-- > 0 ? { ok: true } : { ok: false, reason: 'quota' as const }),
    } as unknown as RunGuard
    const plan = planBackfill(rule(), sources, { guard, now: 10 })
    expect(plan.runnable).toHaveLength(1)
    expect(plan.remaining).toBe(1)
  })
})

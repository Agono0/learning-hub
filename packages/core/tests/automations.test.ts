import { describe, expect, it } from 'vitest'
import {
  AutomationError,
  assertValidAction,
  assertValidTrigger,
  backoffMs,
  classifyFailure,
  conditionsHold,
  executeRun,
  missedFire,
  nextFireAfter,
  planRun,
  redactSecrets,
  renderTemplate,
  RunGuard,
  validateRule,
  dryRun,
  type AutomationRule,
} from '../src/automations'

const draft = {
  name: 'Notify',
  trigger: { type: 'event', event: 'quest.completed' },
  conditions: [{ path: 'payload.questId', operator: 'is', value: 'daily' }],
  actions: [{ type: 'send_notification', params: { title: 'Done {{payload.questId}}' } }],
}
function rule(over: Partial<AutomationRule> = {}): AutomationRule {
  const d = validateRule(draft)
  return {
    id: 'r1',
    workspaceId: 'w',
    ownerId: 'u',
    enabled: true,
    createdAt: 0,
    updatedAt: 0,
    ...d,
    ...over,
  }
}

describe('rule validation', () => {
  it('refuses a rule that reads mail unless the person made it (EML-005 rule 2)', () => {
    const mailRuleDraft = { ...draft, trigger: { type: 'event', event: 'capture.mail.received' } }
    // A template is not the person: refused, and the code names the rule it broke.
    expect(() => validateRule(mailRuleDraft, { source: 'template' })).toThrow(AutomationError)
    try {
      validateRule(mailRuleDraft, { source: 'imported' })
      throw new Error('expected a refusal')
    } catch (err) {
      expect((err as InstanceType<typeof AutomationError>).code).toBe('rule_mail_needs_person')
      expect((err as Error).message).toMatch(/only you/i)
    }
    // The person may make it, which is what the warning on save is for; the event catalog is a
    // separate gate and has no mail event, so nothing else about this draft passes.
    expect(validateRule(mailRuleDraft).name).toBe('Notify')
  })

  it('accepts a good rule and refuses two triggers', () => {
    expect(validateRule(draft).name).toBe('Notify')
    expect(() => validateRule({ ...draft, triggers: [1, 2], trigger: undefined })).toThrow(
      AutomationError,
    )
  })
  it('refuses any-of groups with a named code', () => {
    try {
      validateRule({ ...draft, conditions: [{ any: [] }] })
      expect.fail()
    } catch (e) {
      expect((e as AutomationError).code).toBe('rule_any_of')
    }
  })
  it('needs actions and a name', () => {
    expect(() => validateRule({ ...draft, actions: [] })).toThrow(/at least one action/)
    expect(() => validateRule({ ...draft, name: ' ' })).toThrow(/name/)
  })
})

describe('triggers and schedules', () => {
  it('refuses excluded and unknown events', () => {
    expect(() => assertValidTrigger({ type: 'event', event: 'billing.paid' })).toThrow(
      /cannot be used/,
    )
    expect(() => assertValidTrigger({ type: 'event', event: 'nope' })).toThrow(/Unknown/)
    expect(() => assertValidTrigger({ type: 'event', event: 'goal.completed' })).not.toThrow()
  })
  it('computes daily, weekly and month-end fires in a zone', () => {
    const daily = { every: 'day', at: '09:00', timeZone: 'UTC' } as const
    expect(nextFireAfter(daily, Date.UTC(2026, 0, 1, 8))).toBe(Date.UTC(2026, 0, 1, 9))
    expect(nextFireAfter(daily, Date.UTC(2026, 0, 1, 9))).toBe(Date.UTC(2026, 0, 2, 9))
    const weekly = { every: 'week', at: '10:30', weekday: 1, timeZone: 'UTC' } as const
    expect(new Date(nextFireAfter(weekly, Date.UTC(2026, 0, 1))).getUTCDay()).toBe(1)
    const month = { every: 'month', at: '00:00', dayOfMonth: 31, timeZone: 'UTC' } as const
    expect(nextFireAfter(month, Date.UTC(2026, 1, 1))).toBe(Date.UTC(2026, 1, 28))
  })
  it('honours the zone offset', () => {
    const cairo = { every: 'day', at: '09:00', timeZone: 'Africa/Cairo' } as const
    const t = nextFireAfter(cairo, Date.UTC(2026, 0, 1, 0))
    expect(new Date(t).getUTCHours()).toBe(7) // UTC+2 in January
  })
  it('catches up once after an outage', () => {
    const daily = { every: 'day', at: '09:00', timeZone: 'UTC' } as const
    expect(missedFire(daily, Date.UTC(2026, 0, 1, 10), Date.UTC(2026, 0, 5, 10))).toBe(
      Date.UTC(2026, 0, 5, 9),
    )
    expect(missedFire(daily, Date.UTC(2026, 0, 1, 10), Date.UTC(2026, 0, 2, 8))).toBeNull()
  })
})

describe('conditions, actions, templates', () => {
  it('reads dotted paths and treats missing as empty', () => {
    expect(conditionsHold([{ path: 'a.b', operator: 'is', value: 1 }], { a: { b: 1 } })).toBe(true)
    expect(conditionsHold([{ path: 'a.z', operator: 'is_empty' }], { a: {} })).toBe(true)
  })
  it('checks action params strictly', () => {
    expect(() => assertValidAction({ type: 'eval', params: {} })).toThrow(/Unknown action/)
    expect(() => assertValidAction({ type: 'wait', params: { seconds: 99999 } })).toThrow(/wait is/)
    expect(() =>
      assertValidAction({ type: 'add_tag', params: { objectId: 'x', tag: 't', extra: 1 } }),
    ).toThrow(/no parameter/)
  })
  it('renders once and reports missing paths', () => {
    const r = renderTemplate('hi {{a}} {{b}}', (p) => (p === 'a' ? '{{b}}' : undefined))
    expect(r.text).toBe('hi {{b}} ')
    expect(r.missing).toEqual(['b'])
  })
})

describe('runs', () => {
  const subject = { sourceId: 'e1', data: { payload: { questId: 'daily' } }, objectKey: 'q' }
  it('plans, dedupes and skips', () => {
    const p = planRun(rule(), subject, { now: 0 })
    expect(p.status).toBe('ready')
    if (p.status !== 'ready') return
    expect(p.actions[0]!.params['title']).toBe('Done daily')
    expect(planRun(rule(), subject, { now: 0, seen: new Set([p.runKey]) })).toEqual({
      status: 'skipped',
      reason: 'duplicate',
    })
    expect(
      planRun(rule(), { ...subject, data: { payload: { questId: 'x' } } }, { now: 0 }),
    ).toEqual({ status: 'skipped', reason: 'conditions' })
    expect(planRun(rule({ enabled: false }), subject, { now: 0 })).toEqual({
      status: 'skipped',
      reason: 'disabled',
    })
  })
  it('refuses on depth, object and rule rate', () => {
    const g = new RunGuard()
    expect(planRun(rule(), { ...subject, depth: 6 }, { now: 0, guard: g })).toEqual({
      status: 'refused',
      reason: 'depth',
    })
    for (let i = 0; i < 10; i++)
      expect(planRun(rule(), { ...subject, sourceId: `o${i}` }, { now: i, guard: g }).status).toBe(
        'ready',
      )
    expect(planRun(rule(), { ...subject, sourceId: 'o11' }, { now: 20, guard: g })).toEqual({
      status: 'refused',
      reason: 'object-rate-limit',
    })
    const g2 = new RunGuard()
    let last = ''
    for (let i = 0; i < 62; i++) {
      const p = planRun(
        rule(),
        { ...subject, sourceId: `p${i}`, objectKey: `k${i}` },
        { now: i, guard: g2 },
      )
      last = p.status === 'refused' ? p.reason : p.status
    }
    expect(last).toBe('rate-limit')
  })
  it('stops on a failure, marks the rest not-run and redacts', async () => {
    const acts = [
      { type: 'a', params: { token: 'x' }, continueOnError: false, missing: [] },
      { type: 'b', params: {}, continueOnError: false, missing: [] },
    ]
    const res = await executeRun(acts, async () => ({
      ok: false,
      error: { status: 503, message: 'down' },
    }))
    expect(res.outcome).toBe('failed')
    expect(res.retryable).toBe(true)
    expect(res.steps.map((s) => s.outcome)).toEqual(['failed', 'not-run'])
    expect((res.steps[0]!.params as { token: string }).token).toBe('[redacted]')
  })
  it('continueOnError gives partial', async () => {
    let n = 0
    const acts = [
      { type: 'a', params: {}, continueOnError: true, missing: [] },
      { type: 'b', params: {}, continueOnError: false, missing: [] },
    ]
    const res = await executeRun(acts, async () =>
      n++ === 0 ? { ok: false, error: { status: 400, message: 'bad' } } : { ok: true },
    )
    expect(res.outcome).toBe('partial')
    expect(res.retryable).toBe(false)
  })
  it('dry run does not need the rule to be enabled', () => {
    const d = dryRun(rule({ enabled: false }), subject, 0)
    expect(d.wouldRun).toBe(true)
  })
})

describe('retry', () => {
  it('classifies and backs off', () => {
    expect(classifyFailure({ status: 429 })).toBe('transient')
    expect(classifyFailure({ status: 404 })).toBe('permanent')
    expect(classifyFailure({ code: 'timeout' })).toBe('transient')
    expect(backoffMs(1)).toBe(0)
    expect(backoffMs(2, () => 0.5)).toBe(60000)
    expect(backoffMs(7)).toBeNull()
  })
  it('redacts nested secrets', () => {
    expect(redactSecrets({ a: { Authorization: 'x', ok: 1 } })).toEqual({
      a: { Authorization: '[redacted]', ok: 1 },
    })
  })
})

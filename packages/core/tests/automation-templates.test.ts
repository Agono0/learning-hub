/** Rule templates (AUA-003): the starter list, fill checks, and the secret scan. */
import { describe, expect, it } from 'vitest'
import {
  AutomationError,
  RULE_TEMPLATES,
  assertTemplateClean,
  findTemplate,
  instantiateTemplate,
  validateRule,
} from '../src/automations'

describe('rule templates', () => {
  it('offers a short stated starter list whose ids are unique and stable', () => {
    expect(RULE_TEMPLATES.length).toBeGreaterThanOrEqual(3)
    expect(RULE_TEMPLATES.length).toBeLessThanOrEqual(6)
    const ids = RULE_TEMPLATES.map((t) => t.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('no template carries a secret-shaped field or address (rule 2)', () => {
    for (const t of RULE_TEMPLATES) expect(() => assertTemplateClean(t)).not.toThrow()
  })

  it('every built draft passes the same validation as an authored rule (rule 3)', () => {
    const fills: Record<string, Record<string, string>> = {
      'completion-notify': {},
      'track-in-database': { databaseId: 'db-1' },
      'weekly-review': { weekday: '5', hour: '18', timeZone: 'Africa/Cairo' },
    }
    for (const t of RULE_TEMPLATES) {
      const { draft } = instantiateTemplate(t.id, fills[t.id] ?? {})
      expect(validateRule(draft).name).toBe(draft.name)
    }
  })

  it('instantiates the track template with the picked database id', () => {
    const { template, draft } = instantiateTemplate('track-in-database', {
      databaseId: 'db-9',
    })
    expect(template.writesPerEvent).toBe(true)
    expect(draft.trigger).toEqual({ type: 'event', event: 'quest.completed' })
    expect(draft.actions[0]).toMatchObject({
      type: 'create_row',
      params: { databaseId: 'db-9' },
    })
  })

  it('builds the weekly review schedule from weekday, hour and timezone', () => {
    const { draft } = instantiateTemplate('weekly-review', {
      weekday: '1',
      hour: '7',
      timeZone: 'Europe/London',
    })
    expect(draft.trigger).toEqual({
      type: 'schedule',
      schedule: { every: 'week', weekday: 1, at: '07:00', timeZone: 'Europe/London' },
    })
  })

  it('refuses an unknown template and an unknown fill key', () => {
    expect(() => instantiateTemplate('nope', {})).toThrowError(AutomationError)
    expect(() => instantiateTemplate('completion-notify', { surprise: 'x' })).toThrowError(
      /no placeholder/,
    )
  })

  it('names the placeholder when a required fill is missing or out of range', () => {
    expect(() => instantiateTemplate('track-in-database', {})).toThrowError(/databaseId/)
    expect(() =>
      instantiateTemplate('weekly-review', { weekday: '9', hour: '7', timeZone: 'UTC' }),
    ).toThrowError(/weekday/)
    expect(() =>
      instantiateTemplate('weekly-review', { weekday: '1', hour: '7', timeZone: 'Mars/Olympus' }),
    ).toThrowError(/timeZone/)
  })

  it('findTemplate returns the template by id and nothing for a stranger', () => {
    expect(findTemplate('weekly-review')?.version).toBe(1)
    expect(findTemplate('nope')).toBeUndefined()
  })

  it('the secret scan catches a planted token field', () => {
    const dirty = {
      ...RULE_TEMPLATES[0]!,
      id: 'dirty',
      build: () => ({
        name: 'x',
        description: '',
        trigger: { type: 'event' as const, event: 'quest.completed' },
        conditions: [],
        actions: [{ type: 'send_notification', params: { token: 'abc' } }],
      }),
    }
    expect(() => assertTemplateClean(dirty)).toThrowError(/token/)
  })
})

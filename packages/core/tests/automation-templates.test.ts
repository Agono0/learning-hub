/** Rule templates (AUA-003): the starter list, fill checks, and the secret scan. */
import { describe, expect, it } from 'vitest'
import { createTranslator } from '../src/i18n'
import { L3_SETTING_DEFS, optionKey } from '../src/settings/l3-definitions'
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

/**
 * The hints and the option labels name numbers, and the numbers have to arrive as params (#3947).
 *
 * A digit typed into the sentence is a Latin digit inside an Arabic sentence whatever the reader's
 * numeral setting says. A number passed as a param goes through the translator's own formatter
 * (`write()` in src/i18n/index.ts, which sends a number through `formatNumber` and leaves a string
 * alone), so the digits are the reader's. That is the whole reason these params are numbers.
 *
 * The rendered text is compared against the template, not only searched for braces: a translator
 * with no catalog for the key returns the key itself, which holds no brace and would pass an
 * assertion that only looks for `{`. `not.toBe(key)` is what makes a missing catalog red here
 * instead of quiet.
 */
describe('hints and option labels carry their numbers as params', () => {
  const en = createTranslator('en')

  it('renders every template hint with its own params, and none of them keeps a placeholder', () => {
    const placeholders = RULE_TEMPLATES.flatMap((template) => template.placeholders)
    expect(placeholders.length).toBeGreaterThan(0)
    for (const ph of placeholders) {
      const rendered = en.t(ph.hintKey, ph.hintParams)
      expect(rendered, `${ph.key}: the catalog has no sentence for ${ph.hintKey}`).not.toBe(ph.hintKey)
      expect(rendered, `${ph.key}: the hint still shows a placeholder`).not.toContain('{')
      if (ph.kind === 'number') {
        expect(
          Object.keys(ph.hintParams ?? {}).length,
          `${ph.key}: a number hint declares no params, so its digits are written into the sentence`,
        ).toBeGreaterThan(0)
        expect(rendered, `${ph.key}: the hint shows no number at all`).toMatch(/[0-9]/)
      }
    }
  })

  it('renders the time format description and every option label the same way', () => {
    const def = L3_SETTING_DEFS.find((d) => d.id === 'calendar.time-format')
    expect(def, 'the calendar time-format definition is gone').toBeTruthy()
    const description = en.t(def!.descriptionKey, def!.descriptionParams)
    expect(description).not.toBe(def!.descriptionKey)
    expect(description).not.toContain('{')
    expect(description).toMatch(/[0-9]/)
    const options = def!.options ?? []
    expect(options.length).toBeGreaterThan(0)
    for (const option of options) {
      const label = en.t(optionKey(def!, option), def!.optionParams?.[option])
      expect(label, `${option}: the catalog has no label`).not.toBe(optionKey(def!, option))
      expect(label, `${option}: the label still shows a placeholder`).not.toContain('{')
    }
    for (const option of ['12h', '24h'])
      expect(
        en.t(optionKey(def!, option), def!.optionParams?.[option]),
        `${option}: the label shows no number, so its digits are written into the catalog`,
      ).toMatch(/[0-9]/)
  })
})

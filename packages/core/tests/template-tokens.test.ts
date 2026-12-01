import { describe, expect, it } from 'vitest'
import {
  expandTemplate,
  formatTemplateDate,
  formatTemplateTime,
  usedTemplateTokens,
} from '../src/pages/template-tokens'

// 2026-12-01 22:30 UTC: already Dec 2 in Cairo (UTC+2), still Dec 1 in Los Angeles.
const NOW = Date.UTC(2026, 11, 1, 22, 30)
const ctx = (extra = {}) => ({
  now: NOW,
  timeZone: 'UTC',
  title: 'Week 3',
  user: 'Ahmed',
  workspace: 'Study',
  uuid: () => 'uuid-1',
  ...extra,
})

describe('expandTemplate', () => {
  it('expands the seven tokens', () => {
    const r = expandTemplate(
      '{{date}} {{time}} {{title}} {{user}} {{workspace}} {{uuid}}[{{cursor}}]',
      ctx(),
    )
    expect(r.text).toBe('2026-12-01 22:30 Week 3 Ahmed Study uuid-1[]')
    expect(r.cursor).toBe(r.text.length - 1)
    expect(r.warnings).toEqual([])
  })

  it('takes only named date formats', () => {
    expect(expandTemplate('{{date:iso}}', ctx()).text).toBe('2026-12-01')
    expect(expandTemplate('{{date:weekday}}', ctx()).text).toBe('Tuesday')
    expect(expandTemplate('{{date:long}}', ctx()).text).toBe('December 1, 2026')
    const bad = expandTemplate('{{date:YYYY}}', ctx())
    expect(bad.text).toBe('{{date:YYYY}}')
    expect(bad.warnings).toEqual([{ token: '{{date:YYYY}}', reason: 'bad_format', at: 0 }])
  })

  it('uses the zone on the request, not the server zone', () => {
    expect(formatTemplateDate(NOW, 'iso', 'Africa/Cairo')).toBe('2026-12-02')
    expect(formatTemplateDate(NOW, 'iso', 'America/Los_Angeles')).toBe('2026-12-01')
    expect(formatTemplateTime(NOW, 'Africa/Cairo')).toBe('00:30')
    expect(formatTemplateDate(NOW, 'iso', 'Not/AZone')).toBe('2026-12-01')
  })

  it('names the weekday in the requested locale', () => {
    expect(formatTemplateDate(NOW, 'weekday', 'UTC', 'ar')).toBe(
      new Intl.DateTimeFormat('ar', { weekday: 'long', timeZone: 'UTC' }).format(new Date(NOW)),
    )
  })

  it('keeps only the first cursor and removes the rest', () => {
    const r = expandTemplate('a{{cursor}}b{{cursor}}c', ctx())
    expect(r.text).toBe('abc')
    expect(r.cursor).toBe(1)
  })

  it('reports no cursor when there is none', () => {
    expect(expandTemplate('plain', ctx()).cursor).toBeNull()
  })

  it('leaves an unknown token as text and warns', () => {
    const r = expandTemplate('x {{datee}} y', ctx())
    expect(r.text).toBe('x {{datee}} y')
    expect(r.warnings).toEqual([{ token: '{{datee}}', reason: 'unknown_token', at: 2 }])
  })

  it('does not warn for a name the variable layer owns', () => {
    const r = expandTemplate('{{topic}}', ctx({ knownVariables: new Set(['topic']) }))
    expect(r.text).toBe('{{topic}}')
    expect(r.warnings).toEqual([])
  })

  it('writes a literal double brace after a backslash', () => {
    expect(expandTemplate('\\{{date}}', ctx()).text).toBe('{{date}}')
  })

  it('never expands inside fenced or inline code', () => {
    const body = [
      '{{title}}',
      '```',
      '{{title}}',
      '```',
      'use `{{title}}` and {{title}}',
      '~~~',
      '{{user}}',
      '~~~',
      '{{user}}',
    ].join('\n')
    expect(expandTemplate(body, ctx()).text).toBe(
      [
        'Week 3',
        '```',
        '{{title}}',
        '```',
        'use `{{title}}` and Week 3',
        '~~~',
        '{{user}}',
        '~~~',
        'Ahmed',
      ].join('\n'),
    )
  })

  it('treats an unclosed fence as code to the end', () => {
    expect(expandTemplate('```\n{{title}}', ctx()).text).toBe('```\n{{title}}')
  })

  it('keeps a shorter inner fence inside a longer block', () => {
    const body = '````\n```\n{{title}}\n````\n{{title}}'
    expect(expandTemplate(body, ctx()).text).toBe('````\n```\n{{title}}\n````\nWeek 3')
  })

  it('is stable when applied to already expanded text', () => {
    const once = expandTemplate('{{title}}', ctx()).text
    expect(expandTemplate(once, ctx({ title: 'Other' })).text).toBe('Week 3')
  })

  it('reports warning offsets against the whole input across code spans', () => {
    const r = expandTemplate('`a` {{nope}}', ctx())
    expect(r.warnings[0].at).toBe(4)
  })
})

describe('usedTemplateTokens', () => {
  it('lists built in tokens once, skips escaped and unknown ones', () => {
    expect(usedTemplateTokens('{{date}} {{date:long}} \\{{title}} {{nope}} {{user}}')).toEqual([
      'date',
      'user',
    ])
  })
})

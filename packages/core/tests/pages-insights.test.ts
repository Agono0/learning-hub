/**
 * Page counts and health checks (spec 04.26 PGS-370, PGS-374): segmentation in three scripts,
 * code kept out of words, reading time and rate, empty headings, stale dates, dismissals and the cap.
 */
import { describe, expect, it } from 'vitest'
import { clampRate, countText } from '../src/pages/counts'
import {
  HEALTH_FINDING_LIMIT,
  emptyHeadings,
  healthReportText,
  runHealthChecks,
  staleDates,
} from '../src/pages/health'

const DAY = 86_400_000

describe('counts', () => {
  it('counts Latin words and characters, with and without spaces', () => {
    const c = countText('Hello brave world')
    expect(c).toMatchObject({ words: 3, characters: 17, charactersNoSpaces: 15, blocks: 1 })
  })

  it('segments Arabic and Chinese by their own rules', () => {
    expect(countText('مرحبا بكم في الصفحة').words).toBe(4)
    expect(countText('今天我们学习汉语').words).toBeGreaterThanOrEqual(3)
  })

  it('keeps code out of words and reading time but in characters', () => {
    const c = countText('one two\n\n```\nconst a = 1\n```\n')
    expect(c.words).toBe(2)
    expect(c.hasCode).toBe(true)
    expect(c.codeCharacters).toBe('const a = 1'.length)
    expect(c.characters).toBeGreaterThan('one two'.length)
    expect(c.blocks).toBe(2)
  })

  it('rounds reading time up with a short page under one minute', () => {
    expect(countText('word '.repeat(29)).readingMinutes).toBe('under-1')
    expect(countText('word '.repeat(200)).readingMinutes).toBe(1)
    expect(countText('word '.repeat(201)).readingMinutes).toBe(2)
    const arabic = countText('كلمة '.repeat(181))
    expect(arabic.rate).toBe(180)
    expect(arabic.readingMinutes).toBe(2)
  })

  it('clamps the workspace rate between 100 and 400', () => {
    expect(clampRate(20)).toBe(100)
    expect(clampRate(900)).toBe(400)
    expect(countText('word '.repeat(300), { rate: 100 }).readingMinutes).toBe(3)
  })
})

describe('health checks', () => {
  it('finds a heading with nothing before the next heading of its level', () => {
    const md = '# A\n\ntext\n\n## Empty\n\n# B\n\n## Fine\nbody\n\n### Last'
    const found = emptyHeadings(md)
    expect(found.map((f) => f.text)).toEqual(['Empty', 'Last'])
    expect(md.slice(found[0]!.from, found[0]!.to)).toBe('## Empty')
  })

  it('treats a nested heading as content and ignores code', () => {
    expect(emptyHeadings('# A\n## B\nbody')).toHaveLength(0)
    expect(emptyHeadings('```\n# not a heading\n```')).toHaveLength(0)
  })

  it('finds ISO dates older than the threshold and skips invalid ones', () => {
    const now = Date.UTC(2026, 11, 1)
    const found = staleDates('due 2024-01-05 and 2026-11-30 and 2024-02-31', now)
    expect(found.map((f) => f.text)).toEqual(['2024-01-05'])
    expect(staleDates('on 2026-11-01', now, 10)).toHaveLength(1)
    expect(staleDates('2026-12-01', now + DAY)).toHaveLength(0)
  })

  it('remembers dismissals, caps findings at 200 and exports only as text', () => {
    const now = Date.UTC(2026, 11, 1)
    const md = Array.from({ length: 205 }, (_, i) => `# H${i}`).join('\n') + '\nold 2020-05-05'
    const all = runHealthChecks({ markdown: md, now })
    expect(all['empty-heading'].findings).toHaveLength(HEALTH_FINDING_LIMIT)
    expect(all['empty-heading'].more).toBe(4)
    const dismissed = runHealthChecks({
      markdown: md,
      now,
      dismissed: new Set(['stale-date:2020-05-05']),
    })
    expect(dismissed['stale-date'].findings).toHaveLength(0)
    expect(healthReportText(all).split('\n')[0]).toBe('empty-heading\tH0')
  })
})

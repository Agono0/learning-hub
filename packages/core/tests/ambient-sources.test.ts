import { describe, expect, it } from 'vitest'
import {
  AMBIENT_SOURCES,
  MAX_ACTIVE_SOURCES,
  SOURCE_MAX_AGE_MS,
  SOURCE_PRIORITY,
  fallbackFor,
  hasContent,
  priorityRank,
  renderableSources,
  selectSources,
} from '../src/ambient/sources'
import type { SourceState } from '../src/ambient/sources'

const on = (
  source: SourceState['source'],
  text: string | null = 'x',
  ageMs?: number,
): SourceState => ({
  source,
  enabled: true,
  text,
  ageMs,
})

describe('ambient content sources (AMB-1100)', () => {
  it('lists eight sources and a four source cap', () => {
    expect(AMBIENT_SOURCES).toHaveLength(8)
    expect(MAX_ACTIVE_SOURCES).toBe(4)
    expect(SOURCE_PRIORITY).toEqual(['timer', 'task', 'next-block', 'streak', 'note', 'image'])
  })

  it('orders by priority with the clock first and caps at four', () => {
    const states = [
      on('image'),
      on('note'),
      on('streak'),
      on('next-block'),
      on('task'),
      on('timer'),
      on('clock'),
    ]
    expect(selectSources(states)).toEqual(['clock', 'timer', 'task', 'next-block'])
    expect(priorityRank('clock')).toBeLessThan(priorityRank('timer'))
    expect(priorityRank('breathing')).toBe(SOURCE_PRIORITY.length)
  })

  it('ignores sources that are off', () => {
    expect(selectSources([{ source: 'timer', enabled: false, text: '10:00' }])).toEqual([])
  })

  it('never renders an empty or a day old source', () => {
    expect(hasContent(on('timer', null))).toBe(false)
    expect(hasContent(on('timer', '   '))).toBe(false)
    expect(hasContent(on('timer', '10:00', SOURCE_MAX_AGE_MS))).toBe(true)
    expect(hasContent(on('timer', '10:00', SOURCE_MAX_AGE_MS + 1))).toBe(false)

    const rendered = renderableSources([
      on('clock', '21:30'),
      on('timer', '10:00'),
      on('task', null),
      on('streak', '12 days', SOURCE_MAX_AGE_MS + 1),
    ])
    expect(rendered.map((r) => r.source)).toEqual(['clock', 'timer'])
    expect(rendered[1]).toEqual({ source: 'timer', text: '10:00' })
  })

  it('carries the age of a value from a closed session', () => {
    const rendered = renderableSources([on('task', 'Read chapter 4', 3_600_000)])
    expect(rendered).toEqual([{ source: 'task', text: 'Read chapter 4', ageMs: 3_600_000 }])
  })

  it('falls back predictably when nothing is on', () => {
    expect(fallbackFor([])).toBe('plain')
    expect(fallbackFor(['clock'])).toBe('clock-only')
    expect(fallbackFor(['clock', 'timer'])).toBeNull()
  })
})

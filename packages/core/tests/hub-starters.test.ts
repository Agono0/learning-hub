/**
 * Hub starter templates (spec 05.34, KNW-483).
 */
import { describe, expect, it } from 'vitest'
import { HUB_STARTERS, applyStarter } from '../src/pages/hub-starters'
import type { HubPage } from '../src/pages/hub'

const emptyHub: HubPage = { id: 'hub-1', isHub: true, sections: [] }

describe('HUB_STARTERS', () => {
  it('has the three starters in both languages, each with 3 to 6 sections', () => {
    for (const lang of ['en', 'ar'] as const) {
      const starters = HUB_STARTERS[lang]
      expect(starters.map((s) => s.id)).toEqual(['topic', 'project', 'course'])
      for (const starter of starters) {
        expect(starter.sections.length).toBeGreaterThanOrEqual(3)
        expect(starter.sections.length).toBeLessThanOrEqual(6)
        for (const section of starter.sections) {
          expect(section.heading.trim()).not.toBe('')
          expect(section.hint.trim()).not.toBe('')
        }
      }
    }
  })

  it('names the sections the spec names', () => {
    expect(HUB_STARTERS.en.find((s) => s.id === 'topic')!.sections.map((s) => s.heading)).toEqual([
      'Overview',
      'Key notes',
      'Open questions',
      'Sources',
    ])
    expect(HUB_STARTERS.en.find((s) => s.id === 'project')!.sections.map((s) => s.heading)).toEqual(
      ['Goal', 'Plan', 'Notes', 'Decisions'],
    )
    expect(HUB_STARTERS.en.find((s) => s.id === 'course')!.sections.map((s) => s.heading)).toEqual([
      'Syllabus',
      'Lessons',
      'Cards',
      'Resources',
    ])
  })

  it('writes Arabic headings in Arabic and uses no external artwork', () => {
    const arabic = HUB_STARTERS.ar.find((s) => s.id === 'topic')!
    expect(arabic.sections[0].heading).toBe('نظرة عامة')
    for (const lang of ['en', 'ar'] as const) {
      for (const starter of HUB_STARTERS[lang]) {
        for (const section of starter.sections) {
          expect(section.heading).not.toContain('http')
          expect(section.hint).not.toContain('http')
        }
      }
    }
  })
})

describe('applyStarter', () => {
  it('adds the sections at the end and keeps what the page holds', () => {
    const existing: HubPage = {
      id: 'hub-1',
      isHub: true,
      sections: [{ id: 's1', title: 'Mine', links: ['p1'] }],
    }
    const out = applyStarter(existing, HUB_STARTERS.en[0])
    expect(out.sections.map((s) => s.title)).toEqual([
      'Mine',
      'Overview',
      'Key notes',
      'Open questions',
      'Sources',
    ])
    expect(out.sections[0].links).toEqual(['p1'])
  })

  it('does not reuse a section id the hub already has', () => {
    const existing: HubPage = {
      id: 'hub-1',
      isHub: true,
      sections: [{ id: 'starter-topic-1', title: 'Taken', links: [] }],
    }
    const out = applyStarter(existing, HUB_STARTERS.en[0])
    const ids = out.sections.map((s) => s.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids[1]).toBe('starter-topic-1-2')
  })

  it('works on an empty hub', () => {
    expect(applyStarter(emptyHub, HUB_STARTERS.ar[1]).sections).toHaveLength(4)
  })
})

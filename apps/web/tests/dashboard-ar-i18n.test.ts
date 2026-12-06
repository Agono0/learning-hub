import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildAgenda } from '@learning-hub/core/agenda'
import { CATALOGS } from '@learning-hub/core/i18n/index'
import { makeDashCopy } from '../src/lib/dashboard-copy'
import { nextAction } from '../src/components/dashboard/TodayHero'
import { dataAgeLabel } from '../src/components/dashboard/layout'
import { focusBadgeLabel } from '../src/components/dashboard/momentum-model'
import type { DashboardData } from '../src/server/handlers/dashboard/route'
import { SYSTEM_COPY_KEYS } from '../src/components/dashboard/systems/copy'
import { DASHBOARD_SYSTEMS } from '../src/components/dashboard/systems/registry'
import { stripIsolates } from '@learning-hub/core/i18n/isolate'
import { copy } from './support/copy'
import { widgetTitle } from '../src/components/dashboard/systems/blocks'
import { BUILT_IN_WIDGETS } from '../src/components/dashboard/widgets'

/**
 * The Today dashboard under Arabic. Two guards:
 * 1. A source scan: no component under the dashboard may carry English as a JSX text node or as a
 *    label, title, placeholder or alt attribute. Copy goes through `c('dash.*', fallback)`.
 * 2. A behaviour check: the pure builders return Arabic, with no Latin letters, for every branch.
 */

const ROOT = join(__dirname, '..')
const FILES = [
  join(ROOT, 'app/page.tsx'),
  join(ROOT, 'src/components/QuickReviewWidget.tsx'),
  ...walk(join(ROOT, 'src/components/dashboard')),
]

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) return walk(p)
    return p.endsWith('.tsx') ? [p] : []
  })
}

/** Text that is allowed to stay Latin: units, symbols and product terms that read the same in Arabic. */
const ALLOWED = new Set(['XP', 'CRI', 'FSRS'])

function stripComments(src: string): string {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')
}

function hardcodedEnglish(src: string): string[] {
  const code = stripComments(src)
  const found: string[] = []
  // JSX text between tags: `>Some words<` with no braces. A `>` that follows `=`, `-` or a
  // closing paren is an arrow or comparison, and text with operators in it is code, not copy.
  for (const m of code.matchAll(/(?<![=\-)])>([^<>{}]*[A-Za-z]{3,}[^<>{}]*)</g)) {
    const text = m[1]!.replace(/&[a-z]+;/g, ' ').trim()
    if (/&&|\|\||=>|[;=]|\)\s*:|\?\s*\(|\(\s*$/.test(text)) continue
    const words = text.match(/[A-Za-z]{3,}/g) ?? []
    if (words.some((w) => !ALLOWED.has(w))) found.push(text)
  }
  // A JSX expression that renders a descriptor's own copy field. The text-node rule above cannot
  // see `{system.edit.rule}`: it is braces, not text, and an Arabic reader then reads English
  // chrome. These three field names are the ones only a descriptor uses; `label`, `title` and
  // `description` are excluded because data objects carry them too (a stat, an agenda row, a
  // course), so the guard for those is the registry test below, not this scan.
  for (const m of code.matchAll(/\{[^{}]*\.(?:controlLabel|rule|blurb)\}/g)) {
    found.push(m[0])
  }
  // Visible-text attributes written as plain strings.
  for (const m of code.matchAll(
    /\b(?:label|title|aria-label|placeholder|alt)="([^"{}]*[A-Za-z]{3,}[^"{}]*)"/g,
  )) {
    found.push(m[1]!)
  }
  return found
}

describe('dashboard has no hardcoded English', () => {
  for (const file of FILES) {
    it(file.slice(ROOT.length + 1), () => {
      expect(hardcodedEnglish(readFileSync(file, 'utf8'))).toEqual([])
    })
  }
})

/**
 * The class the source scan cannot see: a JSX expression that renders a descriptor's own string
 * field. It is not a text node, so `hardcodedEnglish` waves it through, and an Arabic reader then
 * reads English chrome. The guard is the registry: every system must carry keys in both languages,
 * and its English catalog value must be the descriptor's own words, character for character.
 */
describe('every dashboard system is keyed in both languages', () => {
  for (const system of DASHBOARD_SYSTEMS) {
    it(`${system.id}: the English catalog is exactly the descriptor's words`, () => {
      const keys = SYSTEM_COPY_KEYS[system.id]
      expect(keys, `no SYSTEM_COPY_KEYS entry for ${system.id}`).toBeTruthy()
      expect(CATALOGS.en[keys!.label]).toBe(system.label)
      expect(CATALOGS.en[keys!.blurb]).toBe(system.blurb)
      expect(CATALOGS.en[keys!.control]).toBe(system.edit.controlLabel)
      expect(CATALOGS.en[keys!.rule]).toBe(system.edit.rule)
    })

    it(`${system.id}: every one of those keys has Arabic`, () => {
      const keys = SYSTEM_COPY_KEYS[system.id]!
      for (const key of [keys.label, keys.blurb, keys.control, keys.rule]) {
        expect(CATALOGS.ar[key], key).toBeTruthy()
        expect(CATALOGS.ar[key], key).not.toBe(CATALOGS.en[key])
      }
    })
  }
})

/**
 * The same class one level down: a widget descriptor's `title` is a plain string, and
 * `WidgetBlock` printed it into the error boundary's label, so an Arabic screen announced English.
 * `title` is not in the source scan's field list because data objects carry that name too (a course,
 * a record, an agenda row); the guard is here, on the registry itself.
 */
describe('every built-in widget title is keyed in both languages', () => {
  for (const widget of BUILT_IN_WIDGETS) {
    it(`${widget.id}: the English catalog is the descriptor's own title`, () => {
      expect(CATALOGS.en[`dash.widget.${widget.id}`]).toBe(widget.title)
      expect(CATALOGS.ar[`dash.widget.${widget.id}`], widget.id).toBeTruthy()
      expect(CATALOGS.ar[`dash.widget.${widget.id}`], widget.id).not.toBe(
        CATALOGS.en[`dash.widget.${widget.id}`],
      )
    })
  }

  it('widgetTitle reads the catalog, not the descriptor', () => {
    expect(widgetTitle('stats', makeDashCopy('ar', 'latn').c)).toBe(
      CATALOGS.ar['dash.widget.stats'],
    )
    expect(widgetTitle('stats', makeDashCopy('en', 'latn').c)).toBe(
      CATALOGS.en['dash.widget.stats'],
    )
  })
})

describe('dash.* catalog keys', () => {
  const used = new Set<string>()
  for (const file of FILES) {
    for (const m of readFileSync(file, 'utf8').matchAll(/['`](dash\.[A-Za-z0-9_.-]+)['`]/g)) {
      used.add(m[1]!)
    }
  }
  it('every key used by a dashboard file exists in en and ar', () => {
    const dynamic = ['dash.widget.', 'dash.fresh.', 'dash.cat.band.', 'dash.timer.phase.']
    const missing = [...used].filter(
      (k) => !dynamic.some((d) => k === d) && !(k in CATALOGS.en && k in CATALOGS.ar),
    )
    expect(missing).toEqual([])
  })
  it('the dynamic families are complete', () => {
    for (const key of [
      'dash.widget.daily-loop',
      'dash.widget.stats',
      'dash.widget.timer',
      'dash.widget.open-loops',
      'dash.widget.quote',
      'dash.widget.agenda',
      'dash.widget.timeline',
      'dash.widget.insights',
      'dash.widget.analytics-glimpse',
      'dash.widget.untested',
      'dash.widget.prototype-exemplar',
      'dash.fresh.new-year',
      'dash.fresh.new-month',
      'dash.fresh.new-week',
      'dash.cat.band.featural_guesser',
      'dash.cat.band.typicality_sensate',
      'dash.cat.band.boundary_tracer',
      'dash.cat.band.dual_model_theorist',
      'dash.timer.phase.focusing',
      'dash.timer.phase.breaking',
      'dash.timer.phase.paused',
    ]) {
      expect(CATALOGS.ar[key], key).toBeTruthy()
      expect(CATALOGS.en[key], key).toBeTruthy()
    }
  })
  it('every Arabic value is Arabic, not a copy of the English', () => {
    const copies = Object.keys(CATALOGS.ar)
      .filter((k) => k.startsWith('dash.'))
      .filter((k) => !/[\u0600-\u06FF]/.test(CATALOGS.ar[k]!))
    expect(copies).toEqual([])
  })
})

function fixture(over: Partial<DashboardData>): DashboardData {
  return {
    dueCount: 0,
    streak: { current: 0, best: 0, freezes: 0, weekendAmulet: false, lastActiveDate: null },
    xpTotal: 0,
    xpToday: 0,
    quote: null,
    quest: null,
    freshStart: false,
    dateKey: '2026-12-01',
    openLoops: [],
    agenda: [],
    notifications: [],
    focusMinutesToday: 0,
    reviewsToday: 0,
    reviewTarget: 20,
    runningFocus: null,
    ...over,
  }
}

const noLatin = (s: string) => s.replace(/[\u2068\u2069]/g, '').match(/[A-Za-z]/g)
const ar = makeDashCopy('ar', 'latn')

describe('Today hero under ar', () => {
  it('the empty branch is Arabic', () => {
    const a = nextAction(fixture({}), ar)
    for (const s of [a.title, a.detail, a.cta]) expect(noLatin(s), s).toBeNull()
  })

  it('the due-cards branch is Arabic and carries the count', () => {
    const agenda = buildAgenda({
      dueCount: 7,
      exams: [],
      inProgressLessons: [],
      focusMinutesToday: 25,
      focusTargetMinutes: 25,
      quest: null,
      journalDoneToday: true,
    })
    const a = nextAction(fixture({ dueCount: 7, agenda }), ar)
    expect(a.title).toContain('7')
    for (const s of [a.title, a.detail, a.cta]) expect(noLatin(s), s).toBeNull()
    expect(nextAction(fixture({ dueCount: 7, agenda }), makeDashCopy('en', 'latn')).title).toBe(
      '7 cards are ready to review',
    )
  })

  it('an open loop keeps its own words isolated inside Arabic chrome', () => {
    const a = nextAction(
      fixture({
        openLoops: [
          {
            kind: 'lesson',
            title: 'Intro to SQL',
            context: 'Databases 101',
            href: '/x',
            at: '2026-12-01T08:00:00Z',
          },
        ],
      }),
      ar,
    )
    expect(a.title).toBe('\u2068Intro to SQL\u2069')
    expect(a.detail).toBe('\u2068Databases 101\u2069')
    expect(noLatin(a.cta)).toBeNull()
  })
})

describe('other dashboard labels under ar', () => {
  it('focus badge and data age are Arabic', () => {
    const now = new Date('2026-12-01T10:00:00Z')
    for (const s of [
      focusBadgeLabel('2026-12-01T09:50:00Z', 25, now, ar.c),
      focusBadgeLabel('2026-12-01T08:00:00Z', 25, now, ar.c),
      focusBadgeLabel('nope', 25, now, ar.c),
      dataAgeLabel(now.getTime() - 5 * 60_000, now.getTime(), ar.c),
      dataAgeLabel(now.getTime() - 3 * 3_600_000, now.getTime(), ar.c),
      dataAgeLabel(now.getTime() - 4 * 86_400_000, now.getTime(), ar.c),
    ]) {
      expect(noLatin(s), s).toBeNull()
    }
  })

  it('English output is unchanged without a copy function', () => {
    const now = new Date('2026-12-01T10:00:00Z')
    expect(focusBadgeLabel('2026-12-01T09:50:00Z', 25, now)).toBe(
      copy('dash.focusBadge.left', { minutes: 15 }),
    )
    expect(dataAgeLabel(now.getTime() - 60 * 60_000, now.getTime())).toBe('1 hour ago')
  })

  it('plurals use the Arabic categories', () => {
    expect(ar.c('dash.loop.cardsDue', 'x', { count: 1 })).toBe('بطاقة واحدة مستحقة')
    expect(ar.c('dash.loop.cardsDue', 'x', { count: 2 })).toBe('بطاقتان مستحقتان')
    // The counted number is bidi-isolated in Arabic (LAN-003 rule 2); the case
    // is read through stripIsolates, and the isolates are pinned in
    // packages/core/tests/i18n-bidi-isolation.test.ts.
    expect(stripIsolates(ar.c('dash.loop.cardsDue', 'x', { count: 5 }))).toBe('5 بطاقات مستحقة')
    expect(stripIsolates(ar.c('dash.loop.cardsDue', 'x', { count: 11 }))).toBe('11 بطاقة مستحقة')
  })
})

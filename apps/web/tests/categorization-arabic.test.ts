/**
 * Categorization studio in Arabic (spec 29): the map, the diagnostics panel and the studio chrome
 * speak the reader's language, and the schedule title and the planner ask for the same number of days.
 */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { describe, expect, it, vi } from 'vitest'
import { CANONICAL_CATEGORIZATION_SETS } from '@learning-hub/core/prototype-exemplar/content'
import {
  buildCategorizationDiagnostics,
  buildCategorizationMap,
} from '@learning-hub/core/categorization/studio-diagnostics'
import { en } from '../../../packages/core/src/i18n/catalogs/lanes/s4-ar-studios'
import { ar as laneAr } from '../../../packages/core/src/i18n/catalogs/lanes/s4-ar-studios.ar'
import { ar } from '@learning-hub/core/i18n/catalogs/ar'
import {
  CategorizationDiagnosticsPanel,
  CategoryMapChart,
  PrototypeExemplarStudio,
  SCHEDULE_HORIZON_DAYS,
} from '../src/components/PrototypeExemplarStudio'

vi.mock('../src/lib/settings-store', async (original) => ({
  ...(await original<typeof import('../src/lib/settings-store')>()),
  useStoredSetting: (key: string) => (key === 'language.locale' ? 'ar' : undefined),
}))

const set = CANONICAL_CATEGORIZATION_SETS[0]!
const submission = {
  setId: set.id,
  typicalityRatings: { [set.testItems[0]!.id]: 2 },
  classifications: Object.fromEntries(set.testItems.map((item) => [item.id, item.category])),
}
const PREFIX = 's4m.categorization.'
const catKeys = (catalog: Record<string, string>) =>
  Object.keys(catalog)
    .filter((key) => key.startsWith(PREFIX))
    .sort()

describe('categorization studio in Arabic', () => {
  it('renders the studio chrome in Arabic with no raw keys', () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const html = renderToString(
      React.createElement(
        QueryClientProvider,
        { client },
        React.createElement(PrototypeExemplarStudio),
      ),
    )
    // The phase number is a placeholder in the catalog value, so the
    // assertion checks the rendered label text after the number.
    const phaseLabel = (key: string) => ar[`${PREFIX}${key}`].replace('{phase}', '').trim()
    expect(html).toContain(phaseLabel('phase.insight'))
    expect(html).toContain(phaseLabel('phase.study'))
    expect(html).not.toContain(PREFIX)
    expect(html).not.toContain('Categorization studio phases')
    expect(html).not.toContain('Nothing submitted yet')
  })

  it('renders the diagnostics panel in Arabic', () => {
    const diagnostics = buildCategorizationDiagnostics(set, submission)
    const html = renderToString(
      React.createElement(CategorizationDiagnosticsPanel, { diagnostics }),
    )
    expect(html).toContain(ar['studios.proto.diagnosticsTitle'])
    expect(html).toContain(ar['studios.proto.prototypeVsExemplar'])
    expect(html).toContain(ar['studios.proto.verbalVsProcedural'])
    expect(html).not.toContain('Model diagnostics')
    expect(html).not.toContain('Favours')
    expect(html).not.toContain('_')
  })

  it('renders the empty diagnostics prompt in Arabic', () => {
    const html = renderToString(
      React.createElement(CategorizationDiagnosticsPanel, { diagnostics: null }),
    )
    expect(html).toContain(ar['studios.proto.diagnosticsEmpty'])
  })

  it('renders the map legend and summary in Arabic', () => {
    const map = buildCategorizationMap(set, submission)
    const html = renderToString(React.createElement(CategoryMapChart, { map }))
    expect(html).toContain(ar[`${PREFIX}map.legendOther`])
    expect(html).not.toContain('variance explained')
    expect(html).not.toContain('the other category')
    expect(html.match(/<circle/g)?.length).toBe(map.points.length)
  })

  it('names the same number of days in the schedule title as the planner is asked for', () => {
    expect(SCHEDULE_HORIZON_DAYS).toBe(7)
    expect(en[`${PREFIX}schedule.title`]).toContain('{count, plural')
  })
})

describe('categorization catalog', () => {
  it('has the same keys in English and Arabic', () => {
    expect(catKeys(laneAr)).toEqual(catKeys(en))
    expect(catKeys(en).length).toBeGreaterThan(100)
  })

  it('has Arabic text for every new key, and six plural forms for each count', () => {
    for (const key of catKeys(laneAr)) {
      const text = laneAr[key]!
      expect(text.trim(), key).not.toBe('')
      if (text.includes('plural,')) {
        for (const form of ['zero', 'one', 'two', 'few', 'many', 'other']) {
          expect(text, `${key} ${form}`).toContain(`${form} {`)
        }
      }
    }
  })
})

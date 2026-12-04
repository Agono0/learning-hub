/**
 * The performance screen's markup (spec 16.40, SPD-003). Rendered through `renderToStaticMarkup` in the
 * node environment, the same way the editor renderer tests do, because the panel is presentational: it
 * takes its whole model as a prop, so a test can put any state in front of it.
 *
 * What these tests are for: the three states that are easy to get wrong on a screen like this. An
 * unmeasured page must not print 0 KB, an over-budget page must say by how much, and Arabic must not fall
 * back to keys. Each one is a claim a person reads as a fact about their product.
 */
import { readFileSync } from 'node:fs'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { PerfBudgetPanel, type PerfPanelModel } from '../src/components/perf/PerfBudgetPanel'
import { createTranslator } from '../../../packages/core/src/i18n'
import { en } from '../../../packages/core/src/i18n/catalogs/lanes/l8e-perf'
import { ar } from '../../../packages/core/src/i18n/catalogs/lanes/l8e-perf.ar'

/**
 * The translator isolates a numeral that sits inside an Arabic sentence (U+2068 FSI … U+2069 PDI),
 * so an exact-output assertion has to show the marks. Spelled out rather than pasted, because an
 * invisible character in an expectation is the kind of thing a later reader deletes as a typo.
 */
const iso = (n: number) => `\u2068${n}\u2069`

function translator(locale: 'en' | 'ar') {
  return createTranslator(locale, { en, ar }).t
}

function model(over: Partial<PerfPanelModel> = {}, locale: 'en' | 'ar' = 'en'): PerfPanelModel {
  const t = translator(locale)
  return {
    t,
    route: {
      path: '/review',
      surface: 'study',
      budgetKb: 250,
      verdict: {
        status: 'unmeasured',
        detail: 'Not measured against the 250 KB budget for this surface.',
      },
    },
    live: { kb: null, requests: 0, note: null },
    budgets: [
      { surface: 'study', budgetKb: 250, why: 'The daily loop.', routes: 26 },
      { surface: 'reader', budgetKb: 200, why: 'Reading is the lightest surface.', routes: 9 },
    ],
    heavy: [
      { pkg: 'three', publishedUnpackedKb: 20538, exempt: false, eagerOn: ['/palace-3d'] },
      { pkg: 'cmdk', publishedUnpackedKb: 80, exempt: false, eagerOn: [] },
      { pkg: 'framer-motion', publishedUnpackedKb: 8310, exempt: true, eagerOn: [] },
    ],
    debt: [],
    scan: { dateLabel: '2026-12-03', commit: 'abc1234', pages: 180 },
    ...over,
  }
}

const render = (value: PerfPanelModel) =>
  renderToStaticMarkup(React.createElement(PerfBudgetPanel, { model: value }))

describe('an unmeasured page', () => {
  it('shows the budget and says not measured instead of printing zero', () => {
    const html = render(model())
    expect(html).toContain('250 KB')
    expect(html).toContain('not measured')
    expect(html).not.toContain('>0 KB<')
  })

  it('shows no request count when there is no measurement to count', () => {
    const html = render(model())
    expect(html).not.toMatch(/script files/)
  })
})

describe('a measured page', () => {
  it('prints the number, the budget and the file count', () => {
    const html = render(
      model({
        live: { kb: 182.4, requests: 14, note: null },
        route: {
          path: '/review',
          surface: 'study',
          budgetKb: 250,
          verdict: { status: 'under', detail: '182.4 KB of 250 KB, 67.6 KB left.' },
        },
      }),
    )
    expect(html).toContain('182.4 KB')
    expect(html).toContain('250 KB')
    expect(html).toContain('14 script files')
  })

  it('says how far over budget a page is', () => {
    const html = render(
      model({
        live: { kb: 400, requests: 20, note: null },
        route: {
          path: '/review',
          surface: 'study',
          budgetKb: 250,
          verdict: { status: 'over', detail: '400 KB of 250 KB, 150 KB over.' },
        },
      }),
    )
    expect(html).toContain('Over budget')
    expect(html).toContain('150 KB over')
  })

  it('warns that a development build is not comparable to the budget', () => {
    const html = render(model({ live: { kb: 900, requests: 40, note: 'dev-build' } }))
    expect(html).toMatch(/development build/)
  })

  it('explains a missing transfer size instead of showing a number', () => {
    const html = render(model({ live: { kb: null, requests: 12, note: 'no-timing' } }))
    expect(html).toMatch(/no transfer size/)
    expect(html).not.toContain('>0 KB<')
  })
})

describe('the debt list', () => {
  it('says so when nothing is loaded early', () => {
    expect(render(model())).toContain(en['l8e.perf.debt.empty'])
  })

  it('labels a direct finding and a barrel finding differently', () => {
    const html = render(
      model({
        debt: [
          {
            pkg: 'three',
            kind: 'direct',
            routeCount: 1,
            importedBy: 'app/palace-3d/page.tsx',
            why: 'A WebGL engine.',
          },
          {
            pkg: 'react-markdown',
            kind: 'indirect',
            routeCount: 167,
            importedBy: 'src/ui/Markdown.tsx',
            why: 'A markdown renderer.',
          },
        ],
      }),
    )
    expect(html).toContain('direct')
    expect(html).toContain('through a barrel')
    expect(html).toContain('167 routes')
  })
})

describe('the heavy package table', () => {
  it('distinguishes on-demand, allowed-on and always-allowed', () => {
    const html = render(model())
    expect(html).toContain('On demand only')
    expect(html).toContain('Allowed on /palace-3d')
    expect(html).toContain('Always allowed')
  })
})

describe('Arabic', () => {
  it('renders real Arabic copy and leaks no keys', () => {
    const html = render(model({}, 'ar'))
    expect(html).toContain('الأداء')
    expect(html).toContain('المراجعة اليومية')
    expect(html).not.toContain('l8e.perf.')
  })

  it('keeps a package name and a route literal in left-to-right text', () => {
    const html = render(
      model(
        {
          debt: [
            {
              pkg: 'three',
              kind: 'direct',
              routeCount: 1,
              importedBy: 'app/palace-3d/page.tsx',
              why: null,
            },
          ],
        },
        'ar',
      ),
    )
    expect(html).toContain('dir="ltr"')
  })
})

describe('the scan footer', () => {
  it('says when the scan was taken, on which commit', () => {
    expect(render(model())).toContain('abc1234')
  })

  it('says there is no scan rather than showing an empty table as current', () => {
    const html = render(model({ scan: null }))
    expect(html).toMatch(/No saved scan yet/)
  })
})

describe('translated reasons', () => {
  it('shows the Arabic budget reason, not the English sentence stored in budgets.json', () => {
    const html = render(model({}, 'ar'))
    expect(html).toContain('الحلقة اليومية')
    expect(html).not.toContain('The daily loop.')
  })

  it('shows the Arabic reason for a package finding, not the English one from the baseline', () => {
    const html = render(
      model(
        {
          debt: [
            {
              pkg: 'three',
              kind: 'direct',
              routeCount: 1,
              importedBy: 'app/palace-3d/page.tsx',
              why: 'A WebGL engine.',
            },
          ],
        },
        'ar',
      ),
    )
    expect(html).toContain('محرّك WebGL')
    expect(html).not.toContain('A WebGL engine.')
  })

  it('falls back to the stored sentence when a package has no translation yet', () => {
    const html = render(
      model({
        debt: [
          {
            pkg: 'some-new-package',
            kind: 'direct',
            routeCount: 2,
            importedBy: 'app/x/page.tsx',
            why: 'Why it is here.',
          },
        ],
      }),
    )
    expect(html).toContain('Why it is here.')
  })

  it('states the verdict in Arabic rather than the English detail from the budget evaluator', () => {
    const html = render(
      model(
        {
          live: { kb: 400, requests: 12, note: null },
          route: {
            path: '/review',
            surface: 'study',
            budgetKb: 250,
            verdict: { status: 'over', detail: '400 KB of 250 KB, 150 KB over.' },
          },
        },
        'ar',
      ),
    )
    expect(html).toContain('والتجاوز')
    expect(html).not.toContain('400 KB of 250 KB')
  })
})

describe('every reason a reader can see has a translation', () => {
  // A missing key would fall back to English inside an Arabic screen, which is the defect this test
  // exists to catch. It reads the data files rather than a copy of them, so a new surface or a new
  // accepted package fails here until both locales have a sentence for it.
  const readJson = (path: string) =>
    JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'))
  const budgets = readJson('../../../packages/core/src/perf/budgets.json') as {
    classes: Array<{ id: string }>
  }
  const baseline = readJson('../../../scripts/perf-eager-baseline.json') as {
    accepted: Array<{ pkg: string }>
  }
  const slug = (pkg: string) => pkg.replace(/^@/, '').replace(/[/.]/g, '-')

  for (const locale of ['en', 'ar'] as const) {
    const catalog = locale === 'en' ? en : ar
    it(`${locale}: every surface has a budget reason`, () => {
      for (const surface of budgets.classes) {
        expect(catalog[`l8e.perf.budget.why.${surface.id}`], `${locale} ${surface.id}`).toBeTruthy()
      }
    })

    it(`${locale}: every accepted package has a reason`, () => {
      for (const entry of baseline.accepted) {
        expect(
          catalog[`l8e.perf.debt.why.${slug(entry.pkg)}`],
          `${locale} ${entry.pkg}`,
        ).toBeTruthy()
      }
    })
  }

  it('no Arabic reason is left in English', () => {
    for (const [key, value] of Object.entries(ar)) {
      if (!key.startsWith('l8e.perf.')) continue
      // Package names and file paths are literals and stay in Latin script; a whole English
      // sentence does not.
      expect(/[ء-ي]/.test(value), `${key} has no Arabic in it`).toBe(true)
    }
  })
})

describe('a count in Arabic', () => {
  // The trap: a count pre-formatted into Arabic-Indic digits and then handed to an ICU plural
  // turns into NaN, falls to "other" and can print the placeholder. So the raw number goes in and
  // the catalog carries all six Arabic categories, with # rendering the digits.
  const cases: Array<[number, string]> = [
    [1, 'مسار واحد'],
    [2, 'مساران'],
    [5, 'مسارات'],
    [40, 'مسارًا'],
  ]

  it('picks the Arabic plural category for the number', () => {
    const t = translator('ar')
    for (const [count, expected] of cases) {
      expect(t('l8e.perf.debt.routes', { count }), `count ${count}`).toContain(expected)
    }
  })

  it('leaves no unexpanded placeholder behind', () => {
    const t = translator('ar')
    for (const count of [0, 1, 2, 3, 5, 11, 40, 100, 167]) {
      const routes = t('l8e.perf.debt.routes', { count })
      const requests = t('l8e.perf.thisPage.requests', { count })
      for (const value of [routes, requests]) {
        expect(value).not.toMatch(/[{}]/)
        expect(value).not.toContain('count')
      }
    }
  })

  it('renders the digits rather than dropping the number', () => {
    const t = translator('ar')
    expect(t('l8e.perf.debt.routes', { count: 5 })).toContain('5')
    expect(t('l8e.perf.thisPage.requests', { count: 14 })).toContain('14')
  })

  // Exact output per category, because "no placeholder left" passes on a wrong branch form: the
  // wrong form renders cleanly and reads wrong. A plural test that cannot fail on a wrong category
  // is not testing the plural.
  it('renders the route count exactly, category by category', () => {
    const t = translator('ar')
    const exact: Array<[number, string]> = [
      [0, 'لا مسارات'],
      [1, 'مسار واحد'],
      [2, 'مساران'],
      [5, `${iso(5)} مسارات`],
      [40, `${iso(40)} مسارًا`],
      [100, `${iso(100)} مسار`],
    ]
    for (const [count, expected] of exact) {
      expect(t('l8e.perf.debt.routes', { count }), `count ${count}`).toBe(expected)
    }
  })

  it('renders the script-file count exactly, category by category', () => {
    const t = translator('ar')
    const exact: Array<[number, string]> = [
      [0, 'لا ملفات سكربت - قياس هذا المتصفح الآن.'],
      [1, 'ملف سكربت واحد - قياس هذا المتصفح الآن.'],
      [2, 'ملفا سكربت - قياس هذا المتصفح الآن.'],
      [5, `${iso(5)} ملفات سكربت - قياس هذا المتصفح الآن.`],
      [40, `${iso(40)} ملف سكربت - قياس هذا المتصفح الآن.`],
      [100, `${iso(100)} ملف سكربت - قياس هذا المتصفح الآن.`],
    ]
    for (const [count, expected] of exact) {
      expect(t('l8e.perf.thisPage.requests', { count }), `count ${count}`).toBe(expected)
    }
  })

  // iso(n) on both sides of toBe would compare the helper with itself and prove nothing, so this
  // guard writes the two characters out as escapes: U+2068 FIRST STRONG ISOLATE opens the numeral and
  // U+2069 POP DIRECTIONAL ISOLATE closes it. If the translator ever stops isolating, this fails even
  // though the two tests above would still pass.
  it('puts the isolate marks around the numeral, not around the sentence', () => {
    const t = translator('ar')
    expect(t('l8e.perf.debt.routes', { count: 5 })).toBe('\u20685\u2069 مسارات')
    expect(t('l8e.perf.thisPage.requests', { count: 5 })).toBe(
      '\u20685\u2069 ملفات سكربت - قياس هذا المتصفح الآن.',
    )
  })

  it('still reads correctly in English', () => {
    const t = translator('en')
    expect(t('l8e.perf.debt.routes', { count: 1 })).toBe('1 route')
    expect(t('l8e.perf.debt.routes', { count: 167 })).toBe('167 routes')
    expect(t('l8e.perf.thisPage.requests', { count: 14 })).toContain('14 script files')
  })
})

import { describe, expect, it } from 'vitest'
import { formatMessage, validateMessage } from '@learning-hub/core/i18n/index'
import { en as discoverEn } from '@learning-hub/core/i18n/catalogs/lanes/a16-discover'
import { en as historyEn } from '@learning-hub/core/i18n/catalogs/lanes/a7-history-settings'

/**
 * The settings surface puts a count next to a noun in seven places, and every English string
 * joined the two with a bare `{count}`: a count of one read "1 saved versions" on the
 * confirmation for an irreversible delete, and "1 setting changed" in the settings state shell.
 * Arabic already selects on the count in the history lane; the English side never did.
 *
 * Each case renders the shipped catalog string at 1 and at 2 and asserts the whole sentence, so a
 * template that goes back to a bare `{count}` fails here rather than on a screen nobody checked.
 */
const CASES: Array<{
  catalog: Record<string, string>
  key: string
  params: Record<string, string | number>
  one: string
  two: string
}> = [
  {
    catalog: discoverEn,
    key: 'a11y.summary.many',
    params: {},
    one: '1 setting changed. Undo for a few seconds.',
    two: '2 settings changed. Undo for a few seconds.',
  },
  {
    catalog: historyEn,
    key: 'history.retention.usage',
    params: { bytes: '4 MB' },
    one: 'History now takes 4 MB in 1 version.',
    two: 'History now takes 4 MB in 2 versions.',
  },
  {
    catalog: historyEn,
    key: 'history.retention.days',
    params: {},
    one: 'Keep 1 day',
    two: 'Keep 2 days',
  },
  {
    catalog: historyEn,
    key: 'history.retention.cost',
    params: { bytes: '4 MB' },
    one: '4 MB kept, 1 version',
    two: '4 MB kept, 2 versions',
  },
  {
    catalog: historyEn,
    key: 'history.retention.last-purge',
    params: { bytes: '4 MB', date: '1 Dec' },
    one: 'Last cleanup removed 1 version and freed 4 MB, 1 Dec.',
    two: 'Last cleanup removed 2 versions and freed 4 MB, 1 Dec.',
  },
  {
    catalog: historyEn,
    key: 'history.retention.saved-freed',
    params: { bytes: '4 MB' },
    one: 'History limits saved: 1 version removed, 4 MB freed.',
    two: 'History limits saved: 2 versions removed, 4 MB freed.',
  },
  {
    catalog: historyEn,
    key: 'history.retention.confirm-body',
    params: { bytes: '4 MB' },
    one: 'This deletes 1 saved version and frees 4 MB. Continue?',
    two: 'This deletes 2 saved versions and frees 4 MB. Continue?',
  },
]

describe('settings count strings say one and more than one', () => {
  for (const c of CASES) {
    it(`${c.key} renders at 1 and at 2`, () => {
      const template = c.catalog[c.key]
      expect(template, `${c.key} is missing from the catalog`).toBeTruthy()
      expect(validateMessage('en', template)).toEqual([])
      expect(formatMessage(template, { ...c.params, count: 1 }, 'en')).toBe(c.one)
      expect(formatMessage(template, { ...c.params, count: 2 }, 'en')).toBe(c.two)
    })
  }

  it('the check bites on a bare count, so the cases above are not vacuous', () => {
    expect(formatMessage('{count} saved versions', { count: 1 }, 'en')).toBe('1 saved versions')
  })
})

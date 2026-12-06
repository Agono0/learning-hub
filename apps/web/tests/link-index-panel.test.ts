import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { LinkIndexPanelView } from '@/components/pages/LinkIndexPanel'
import { QUARANTINE_DAYS } from '@learning-hub/core/link-index/recovery'
import { copy } from './support/copy'

const render = (over: { rebuildLine?: string | null; busy?: boolean } = {}) =>
  renderToStaticMarkup(
    React.createElement(LinkIndexPanelView, {
      values: [{ key: 'diagnostics.rows', value: 4, unavailable: false, measuredAt: 1 }],
      loading: false,
      error: null,
      notice: null,
      busy: over.busy ?? false,
      onPrune: () => {},
      onRebuild: () => {},
      rebuildLine: over.rebuildLine ?? null,
    }),
  )

describe('link index panel', () => {
  it('offers the rebuild action beside the prune action', () => {
    const html = render()
    expect(html).toContain('Rebuild the index')
    expect(html).toContain('Remove rows for deleted pages')
  })

  it('disables both actions while one is running', () => {
    const html = render({ busy: true })
    expect(html).toContain('disabled=""')
  })

  it('shows the rebuild line when there is one', () => {
    const html = render({ rebuildLine: 'Built 2 pages: 2 changed, 0 skipped, 0 failed, 3 rows.' })
    expect(html).toContain('Built 2 pages')
  })

  it('does not show a rebuild line before a rebuild runs', () => {
    const html = render()
    expect(html).not.toContain('Built 2 pages')
  })
})

describe('link index staleness (KNW-243)', () => {
  const withStale = (stale: { changedPages: number; oldestChangeAt: number | null }) =>
    renderToStaticMarkup(
      React.createElement(LinkIndexPanelView, {
        values: [{ key: 'diagnostics.rows', value: 4, unavailable: false, measuredAt: 1 }],
        loading: false,
        error: null,
        notice: null,
        busy: false,
        onPrune: () => {},
        onRebuild: () => {},
        stale,
      }),
    )

  it('counts the pages changed since the last full build and names the age', () => {
    const html = withStale({ changedPages: 3, oldestChangeAt: Date.now() - 5_000 })
    expect(html).toContain('3 pages changed since the last full build')
    expect(html).toMatch(/the oldest \d+s ago/)
  })

  it('says the index matches when nothing changed', () => {
    expect(withStale({ changedPages: 0, oldestChangeAt: null })).toContain(
      'The index matches the pages.',
    )
  })

  it('shows no staleness line at all when the route does not report it', () => {
    expect(render()).not.toContain('data-testid="link-index-stale"')
  })
})

describe('link index corruption (KNW-244)', () => {
  const withCorruption = (corruption: Parameters<typeof LinkIndexPanelView>[0]['corruption']) =>
    renderToStaticMarkup(
      React.createElement(LinkIndexPanelView, {
        values: [{ key: 'diagnostics.rows', value: 4, unavailable: false, measuredAt: 1 }],
        loading: false,
        error: null,
        notice: null,
        busy: false,
        onPrune: () => {},
        onRebuild: () => {},
        onRepair: () => {},
        corruption,
      }),
    )

  it('says the rows are consistent when nothing is wrong', () => {
    expect(
      withCorruption({
        total: 0,
        kinds: [],
        repair: { pages: [], full: true, key: '', params: { pages: 0 } },
      }),
    ).toContain('The index rows are consistent.')
  })

  it('counts the problems and names each kind with its count', () => {
    const html = withCorruption({
      total: 3,
      kinds: [
        { kind: 'duplicate-row', count: 2 },
        { kind: 'unknown-page', count: 1 },
      ],
      repair: { pages: ['p1'], full: false, key: 'index.repair.partial', params: { pages: 1 } },
    })
    expect(html).toContain('3 problems found')
    expect(html).toContain(copy('diagnostics.corruption-duplicate-row', { count: 2 }))
    expect(html).toContain(copy('diagnostics.corruption-unknown-page', { count: 1 }))
  })

  it('offers the repair action only when there is something to repair', () => {
    const clean = withCorruption({
      total: 0,
      kinds: [],
      repair: { pages: [], full: true, key: '', params: { pages: 0 } },
    })
    expect(clean).not.toContain('Repair the affected pages')
    const broken = withCorruption({
      total: 1,
      kinds: [{ kind: 'unknown-page', count: 1 }],
      repair: { pages: ['p1'], full: false, key: 'index.repair.partial', params: { pages: 1 } },
    })
    expect(broken).toContain('Repair the affected pages')
  })
})

describe('index version (KNW-243 rule 4)', () => {
  const withVersion = (version: { stored: number | null; current: number; mismatch: boolean }) =>
    renderToStaticMarkup(
      React.createElement(LinkIndexPanelView, {
        values: [{ key: 'diagnostics.rows', value: 4, unavailable: false, measuredAt: 1 }],
        loading: false,
        error: null,
        notice: null,
        busy: false,
        onPrune: () => {},
        onRebuild: () => {},
        version,
      }),
    )

  it('names the rebuild when the stored version is another one', () => {
    const html = withVersion({ stored: 0, current: 1, mismatch: true })
    expect(html).toContain('This index was built by another app version (0 against 1).')
    expect(html).toContain('role="alert"')
  })

  it('says the versions match when they do', () => {
    expect(withVersion({ stored: 1, current: 1, mismatch: false })).toContain(
      'The index version matches the app.',
    )
  })
})

describe('quarantined rows (KNW-244)', () => {
  it('says how many damaged rows were set aside and that they are never served', () => {
    const html = renderToStaticMarkup(
      React.createElement(LinkIndexPanelView, {
        values: [{ key: 'diagnostics.rows', value: 4, unavailable: false, measuredAt: 1 }],
        loading: false,
        error: null,
        notice: null,
        busy: false,
        onPrune: () => {},
        onRebuild: () => {},
        onRepair: () => {},
        corruption: {
          total: 0,
          quarantined: 2,
          kinds: [],
          repair: { pages: [], full: true, key: '', params: { pages: 0 } },
        },
      }),
    )
    // The component fills both params: the count it quarantined and the retention it promises.
    expect(html).toContain(copy('diagnostics.quarantine', { count: 2, days: QUARANTINE_DAYS }))
  })
})

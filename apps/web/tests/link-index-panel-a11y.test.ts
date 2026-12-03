import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { LinkIndexPanelView } from '@/components/pages/LinkIndexPanel'
import {
  actionName,
  announcementText,
  diagnosticsAnnouncement,
  diagnosticsReflow,
  diagnosticsTable,
  reflowClass,
  valueText,
} from '@/lib/link-index-diagnostics'
import { diagnosticsActions, diagnosticsValues } from '@learning-hub/core/link-index/diagnostics'

const values = diagnosticsValues({
  rows: 12,
  pages: 3,
  avgRows: 4,
  lagWrites: null,
  lagSeconds: null,
  lastBuildAt: 1_700_000_000_000,
  lastPruneAt: null,
  failedPages: 0,
  quarantinedRows: null,
  measuredAt: 1_700_000_100_000,
})

const render = (over: Record<string, unknown> = {}) =>
  renderToStaticMarkup(
    React.createElement(LinkIndexPanelView, {
      values,
      loading: false,
      error: null,
      notice: null,
      busy: false,
      onPrune: () => {},
      onRebuild: () => {},
      ...over,
    }),
  )

describe('link index diagnostics values (KNW-250)', () => {
  it('renders the values as a captioned table with a number and a read time per row', () => {
    const html = render()
    expect(html).toContain('<caption')
    expect(html).toContain('Index values, 9 measured')
    expect(html).toContain('scope="col"')
    expect(html).toContain('Read at')
    expect(html).toContain('Link rows')
    expect(html).toContain('12')
  })

  it('says a value is not measured instead of showing a zero', () => {
    const html = render()
    expect(html).toContain('Not measured')
    expect(html).toContain('Pages that failed to index')
  })

  it('prints a timestamp value as a date, not as a raw number', () => {
    const html = render()
    expect(html).not.toContain('1700000000000')
  })

  it('reflows to one value per row at 200 percent zoom', () => {
    expect(reflowClass(diagnosticsReflow(200))).toBe('grid-cols-1')
    expect(reflowClass(diagnosticsReflow(100))).toContain('sm:grid-cols-2')
    expect(render({ zoom: 200 })).toContain('grid-cols-1')
  })
})

describe('link index diagnostics announcements (KNW-250)', () => {
  it('announces a build as busy and once more with the page count', () => {
    expect(
      announcementText(diagnosticsAnnouncement({ running: true, pages: null }), (k, p) =>
        p ? `${k}:${p.pages}` : k,
      ),
    ).toBe('diagnostics.announce.busy')
    expect(
      announcementText(diagnosticsAnnouncement({ running: false, pages: 4 }), (k, p) =>
        p ? `${k}:${p.pages}` : k,
      ),
    ).toBe('diagnostics.announce.done:4')
  })

  it('marks the panel busy and carries the announcement while a build runs', () => {
    const html = render({ busy: true, announcePages: 4 })
    expect(html).toContain('aria-busy="true"')
    expect(html).toContain('Working on the link index.')
  })

  it('has nothing to announce before a build ran', () => {
    expect(diagnosticsAnnouncement({ running: false, pages: null })).toBeNull()
    expect(render()).toContain('data-testid="link-index-announce"')
  })
})

describe('link index diagnostics actions (KNW-250)', () => {
  const actions = diagnosticsActions({ pages: 7, orphanRows: 5 })

  it('puts the accessible name and the estimate on the button', () => {
    const buttons = diagnosticsActions({ pages: 7, orphanRows: 5 }).map((action) => action)
    const prune = buttons.find((action) => action.action === 'prune-orphans')!
    const named = actionName(
      {
        action: prune.action,
        labelKey: prune.descriptionKey,
        descriptionKey: prune.estimateKey,
        estimate: prune.estimate,
        destructive: prune.destructive,
        needsConfirm: prune.needsConfirm,
        position: 'last',
      },
      (key, params) => (params ? `${key}:${params.count}` : key),
    )
    expect(named).toBe('diagnostics.action.prune diagnostics.estimate.prune:5')
  })

  it('renders prune after rebuild when the actions are supplied', () => {
    const html = render({ actions })
    const rebuildAt = html.indexOf('Rebuild the index')
    const pruneAt = html.indexOf('Remove rows for deleted pages')
    expect(rebuildAt).toBeGreaterThan(-1)
    expect(pruneAt).toBeGreaterThan(rebuildAt)
    expect(html).toContain(
      'aria-label="Remove rows for deleted pages Removes rows for 5 deleted pages."',
    )
  })

  it('keeps the two actions when the build offers none', () => {
    const html = render()
    expect(html).toContain('Rebuild the index')
    expect(html).toContain('Remove rows for deleted pages')
  })
})

describe('link index diagnostics table adapter', () => {
  it('carries every value with its read time', () => {
    const table = diagnosticsTable(values)
    expect(table.rows).toHaveLength(values.length)
    expect(table.rows.every((row) => row.measuredAt === 1_700_000_100_000)).toBe(true)
    expect(table.columns).toHaveLength(2)
  })

  it('prints the number, the stamp or the unavailable word', () => {
    const t = (key: string) => key
    const stamp = (value: number) => `at:${value}`
    const table = diagnosticsTable(values)
    const rows = table.rows.find((row) => row.labelKey === 'diagnostics.rows')!
    const lag = table.rows.find((row) => row.labelKey === 'diagnostics.lag-writes')!
    const build = table.rows.find((row) => row.labelKey === 'diagnostics.last-build')!
    expect(valueText(rows, stamp, t)).toBe('12')
    expect(valueText(lag, stamp, t)).toBe('diagnostics.unavailable')
    expect(valueText(build, stamp, t)).toBe('at:1700000000000')
  })
})

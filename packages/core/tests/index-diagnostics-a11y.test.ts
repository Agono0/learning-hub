import { describe, expect, it } from 'vitest'
import {
  actionButtons,
  buildAnnouncement,
  ownDirection,
  quarantineDeleteUndo,
  reflow,
  valuesTable,
} from '../src/link-index/diagnostics-a11y'
import { diagnosticsActions, diagnosticsValues } from '../src/link-index/diagnostics'

const values = diagnosticsValues({
  rows: 120,
  pages: 20,
  avgRows: 6,
  lagWrites: 0,
  lagSeconds: 0,
  lastBuildAt: 1000,
  lastPruneAt: 900,
  failedPages: 0,
  quarantinedRows: 0,
  measuredAt: 2000,
})

describe('values table', () => {
  it('is a captioned table with one row per value', () => {
    const table = valuesTable(values)
    expect(table.captionKey).toBe('diagnostics.table.caption')
    expect(table.params.count).toBe(9)
    expect(table.rows).toHaveLength(9)
  })

  it('keeps label, value and timestamp in the same row', () => {
    for (const row of valuesTable(values).rows) {
      expect(row.labelKey).toMatch(/^diagnostics\./)
      expect(row.measuredAt).toBe(2000)
    }
  })

  it('carries the unavailable state through', () => {
    const table = valuesTable(
      diagnosticsValues({
        rows: null,
        pages: null,
        avgRows: null,
        lagWrites: null,
        lagSeconds: null,
        lastBuildAt: null,
        lastPruneAt: null,
        failedPages: null,
        quarantinedRows: null,
        measuredAt: 5,
      }),
    )
    expect(table.rows.every((row) => row.unavailable)).toBe(true)
  })
})

describe('announcements', () => {
  it('announces busy while a build runs', () => {
    expect(buildAnnouncement({ running: true, pages: null })).toEqual({
      key: 'diagnostics.announce.busy',
      busy: true,
    })
  })

  it('announces completion once with the page count', () => {
    expect(buildAnnouncement({ running: false, pages: 40 })).toEqual({
      key: 'diagnostics.announce.done',
      params: { pages: 40 },
      busy: false,
    })
  })

  it('announces nothing when no run finished', () => {
    expect(buildAnnouncement({ running: false, pages: null })).toBeNull()
  })
})

describe('action buttons', () => {
  const buttons = actionButtons(diagnosticsActions({ pages: 40, orphanRows: 12 }))

  it('names what each action does and its estimate', () => {
    for (const button of buttons) {
      expect(button.labelKey).toMatch(/^diagnostics\.action\./)
      expect(button.descriptionKey).toMatch(/^diagnostics\.estimate\./)
    }
    expect(buttons.map((button) => button.estimate)).toEqual([1, 40, 12])
  })

  it('puts prune last and makes it the only one that asks first', () => {
    expect(buttons[buttons.length - 1]).toMatchObject({ action: 'prune-orphans', position: 'last' })
    expect(buttons.filter((button) => button.needsConfirm)).toHaveLength(1)
    expect(buttons[0]!.position).toBe('middle')
  })
})

describe('reflow', () => {
  it('shows two values per row at normal zoom', () => {
    expect(reflow(100)).toEqual({ columns: 2, actionsVisible: true, valuesPerRow: 2 })
  })

  it('reflows to one value per row at 200 percent and keeps the actions visible', () => {
    expect(reflow(200)).toEqual({ columns: 1, actionsVisible: true, valuesPerRow: 1 })
  })
})

describe('direction and undo', () => {
  it('lets a title keep its own direction', () => {
    expect(ownDirection('مقدمة')).toEqual({ dir: 'auto', text: 'مقدمة' })
  })

  it('offers an undo after deleting a quarantine row', () => {
    expect(quarantineDeleteUndo()).toEqual({ key: 'diagnostics.quarantine.deleted', undo: true })
  })
})

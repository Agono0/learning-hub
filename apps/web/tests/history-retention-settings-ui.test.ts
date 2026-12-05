/**
 * The history retention settings panel (spec 12 HIS-022 rules 2, 5 and 7): the workspace total, the
 * storage each choice would keep, the versions cap, the last purge, and the confirmation a lowering
 * needs before anything is deleted. Pure markup, no server.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { HistoryRetentionView, formatBytes } from '@/components/settings/HistoryRetentionSection'
import type { HistorySettingsView } from '@/lib/history-settings-api'

const t = (key: string, params?: Record<string, string | number>) =>
  params ? `${key}(${Object.values(params).join(',')})` : key

const view = (over: Partial<HistorySettingsView> = {}): HistorySettingsView => ({
  policy: { maxAgeDays: 90, maxVersions: 200 },
  capBytes: 5_242_880,
  usage: { totalBytes: 2_097_152, totalVersions: 40 },
  costs: [
    { maxAgeDays: 30, bytes: 1_048_576, versions: 20 },
    { maxAgeDays: 90, bytes: 2_097_152, versions: 40 },
    { maxAgeDays: 365, bytes: 4_194_304, versions: 80 },
    { maxAgeDays: null, bytes: 4_194_304, versions: 80 },
  ],
  lastPurge: null,
  ...over,
})

const costs = (v: HistorySettingsView) =>
  new Map(v.costs.map((c) => [String(c.maxAgeDays), { bytes: c.bytes, versions: c.versions }]))

const render = (over: Partial<React.ComponentProps<typeof HistoryRetentionView>> = {}) =>
  renderToStaticMarkup(
    React.createElement(HistoryRetentionView, {
      t,
      view: view(),
      choice: 90,
      maxVersions: '200',
      busy: false,
      error: '',
      notice: '',
      confirming: null,
      dirty: false,
      costs: costs(view()),
      onChoose: () => {},
      onMaxVersions: () => {},
      onSave: () => {},
      onConfirm: () => {},
      onCancel: () => {},
      ...over,
    }),
  )

describe('history retention settings', () => {
  it('states the workspace total and the storage each choice would keep', () => {
    const html = render()
    expect(html).toContain('history.retention.usage(2 MB,40)')
    expect(html).toContain('history.retention.days(30)')
    expect(html).toContain('history.retention.cost(1 MB,20)')
    expect(html).toContain('history.retention.forever')
    expect(html).toContain('history.retention.cost(4 MB,80)')
  })

  it('asks with the count and bytes before a lowering deletes anything', () => {
    const html = render({ confirming: { versions: 20, bytes: 1_048_576 } })
    expect(html).toContain('role="alertdialog"')
    expect(html).toContain('history.retention.confirm-body(20,1 MB)')
    expect(html).toContain('history.retention.confirm-yes')
    expect(html).not.toContain('history.retention.save<')
  })

  it('offers the save only when something changed', () => {
    const saveTag = (html: string) => /<button[^>]*>history\.retention\.save/.exec(html)?.[0] ?? ''
    expect(saveTag(render({ dirty: false }))).toContain('disabled=""')
    expect(saveTag(render({ dirty: true }))).not.toContain('disabled=""')
  })

  it('states the last purge so the numbers are explained', () => {
    const html = render({
      view: view({ lastPurge: { removedCount: 3, bytesFreed: 2048, createdAt: 1 } }),
    })
    expect(html).toContain('history.retention.last-purge(3,2 KB,')
  })

  it('reads bytes in legible units', () => {
    expect(formatBytes(0)).toBe('0 B')
    expect(formatBytes(2048)).toBe('2 KB')
    expect(formatBytes(2_097_152)).toBe('2 MB')
    expect(formatBytes(1_572_864)).toBe('1.5 MB')
  })
})

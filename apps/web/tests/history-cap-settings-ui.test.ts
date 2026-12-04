/** VRS-007 rule 1 in the history settings panel: the size limit choices and the current one marked. */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { HistoryRetentionView } from '@/components/settings/HistoryRetentionSection'
import type { HistorySettingsView } from '@/lib/history-settings-api'

const t = (key: string) => key
const view: HistorySettingsView = {
  policy: { maxAgeDays: 90, maxVersions: 200 },
  capBytes: 5_242_880,
  usage: { totalBytes: 0, totalVersions: 0 },
  costs: [{ maxAgeDays: 90, bytes: 0, versions: 0 }],
  lastPurge: null,
}
const render = (capBytes?: number) =>
  renderToStaticMarkup(
    React.createElement(HistoryRetentionView, {
      t,
      view,
      choice: 90,
      maxVersions: '200',
      capBytes,
      onCap: () => {},
      busy: false,
      error: '',
      notice: '',
      confirming: null,
      dirty: false,
      costs: new Map(),
      onChoose: () => {},
      onMaxVersions: () => {},
      onSave: () => {},
      onConfirm: () => {},
      onCancel: () => {},
    }),
  )

describe('history size limit', () => {
  it('offers 1, 5, 10, 25 and 100 MB and marks the stored one', () => {
    const html = render(5_242_880)
    for (const label of ['1 MB', '5 MB', '10 MB', '25 MB', '100 MB']) expect(html).toContain(label)
    expect(html).toContain('history.cap.label')
    expect(html).toContain('history.cap.hint')
    const on = html.match(/aria-checked="true"[^>]*>([^<]*)</g) ?? []
    expect(on.some((m) => m.includes('5 MB'))).toBe(true)
  })
  it('hides the choice when the server sent no cap', () => {
    expect(render(undefined)).not.toContain('history.cap.label')
  })
})

/** HIS-021 rule 7 in the restore confirmation: the choices appear only when others are on the page. */
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { HistoryPanelView, type HistoryRow } from '../src/components/pages/HistoryPanel'

const row: HistoryRow = {
  version: 2,
  createdAt: Date.UTC(2027, 2, 1, 9, 0, 0),
  reason: 'edit',
  kind: 'auto',
  pinned: false,
  name: null,
  title: 'Notes',
  bytes: 10,
}
const render = (props: Partial<React.ComponentProps<typeof HistoryPanelView>>) =>
  renderToStaticMarkup(
    React.createElement(HistoryPanelView, {
      versions: [row, { ...row, version: 1 }],
      confirmVersion: 1,
      ...props,
    }),
  )

describe('restore with company', () => {
  it('offers only the plain confirm when the restorer is alone', () => {
    const html = render({ company: { others: [], editors: [], needsPrompt: false, choices: [] } })
    expect(html).toContain('Yes, restore')
    expect(html).not.toContain('Wait until they leave')
  })
  it('offers wait or tell-them, and no plain confirm, when others are there', () => {
    const html = render({
      company: {
        others: ['a', 'b'],
        editors: ['a'],
        needsPrompt: true,
        choices: ['wait', 'notify'],
      },
    })
    expect(html).toContain('People on this page now: 2')
    expect(html).toContain('Editing right now: 1')
    expect(html).toContain('Wait until they leave')
    expect(html).toContain('Tell them and restore')
    expect(html).not.toContain('Yes, restore')
  })
  it('says it is waiting, with a way to stop', () => {
    const html = render({
      waitingVersion: 1,
      company: { others: ['a'], editors: [], needsPrompt: true, choices: ['wait', 'notify'] },
    })
    expect(html).toContain('Waiting for 1 to leave the page')
    expect(html).toContain('Stop waiting')
  })
})

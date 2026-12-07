/**
 * CardReportSheet (spec 10.108 RCE-001, RCE-002): the subscriber's one channel back upstream.
 *
 * The sheet was built and mounted nowhere, so a subscriber reading a shared deck had no report
 * action at all, while the publisher's queue (`PublisherReportQueue`) was already wired into the
 * hosting panel. These cases hold the sheet's own copy and its not-monitored notice, and the source
 * case holds the mount that makes it reachable: the channel detail page, on a subscription copy,
 * keyed by the item id the reports are filed against.
 */
import { readFileSync } from 'node:fs'
import { dirname, join, resolve as pathResolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { CardReportSheet } from '../src/components/share/CardReportSheet'
import { copy } from './support/copy'

const WEB = pathResolve(dirname(fileURLToPath(import.meta.url)), '..')
const read = (rel: string): string => readFileSync(join(WEB, rel), 'utf8')

const render = (over: Record<string, unknown> = {}) =>
  renderToStaticMarkup(
    React.createElement(CardReportSheet, {
      channelId: 'ch-1',
      sourceKey: 'deck/card-1',
      reportsNotMonitored: false,
      ...over,
    }),
  )

describe('the report sheet', () => {
  it('says what the channel is for and offers the four reasons', () => {
    const html = render()
    expect(html).toContain(copy('l11b.report.title'))
    expect(html).toContain(copy('l11b.report.purpose'))
    for (const kind of ['typo', 'wrongAnswer', 'unclear', 'other']) {
      expect(html).toContain(copy(`l11b.report.kind.${kind}`))
    }
    expect(html).toContain(copy('l11b.report.submit'))
    expect(html).toContain(copy('l11b.report.cancel'))
  })

  it('warns before the subscriber types when the publisher does not read reports', () => {
    expect(render({ reportsNotMonitored: true })).toContain(copy('l11b.report.notMonitored'))
  })

  it('does not warn on a channel that reads reports', () => {
    expect(render({ reportsNotMonitored: false })).not.toContain(copy('l11b.report.notMonitored'))
  })

  it('prints a failed send once, not twice', () => {
    const sheet = read('src/components/share/CardReportSheet.tsx')
    const prints = sheet.split("t('l11b.report.failed')").length - 1
    expect(prints).toBe(1)
  })
})

describe('the mount that makes it reachable', () => {
  it('opens from an item on the channel detail page, for a subscription copy', () => {
    const page = read('app/shared/detail/page.tsx')
    // Loaded on first open rather than in the route's eager graph (#5943), so the mount is the
    // dynamic import, not a static one.
    expect(page).toContain("import('@/components/share/CardReportSheet')")
    expect(page).toContain('channelId={channelId}')
    expect(page).toContain('sourceKey={reporting.id}')
    // The subscriber's copy, not the channel you host: there is nobody upstream of your own deck.
    expect(page).toContain("source === 'subscription'")
    expect(page).toContain("t('l11b.report.action')")
  })
})

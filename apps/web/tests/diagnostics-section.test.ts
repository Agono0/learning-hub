/**
 * Diagnostics settings section (spec 22/01 REL-103, REL-108): SSR states.
 */
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { DiagnosticsSection } from '../src/components/settings/DiagnosticsSection'
import { createLog } from '../src/lib/log'

const html = (log = createLog()): string =>
  renderToString(React.createElement(DiagnosticsSection, { log })).replace(/<!-- -->/g, '')

describe('DiagnosticsSection', () => {
  it('shows the calm empty state and the bundle preview keys', () => {
    const out = html()
    expect(out).toContain('No problems recorded')
    expect(out).toContain('Bundle preview')
    expect(out).toContain('bundleVersion, app, schema, counts, recentErrors, deckHealth')
    expect(out).not.toContain('Clear the log')
  })

  it('lists log entries newest first with a clear action', () => {
    const log = createLog()
    log.warn('sync.stalled', 'log.sync_stalled')
    log.error('db.locked', 'log.db_locked')
    const out = html(log)
    expect(out).toContain('Recent log (2 entries)')
    expect(out.indexOf('db.locked')).toBeLessThan(out.indexOf('sync.stalled'))
    expect(out).toContain('Clear the log')
    expect(out).not.toContain('No problems recorded')
  })

  it('keeps codes left to right inside a right to left page', () => {
    const log = createLog()
    log.error('db.locked', 'k')
    expect(html(log)).toContain('dir="ltr"')
  })

  it('says nothing uploads and that no content is included', () => {
    expect(html()).toContain('never uploads')
    expect(html()).toContain('No card text')
  })
})

describe('crash entries (spec 22/01 REL-108)', () => {
  it('keep the error name and never the message or stack', async () => {
    const { createLog } = await import('../src/lib/log')
    const log = createLog()
    const e = log.crash(new TypeError('secret card text'))
    expect(e?.fields).toEqual({ name: 'TypeError' })
    expect(JSON.stringify(log.entries())).not.toContain('secret')
  })
})

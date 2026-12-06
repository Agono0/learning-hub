import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { BackupHealthView, type BackupHealthFacts } from '@/components/pages/BackupHealth'
import { copy } from './support/copy'

const facts = (over: Partial<BackupHealthFacts> = {}): BackupHealthFacts => ({
  line: { kind: 'none', lastBackupAt: null },
  banner: {
    show: false,
    days: null,
    lastBackupAt: null,
    snoozedUntil: null,
    staleAfterDays: 14,
    minPages: 10,
  },
  pages: 12,
  ...over,
})

const render = (
  over: {
    facts?: BackupHealthFacts | null
    dismissed?: boolean
    error?: string | null
  } = {},
) =>
  renderToStaticMarkup(
    React.createElement(BackupHealthView, {
      facts: over.facts === undefined ? facts() : over.facts,
      dismissed: over.dismissed ?? false,
      error: over.error ?? null,
      onDismiss: () => {},
    }),
  )

describe('backup health panel', () => {
  it('says there is no backup yet, as a status', () => {
    const html = render()
    expect(html).toContain('role="status"')
    expect(html).toContain('No backup yet')
  })

  it('puts the size and the verify state in one sentence', () => {
    const html = render({
      facts: facts({
        line: { kind: 'ok', lastBackupAt: 1_700_000_000_000, bytes: 2048, verify: 'verified' },
      }),
    })
    expect(html).toContain('2 KB')
    expect(html).toContain('matches its manifest')
  })

  it('shows the banner with the day count and a dismissal button', () => {
    const html = render({
      facts: facts({
        banner: {
          show: true,
          days: 21,
          lastBackupAt: 1_700_000_000_000,
          snoozedUntil: null,
          staleAfterDays: 14,
          minPages: 10,
        },
      }),
    })
    expect(html).toContain(copy('backup.health.banner-days', { days: 21 }))
    expect(html).toContain('Hide for 7 days')
  })

  it('hides the banner once dismissed and says it is hidden', () => {
    const html = render({ dismissed: true })
    expect(html).not.toContain('Hide for 7 days')
    expect(html).toContain('Hidden for 7 days.')
  })

  it('says a paused schedule is paused', () => {
    expect(render({ facts: facts({ line: { kind: 'paused', lastBackupAt: null } }) })).toContain(
      'Scheduled backups are paused.',
    )
  })
})

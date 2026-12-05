import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { WorkspaceBackupView, type VerifyReportRow } from '@/components/pages/WorkspaceBackupPanel'
import { createTranslator } from '@learning-hub/core/i18n/index'
const en = createTranslator('en').t

const render = (
  over: { report?: VerifyReportRow | null; busy?: boolean; error?: string | null } = {},
) =>
  renderToStaticMarkup(
    React.createElement(WorkspaceBackupView, {
      report: over.report ?? null,
      busy: over.busy ?? false,
      error: over.error ?? null,
      onVerify: () => {},
    }),
  )

const report = (verdict: VerifyReportRow['verdict'], over: Partial<VerifyReportRow> = {}) => ({
  ok: 4,
  missing: 0,
  corrupt: 0,
  verdict,
  problems: [],
  ...over,
})

describe('workspace backup panel', () => {
  it('offers the download link and the file check', () => {
    const html = render()
    expect(html).toContain('Download a backup file')
    expect(html).toContain('/api/backup/workspace')
    expect(html).toContain('Check a backup file')
  })

  it('says how many files matched when a backup verifies', () => {
    expect(render({ report: report('verified') })).toContain(
      'Verified: 4 files match the manifest.',
    )
  })

  it('names the missing and corrupt counts when a backup fails', () => {
    const html = render({ report: report('failed', { missing: 2, corrupt: 1 }) })
    expect(html).toContain('2 missing, 1 corrupt.')
  })

  it('says a file with no manifest is not a backup', () => {
    expect(render({ report: report('no-manifest') })).toContain('has no manifest')
  })

  it('shows the checking line while it works and disables the input', () => {
    const html = render({ busy: true })
    expect(html).toContain('Checking the file')
    expect(html).toContain('disabled=""')
  })
})

describe('restoring from a backup file', () => {
  it('offers the restore input with the merge note', () => {
    const html = render()
    expect(html).toContain('Restore pages from a backup file')
    expect(html).toContain(en('backup.workspace.restore-hint'))
  })

  it('says how many pages came back', () => {
    const html = renderToStaticMarkup(
      React.createElement(WorkspaceBackupView, { restored: 2, onRestore: () => {} }),
    )
    expect(html).toContain('Restored 2 pages.')
  })

  it('names the reason nothing was restored', () => {
    const html = renderToStaticMarkup(
      React.createElement(WorkspaceBackupView, { refused: 'unverified', onRestore: () => {} }),
    )
    expect(html).toContain('the file does not match its manifest')
  })
})

describe('backup schedule', () => {
  const schedule = {
    enabled: true,
    frequency: 'weekly' as const,
    hour: 3,
    keep: 7,
    destination: '/backups',
    nextRunAt: Date.UTC(2026, 11, 6, 3),
  }

  it('shows the schedule fields when there is a schedule', () => {
    const html = renderToStaticMarkup(
      React.createElement(WorkspaceBackupView, { schedule, onSchedule: () => {} }),
    )
    expect(html).toContain('Scheduled backups')
    expect(html).toContain('Every week')
    expect(html).toContain('/backups')
  })

  it('marks the schedule as on when it is enabled', () => {
    const html = renderToStaticMarkup(
      React.createElement(WorkspaceBackupView, { schedule, onSchedule: () => {} }),
    )
    expect(html).toMatch(/type="checkbox" checked=""/)
  })

  it('shows when the next run is', () => {
    const html = renderToStaticMarkup(
      React.createElement(WorkspaceBackupView, { schedule, onSchedule: () => {} }),
    )
    expect(html).toContain('Next run:')
  })

  it('shows no schedule block at all when none is loaded', () => {
    expect(render()).not.toContain('Scheduled backups')
  })
})

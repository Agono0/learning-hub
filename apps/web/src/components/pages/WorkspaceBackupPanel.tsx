'use client'
import React, { useCallback, useEffect, useState } from 'react'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import { apiGet, apiSend } from '@/lib/transport'
import type { Translate } from './SuggestionPanel'
import './pages-lane-catalogs'
import { formatMessage } from '@learning-hub/core/i18n/plural'

const FALLBACK: Record<string, string> = {
  'backup.workspace.title': 'Workspace backup',
  'backup.workspace.download': 'Download a backup file',
  'backup.workspace.hint':
    'A zip with a manifest, one Markdown file per page and the page structure.',
  'backup.workspace.verify': 'Check a backup file',
  'backup.workspace.verifying': 'Checking the file',
  'backup.workspace.verified':
    'Verified: {ok, plural, one {# file matches the manifest} other {# files match the manifest}}.',
  'backup.workspace.failed': '{missing} missing, {corrupt} corrupt.',
  'backup.workspace.no-manifest': 'That file has no manifest, so it is not a backup.',
  'backup.workspace.error': 'The file could not be read.',
  'backup.workspace.restore': 'Restore pages from a backup file',
  'backup.workspace.restore-hint':
    'Pages are added to this workspace. Nothing already here is changed.',
  'backup.workspace.restored': 'Restored {count} pages.',
  'backup.workspace.restore-refused': 'Nothing was restored: {reason}.',
  'backup.workspace.reason-no-manifest': 'the file is not a backup',
  'backup.workspace.reason-unverified': 'the file does not match its manifest',
  'backup.workspace.reason-empty': 'the file has no pages',
  'backup.workspace.schedule': 'Scheduled backups',
  'backup.workspace.schedule-on': 'Back up on a schedule',
  'backup.workspace.frequency': 'How often',
  'backup.workspace.frequency-daily': 'Every day',
  'backup.workspace.frequency-weekly': 'Every week',
  'backup.workspace.frequency-monthly': 'Every month',
  'backup.workspace.hour': 'At hour',
  'backup.workspace.keep': 'Files to keep',
  'backup.workspace.destination': 'Folder',
  'backup.workspace.destination-hint':
    'Where the files go. Leave empty to keep them on this machine.',
  'backup.workspace.next-run': 'Next run: {when}',
  'backup.workspace.schedule-saved': 'Schedule saved.',
  'backup.workspace.schedule-failed': 'The schedule did not save.',
  'backup.workspace.destination-problem': 'That folder cannot be used: {problem}.',
}

const t0: Translate = (key, params) => {
  const text = FALLBACK[key] ?? key
  // The fallback copy carries the same plural blocks as the catalog, so it renders through the
  // same formatter: a naive placeholder replace would print the block instead of choosing a form.
  return params ? formatMessage(text, params, 'en') : text
}

export interface VerifyReportRow {
  ok: number
  missing: number
  corrupt: number
  verdict: 'verified' | 'failed' | 'no-manifest'
  problems: { path: string; problem: 'missing' | 'corrupt' }[]
}

export interface BackupScheduleRow {
  enabled: boolean
  frequency: 'daily' | 'weekly' | 'monthly'
  hour: number
  keep: number
  destination: string
  nextRunAt: number | null
}

export interface WorkspaceBackupViewProps {
  report?: VerifyReportRow | null
  restored?: number | null
  refused?: string | null
  busy?: boolean
  error?: string | null
  onVerify?: (file: File) => void
  onRestore?: (file: File) => void
  schedule?: BackupScheduleRow | null
  scheduleSaved?: string | null
  scheduleError?: string | null
  onSchedule?: (patch: Partial<BackupScheduleRow>) => void
  t?: Translate
}

/** The backup surface (spec 04 PGS-340, PGS-343): take a file, then check a file. */
export function WorkspaceBackupView({
  report = null,
  restored = null,
  refused = null,
  busy = false,
  error = null,
  onVerify,
  onRestore,
  schedule = null,
  scheduleSaved = null,
  scheduleError = null,
  onSchedule,
  t = t0,
}: WorkspaceBackupViewProps) {
  return (
    <section className="mt-6 space-y-3" data-testid="workspace-backup-panel">
      <h2 className="font-medium">{t('backup.workspace.title')}</h2>
      {error ? (
        <p dir="auto" role="alert" className="text-sm text-danger-text">
          {error}
        </p>
      ) : null}
      <p className="text-xs opacity-70">{t('backup.workspace.hint')}</p>
      <a
        className="inline-block min-h-11 rounded border px-3 text-sm leading-10 underline"
        href="/api/backup/workspace"
        download
      >
        {t('backup.workspace.download')}
      </a>
      <label className="block text-sm" htmlFor="backup-verify-file">
        {t('backup.workspace.verify')}
        <input
          id="backup-verify-file"
          type="file"
          accept=".zip,application/zip"
          className="mt-1 block text-xs"
          disabled={busy}
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) onVerify?.(file)
          }}
        />
      </label>
      <label className="block text-sm" htmlFor="backup-restore-file">
        {t('backup.workspace.restore')}
        <input
          id="backup-restore-file"
          type="file"
          accept=".zip,application/zip"
          className="mt-1 block text-xs"
          disabled={busy}
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) onRestore?.(file)
          }}
        />
        <span className="block text-xs opacity-60">{t('backup.workspace.restore-hint')}</span>
      </label>
      {restored !== null ? (
        <p role="status" className="text-sm text-status-success-text">
          {t('backup.workspace.restored', { count: restored })}
        </p>
      ) : null}
      {refused ? (
        <p role="alert" className="text-sm text-danger-text">
          {t('backup.workspace.restore-refused', {
            reason: t(`backup.workspace.reason-${refused}`),
          })}
        </p>
      ) : null}
      {schedule ? (
        <div className="space-y-2 border-t pt-3" data-testid="backup-schedule">
          <h3 className="text-sm font-medium">{t('backup.workspace.schedule')}</h3>
          {scheduleSaved ? (
            <p role="status" className="text-xs text-status-success-text">
              {scheduleSaved}
            </p>
          ) : null}
          {scheduleError ? (
            <p dir="auto" role="alert" className="text-xs text-danger-text">
              {scheduleError}
            </p>
          ) : null}
          <label className="flex items-center gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11">
            <input
              type="checkbox"
              checked={schedule.enabled}
              onChange={(e) => onSchedule?.({ enabled: e.target.checked })}
            />
            {t('backup.workspace.schedule-on')}
          </label>
          <label className="block text-sm" htmlFor="backup-frequency">
            {t('backup.workspace.frequency')}
            <select
              id="backup-frequency"
              className="ms-2 min-h-11 rounded border px-2 text-sm"
              value={schedule.frequency}
              onChange={(e) =>
                onSchedule?.({ frequency: e.target.value as BackupScheduleRow['frequency'] })
              }
            >
              <option value="daily">{t('backup.workspace.frequency-daily')}</option>
              <option value="weekly">{t('backup.workspace.frequency-weekly')}</option>
              <option value="monthly">{t('backup.workspace.frequency-monthly')}</option>
            </select>
          </label>
          <label className="block text-sm" htmlFor="backup-hour">
            {t('backup.workspace.hour')}
            <input
              id="backup-hour"
              type="number"
              min={0}
              max={23}
              className="ms-2 min-h-11 w-20 rounded border px-2 text-sm"
              value={schedule.hour}
              onChange={(e) => onSchedule?.({ hour: Number(e.target.value) })}
            />
          </label>
          <label className="block text-sm" htmlFor="backup-keep">
            {t('backup.workspace.keep')}
            <input
              id="backup-keep"
              type="number"
              className="ms-2 min-h-11 w-20 rounded border px-2 text-sm"
              value={schedule.keep}
              onChange={(e) => onSchedule?.({ keep: Number(e.target.value) })}
            />
          </label>
          <label className="block text-sm" htmlFor="backup-destination">
            {t('backup.workspace.destination')}
            <input
              id="backup-destination"
              className="mt-1 min-h-11 w-full rounded border px-2 text-sm"
              value={schedule.destination}
              onChange={(e) => onSchedule?.({ destination: e.target.value })}
              aria-describedby="backup-destination-hint"
            />
            <span id="backup-destination-hint" className="block text-xs opacity-60">
              {t('backup.workspace.destination-hint')}
            </span>
          </label>
          <p className="text-xs opacity-70">
            {schedule.nextRunAt
              ? t('backup.workspace.next-run', {
                  when:
                    formatMoment(schedule.nextRunAt, currentAppLocale(), 'date', {
                      format: { dateStyle: 'medium', timeStyle: 'short' },
                    }) ?? '',
                })
              : null}
          </p>
        </div>
      ) : null}
      {busy ? (
        <p role="status" className="text-xs opacity-70">
          {t('backup.workspace.verifying')}
        </p>
      ) : null}
      {report ? (
        report.verdict === 'no-manifest' ? (
          <p role="alert" className="text-sm text-danger-text">
            {t('backup.workspace.no-manifest')}
          </p>
        ) : report.verdict === 'verified' ? (
          <p role="status" className="text-sm text-status-success-text">
            {t('backup.workspace.verified', { ok: report.ok })}
          </p>
        ) : (
          <p role="alert" className="text-sm text-danger-text">
            {t('backup.workspace.failed', { missing: report.missing, corrupt: report.corrupt })}
          </p>
        )
      ) : null}
    </section>
  )
}

/** The panel as the app mounts it: the download link plus checking a chosen file. */
export function WorkspaceBackupPanel({
  workspaceId = '',
  t,
}: {
  workspaceId?: string
  t?: Translate
}) {
  const translate = t ?? t0
  const [report, setReport] = useState<VerifyReportRow | null>(null)
  const [restored, setRestored] = useState<number | null>(null)
  const [refused, setRefused] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [schedule, setSchedule] = useState<BackupScheduleRow | null>(null)
  const [scheduleSaved, setScheduleSaved] = useState<string | null>(null)
  const [scheduleError, setScheduleError] = useState<string | null>(null)

  const loadSchedule = useCallback(async () => {
    if (!workspaceId) return
    try {
      const body = await apiGet<{ schedule: BackupScheduleRow }>(
        `/api/backup/schedule?workspaceId=${encodeURIComponent(workspaceId)}`,
      )
      setSchedule(body.schedule)
    } catch {
      setScheduleError(translate('backup.workspace.schedule-failed'))
    }
  }, [workspaceId, translate])

  useEffect(() => {
    void loadSchedule()
  }, [loadSchedule])

  // A field change saves at once: the schedule is one small row, so a Save button adds a step and a way
  // to lose the edit by navigating away.
  const saveSchedule = async (patch: Partial<BackupScheduleRow>) => {
    setScheduleSaved(null)
    setScheduleError(null)
    try {
      const body = await apiSend<{ schedule: BackupScheduleRow; problem?: string }>(
        `/api/backup/schedule?workspaceId=${encodeURIComponent(workspaceId)}`,
        'PUT',
        patch,
      )
      setSchedule(body.schedule)
      setScheduleSaved(translate('backup.workspace.schedule-saved'))
    } catch {
      setScheduleError(translate('backup.workspace.schedule-failed'))
    }
  }

  const verify = async (file: File) => {
    setBusy(true)
    setError(null)
    setReport(null)
    try {
      const buffer = new Uint8Array(await file.arrayBuffer())
      let binary = ''
      for (const byte of buffer) binary += String.fromCharCode(byte)
      const body = await apiSend<{ report: VerifyReportRow }>(
        `/api/backup/workspace?workspaceId=${encodeURIComponent(workspaceId)}`,
        'POST',
        { action: 'verify', archive: btoa(binary) },
      )
      setReport(body.report)
    } catch {
      setError(translate('backup.workspace.error'))
    } finally {
      setBusy(false)
    }
  }

  const restore = async (file: File) => {
    setBusy(true)
    setError(null)
    setRestored(null)
    setRefused(null)
    try {
      const buffer = new Uint8Array(await file.arrayBuffer())
      let binary = ''
      for (const byte of buffer) binary += String.fromCharCode(byte)
      const body = await apiSend<{ created: number; error?: string }>(
        `/api/backup/workspace?workspaceId=${encodeURIComponent(workspaceId)}`,
        'POST',
        { action: 'restore', mode: 'merge', archive: btoa(binary) },
      )
      if (body.error) setRefused(body.error)
      else setRestored(body.created)
    } catch {
      setError(translate('backup.workspace.error'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <WorkspaceBackupView
      report={report}
      restored={restored}
      refused={refused}
      busy={busy}
      error={error}
      onVerify={(file) => void verify(file)}
      onRestore={(file) => void restore(file)}
      schedule={schedule}
      scheduleSaved={scheduleSaved}
      scheduleError={scheduleError}
      onSchedule={(patch) => void saveSchedule(patch)}
      t={translate}
    />
  )
}

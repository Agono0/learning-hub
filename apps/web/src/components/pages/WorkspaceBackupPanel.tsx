'use client'
import React, { useState } from 'react'
import { apiSend } from '@/lib/transport'
import type { Translate } from './SuggestionPanel'

const FALLBACK: Record<string, string> = {
  'backup.workspace.title': 'Workspace backup',
  'backup.workspace.download': 'Download a backup file',
  'backup.workspace.hint':
    'A zip with a manifest, one Markdown file per page and the page structure.',
  'backup.workspace.verify': 'Check a backup file',
  'backup.workspace.verifying': 'Checking the file',
  'backup.workspace.verified': 'Verified: {ok} files match the manifest.',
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
}

const t0: Translate = (key, params) => {
  const text = FALLBACK[key] ?? key
  if (!params) return text
  return Object.entries(params).reduce(
    (acc, [name, value]) => acc.replace(`{${name}}`, String(value)),
    text,
  )
}

export interface VerifyReportRow {
  ok: number
  missing: number
  corrupt: number
  verdict: 'verified' | 'failed' | 'no-manifest'
  problems: { path: string; problem: 'missing' | 'corrupt' }[]
}

export interface WorkspaceBackupViewProps {
  report?: VerifyReportRow | null
  restored?: number | null
  refused?: string | null
  busy?: boolean
  error?: string | null
  onVerify?: (file: File) => void
  onRestore?: (file: File) => void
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
  t = t0,
}: WorkspaceBackupViewProps) {
  return (
    <section className="mt-6 space-y-3" data-testid="workspace-backup-panel">
      <h2 className="font-medium">{t('backup.workspace.title')}</h2>
      {error ? (
        <p role="alert" className="text-sm text-rose-600">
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
        <p role="status" className="text-sm text-emerald-700">
          {t('backup.workspace.restored', { count: restored })}
        </p>
      ) : null}
      {refused ? (
        <p role="alert" className="text-sm text-rose-600">
          {t('backup.workspace.restore-refused', {
            reason: t(`backup.workspace.reason-${refused}`),
          })}
        </p>
      ) : null}
      {busy ? (
        <p role="status" className="text-xs opacity-70">
          {t('backup.workspace.verifying')}
        </p>
      ) : null}
      {report ? (
        report.verdict === 'no-manifest' ? (
          <p role="alert" className="text-sm text-rose-600">
            {t('backup.workspace.no-manifest')}
          </p>
        ) : report.verdict === 'verified' ? (
          <p role="status" className="text-sm text-emerald-700">
            {t('backup.workspace.verified', { ok: report.ok })}
          </p>
        ) : (
          <p role="alert" className="text-sm text-rose-600">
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
      t={translate}
    />
  )
}

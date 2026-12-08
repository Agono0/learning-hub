'use client'
import React, { useCallback, useEffect, useState } from 'react'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import { apiGet, apiSend } from '@/lib/transport'
import type { Translate } from './SuggestionPanel'
import './pages-lane-catalogs'

const FALLBACK: Record<string, string> = {
  'backup.health.title': 'Backup health',
  'backup.health.none': 'No backup yet. Nothing has been backed up from this workspace.',
  'backup.health.paused': 'Scheduled backups are paused.',
  'backup.health.ok': 'Last backup {when}, {size}, checked: {verify}.',
  'backup.health.failed': 'The last backup {when} failed its check, so it cannot be restored.',
  'backup.health.verify-verified': 'matches its manifest',
  'backup.health.verify-failed': 'does not match its manifest',
  'backup.health.verify-unverified': 'not checked',
  'backup.health.banner-never': 'This workspace has never been backed up.',
  'backup.health.banner-days': 'The last backup was {days} days ago.',
  'backup.health.dismiss': 'Hide for {days} days',
  'backup.health.dismissed': 'Hidden for {days} days.',
  'backup.health.failed-load': 'The backup health could not be loaded.',
}

const t0: Translate = (key, params) => {
  const text = FALLBACK[key] ?? key
  if (!params) return text
  return Object.entries(params).reduce(
    (acc, [name, value]) => acc.replace(`{${name}}`, String(value)),
    text,
  )
}

export interface BackupHealthFacts {
  line: {
    kind: 'none' | 'paused' | 'ok' | 'failed'
    lastBackupAt: number | null
    bytes?: number
    verify?: string
  }
  banner: {
    show: boolean
    days: number | null
    lastBackupAt: number | null
    snoozedUntil: number | null
    staleAfterDays: number
    minPages: number
  }
  pages: number
}

function sizeText(bytes: number | undefined): string {
  if (bytes === undefined) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function whenText(at: number | null): string {
  if (at === null) return ''
  return (
    formatMoment(at, currentAppLocale(), 'date', {
      format: { dateStyle: 'medium', timeStyle: 'short' },
    }) ?? ''
  )
}

export interface BackupHealthViewProps {
  facts?: BackupHealthFacts | null
  dismissed?: boolean
  error?: string | null
  onDismiss?: () => void
  t?: Translate
}

/**
 * The health line and the reminder banner (spec 04 PGS-345, PGS-1216, PGS-1217). The line is one
 * sentence and reads as a status; the banner appears only when the rule says so, and its button
 * hides it for 7 days.
 */
export function BackupHealthView({
  facts = null,
  dismissed = false,
  error = null,
  onDismiss,
  t = t0,
}: BackupHealthViewProps) {
  if (error) {
    return (
      <p
        dir="auto"
        role="alert"
        className="text-sm text-danger-text"
        data-testid="backup-health-error"
      >
        {error}
      </p>
    )
  }
  if (!facts) return null
  const { line, banner } = facts
  const lineText =
    line.kind === 'paused'
      ? t('backup.health.paused')
      : line.kind === 'none'
        ? t('backup.health.none')
        : line.kind === 'failed'
          ? t('backup.health.failed', { when: whenText(line.lastBackupAt) })
          : t('backup.health.ok', {
              when: whenText(line.lastBackupAt),
              size: sizeText(line.bytes),
              verify: t(`backup.health.verify-${line.verify ?? 'unverified'}`),
            })
  return (
    <div className="mt-6 space-y-2" data-testid="backup-health">
      <h2 className="font-medium">{t('backup.health.title')}</h2>
      <p role="status" className="text-sm" data-testid="backup-health-line">
        {lineText}
      </p>
      {banner.show && !dismissed ? (
        <div role="status" className="rounded border px-3 py-2 text-sm" data-testid="backup-banner">
          <p>
            {banner.days === null
              ? t('backup.health.banner-never')
              : t('backup.health.banner-days', { days: banner.days })}
          </p>
          <button
            type="button"
            className="mt-1 min-h-11 rounded border px-3 text-sm"
            onClick={() => onDismiss?.()}
          >
            {t('backup.health.dismiss', { days: 7 })}
          </button>
        </div>
      ) : null}
      {dismissed ? (
        <p role="status" className="text-xs opacity-70">
          {t('backup.health.dismissed', { days: 7 })}
        </p>
      ) : null}
    </div>
  )
}

/** The panel as the app mounts it: load the facts once, and let a dismissal stick for 7 days. */
export function BackupHealthPanel({
  workspaceId = '',
  t,
}: {
  workspaceId?: string
  t?: Translate
}) {
  const translate = t ?? t0
  const [facts, setFacts] = useState<BackupHealthFacts | null>(null)
  const [dismissed, setDismissed] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!workspaceId) return
    try {
      const body = await apiGet<BackupHealthFacts>(
        `/api/backup/health?workspaceId=${encodeURIComponent(workspaceId)}`,
      )
      setFacts(body)
    } catch {
      setError(translate('backup.health.failed-load'))
    }
  }, [workspaceId, translate])

  useEffect(() => {
    void load()
  }, [load])

  const dismiss = async () => {
    try {
      const body = await apiSend<BackupHealthFacts>(
        `/api/backup/health?workspaceId=${encodeURIComponent(workspaceId)}`,
        'POST',
        { action: 'dismiss' },
      )
      setFacts(body)
      setDismissed(true)
    } catch {
      setError(translate('backup.health.failed-load'))
    }
  }

  return (
    <BackupHealthView facts={facts} dismissed={dismissed} error={error} onDismiss={dismiss} t={t} />
  )
}

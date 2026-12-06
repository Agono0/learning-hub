'use client'

/**
 * Settings > Diagnostics (spec 22/01 REL-103, REL-108): the local log viewer
 * and the diagnostics bundle. Nothing leaves the device: the bundle is built
 * here, previewed by its top-level keys and size, and saved only when the
 * learner presses Export. The log shows codes and message keys, never content.
 */
import React, { useMemo, useState } from 'react'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import { Download, Trash2 } from 'lucide-react'
import {
  buildDiagnosticsBundle,
  findContentLeaks,
  previewBundle,
} from '@learning-hub/core/diagnostics/bundle'
import { type DiagnosticsInput } from '@learning-hub/core/diagnostics/bundle'
import { appLog, type DiagnosticsLog, type LogEntry } from '@/lib/log'
import { APP_VERSION } from '@/lib/updates'
import { Badge, Button, EmptyState } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import './settings-lane-catalogs'

export interface DiagnosticsSectionProps {
  /** Counts the app can supply (tables, cards, decks); missing ones export as zero. */
  counts?: Partial<
    Pick<
      DiagnosticsInput,
      | 'tableCounts'
      | 'cardCountsByState'
      | 'deckCount'
      | 'schemaVersion'
      | 'migrationVersion'
      | 'deckHealth'
    >
  >
  log?: DiagnosticsLog
}

function platformName(): string {
  if (typeof navigator === 'undefined') return 'unknown'
  return (navigator.platform || 'unknown').replace(/[^A-Za-z0-9._-]/g, '').slice(0, 40) || 'unknown'
}

const LEVEL_TONE = { debug: 'neutral', info: 'neutral', warn: 'warning', error: 'danger' } as const

function formatSize(
  bytes: number,
  t: (key: string, params?: Record<string, string | number>) => string,
): string {
  return bytes < 1024
    ? t('settings.diagnostics.sizeBytes', { size: bytes })
    : t('settings.diagnostics.sizeKb', { size: (bytes / 1024).toFixed(1) })
}

export function DiagnosticsSection({ counts = {}, log = appLog }: DiagnosticsSectionProps) {
  const { t } = useAppTranslator()
  const [entries, setEntries] = useState<LogEntry[]>(() => log.entries())
  const [exported, setExported] = useState(false)

  const bundle = useMemo(
    () =>
      buildDiagnosticsBundle({
        appVersion: APP_VERSION || 'dev',
        platform: platformName(),
        schemaVersion: counts.schemaVersion ?? 0,
        migrationVersion: counts.migrationVersion ?? 0,
        tableCounts: counts.tableCounts ?? {},
        cardCountsByState: counts.cardCountsByState ?? {},
        deckCount: counts.deckCount ?? 0,
        deckHealth: counts.deckHealth ?? [],
        recentErrors: entries
          .filter((e) => e.level === 'error' || e.level === 'warn')
          .map((e) => ({ at: e.at, code: e.code, kind: e.level })),
      }),
    [counts, entries],
  )
  const preview = useMemo(() => previewBundle(bundle), [bundle])
  const safe = findContentLeaks(bundle).length === 0

  function exportBundle(): void {
    if (!safe) return
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'learning-hub-diagnostics.json'
    a.click()
    URL.revokeObjectURL(url)
    setExported(true)
    log.info('diagnostics.exported', 'log.diagnostics_exported')
  }

  return (
    <div className="space-y-4" id="settings-diagnostics">
      <div>
        <p className="label">{t('settings.diagnostics.title')}</p>
        <p className="text-xs text-tertiary">{t('settings.diagnostics.intro')}</p>
      </div>

      <div className="rounded-[20px] border border-neutral-200 bg-white/60 p-4 backdrop-blur dark:border-(--hub-border) dark:bg-(--hub-panel)/60">
        <p className="text-sm font-medium">{t('settings.diagnostics.preview')}</p>
        <p className="mt-1 text-xs text-tertiary">
          {preview.topLevelKeys.join(', ')} ({formatSize(preview.sizeBytes, t)})
        </p>
        {!safe && (
          <p role="alert" className="mt-2 text-xs text-status-warning-text">
            {t('settings.diagnostics.leak')}
          </p>
        )}
        <div className="mt-3 flex items-center gap-3">
          <Button
            variant="secondary"
            onClick={exportBundle}
            disabled={!safe}
            aria-label={t('settings.diagnostics.exportLabel')}
          >
            <Download className="me-1.5 size-4" aria-hidden /> {t('settings.diagnostics.export')}
          </Button>
          {exported && (
            <span role="status" className="text-xs text-status-success-text">
              {t('settings.diagnostics.saved')}
            </span>
          )}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium">
            {t('settings.diagnostics.recentLabel')} (
            {t('settings.diagnostics.recent', { count: entries.length })})
          </p>
          {entries.length > 0 && (
            <Button
              variant="ghost"
              className="px-2 py-1 text-tertiary"
              aria-label={t('settings.diagnostics.clearLabel')}
              onClick={() => {
                log.clear()
                setEntries([])
                setExported(false)
              }}
            >
              <Trash2 className="me-1 size-3.5" aria-hidden /> {t('settings.diagnostics.clear')}
            </Button>
          )}
        </div>
        {entries.length === 0 ? (
          <EmptyState title={t('settings.diagnostics.emptyTitle')}>
            {t('settings.diagnostics.emptyBody')}
          </EmptyState>
        ) : (
          <ul className="mt-2 divide-y divide-neutral-200 text-sm dark:divide-(--hub-border)">
            {[...entries].reverse().map((e, i) => (
              <li key={`${e.at}-${i}`} className="flex items-center justify-between gap-3 py-2">
                <span className="flex min-w-0 items-center gap-2">
                  <Badge tone={LEVEL_TONE[e.level]}>
                    {t(`settings.diagnostics.level.${e.level}`)}
                  </Badge>
                  <span dir="ltr" className="truncate font-mono text-xs">
                    {e.code}
                  </span>
                </span>
                <time dateTime={e.at} className="shrink-0 text-xs text-tertiary">
                  {formatMoment(new Date(e.at), currentAppLocale(), 'time') ?? ''}
                </time>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

export default DiagnosticsSection

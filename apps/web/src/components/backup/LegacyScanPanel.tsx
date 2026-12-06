'use client'

/**
 * Legacy backup scan: the cloud copy status and a check of one backup file.
 * Presentational: the page owns the requests. Mirrors under Arabic (dir on the root).
 */
import React from 'react'
import type { CloudCopyState, LegacyScanResult } from '@learning-hub/core/backup-legacy-scan/index'
import { withNumberingSystem } from '@learning-hub/core/i18n/format-options'
import { LEGACY_SCAN_STRINGS, fillScan, type LegacyScanLocale } from './legacy-scan-strings'

/**
 * The stored sync instant in the panel's own language: the date, then the clock, the pair
 * `formatMoment` produces with no shape asked for.
 *
 * Written here over `Intl` rather than through `@/lib/app-locale`, whose `formatDate`/`formatTime`
 * come from `@learning-hub/core/i18n/index` and with it the whole catalog registry: that import put
 * 1.1 MB of catalogs in this route's first load (scripts/check-route-bytes.mjs). The digits are the
 * Latin ones `formatMoment` uses by default, and the panel already carries the locale it renders in,
 * so no store read is needed. An unreadable value stays the stored string, as before.
 */
function syncedAt(value: string, locale: LegacyScanLocale): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  const tag = withNumberingSystem(locale, null)
  const day = new Intl.DateTimeFormat(tag, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date)
  const clock = new Intl.DateTimeFormat(tag, { hour: '2-digit', minute: '2-digit' }).format(date)
  return `${day}, ${clock}`
}

export interface LegacyScanPanelProps {
  locale: LegacyScanLocale
  cloud: { state: CloudCopyState; lastSyncedAt: string | null } | null
  cloudError?: boolean
  file: LegacyScanResult | null
  fileError?: boolean
  busy?: boolean
  onPick: (file: File) => void
}

export function LegacyScanPanel(props: LegacyScanPanelProps) {
  const s = LEGACY_SCAN_STRINGS[props.locale]
  const dir = props.locale === 'ar' ? 'rtl' : 'ltr'
  const fileInput = React.useRef<HTMLInputElement>(null)
  const fileMessage =
    props.file === null
      ? null
      : props.file.status === 'flagged'
        ? fillScan(s.flagged!, { tables: props.file.flaggedTables, rows: props.file.flaggedRows })
        : s[props.file.status]
  return (
    <section dir={dir} aria-labelledby="legacy-scan-title" className="space-y-5">
      <header className="space-y-1">
        <h1 id="legacy-scan-title" className="text-xl font-semibold">
          {s.title}
        </h1>
        <p className="text-sm text-secondary break-words">{s.subtitle}</p>
      </header>
      <div className="rounded-md border p-3 space-y-2" data-testid="legacy-scan-file">
        <h2 className="text-base font-medium">{s.fileTitle}</h2>
        {/*
          A plain button wearing the kit's secondary classes, not `@/ui/Button`: that component
          imports `Loader2` from lucide-react at module scope for its loading spinner, which this
          control never uses, and the icon library alone was 92 KB of this route's first load
          (scripts/check-route-bytes.mjs). Same classes, same disabled state, same press.
        */}
        <button
          type="button"
          className="btn-secondary btn-md"
          disabled={props.busy}
          onClick={() => fileInput.current?.click()}
        >
          {props.busy ? s.checking : s.pick}
        </button>
        <input
          ref={fileInput}
          id="legacy-scan-input"
          type="file"
          accept=".json,application/json"
          className="hidden"
          tabIndex={-1}
          disabled={props.busy}
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) props.onPick(f)
          }}
        />
        {props.fileError ? (
          <p role="alert" className="text-sm break-words">
            {s.fileFailed}
          </p>
        ) : null}
        {fileMessage ? (
          <p role="status" data-status={props.file?.status} className="text-sm break-words">
            {fileMessage}
          </p>
        ) : null}
      </div>
      <div className="rounded-md border p-3 space-y-2" data-testid="legacy-scan-cloud">
        <h2 className="text-base font-medium">{s.cloudTitle}</h2>
        {props.cloudError ? (
          <p role="alert" className="text-sm break-words">
            {s.cloudFailed}
          </p>
        ) : props.cloud === null ? (
          <p className="text-sm">{s.cloudLoading}</p>
        ) : (
          <>
            <p className="text-sm break-words" data-state={props.cloud.state}>
              {s[props.cloud.state]}
            </p>
            {props.cloud.lastSyncedAt ? (
              <p className="text-xs text-secondary">
                {s.lastSynced}{' '}
                {/* The stored value is an ISO instant; every other surface formats it (issue #2362). */}
                {syncedAt(props.cloud.lastSyncedAt, props.locale)}
              </p>
            ) : null}
          </>
        )}
      </div>
    </section>
  )
}

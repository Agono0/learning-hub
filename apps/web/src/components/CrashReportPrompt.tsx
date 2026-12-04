'use client'

/**
 * The one crash screen (spec 22/23 REL-2501..REL-2505), drawn inside the error boundary.
 *
 * Shown only in the default `review` mode of `privacy.crash-reports.mode`: the person sees every
 * field the report would carry, in their own language, and nothing is built or sent until they press
 * Send. "Not now" sends nothing. Offline, the report is kept for 24 hours and goes out once when the
 * connection is back. The words and the field list come from `@learning-hub/core/crash-client`, which
 * holds the English and Arabic copy side by side.
 */
import React, { useState, useSyncExternalStore } from 'react'
import {
  REPORT_FIELDS,
  buildReport,
  crashCopy,
} from '@learning-hub/core/crash-client'
import { Button } from '@/ui'
import { useStoredSetting } from '@/lib/settings-store'
import {
  dismissPendingCrash,
  pendingCrash,
  sendPendingCrash,
  subscribePendingCrash,
  type CrashSendOutcome,
} from '@/lib/telemetry'

export function CrashReportPrompt() {
  const locale = useStoredSetting<string>('language.locale')
  const copy = crashCopy(locale)
  const dir = locale === 'ar' ? 'rtl' : 'ltr'
  const current = useSyncExternalStore(subscribePendingCrash, pendingCrash, () => null)
  const [outcome, setOutcome] = useState<CrashSendOutcome | null>(null)
  const [busy, setBusy] = useState(false)

  if (!current && !outcome) return null

  if (outcome) {
    const line =
      outcome === 'held'
        ? copy.heldOffline
        : outcome === 'not-recorded'
          ? copy.notRecorded
          : outcome === 'sent'
            ? copy.noTicket
            : null
    return line ? (
      <p role="status" dir={dir} className="mt-3 text-sm text-neutral-600 dark:text-neutral-400">
        {line}
      </p>
    ) : null
  }

  const report = buildReport(current!.input)
  return (
    <section
      dir={dir}
      aria-labelledby="crash-prompt-title"
      className="mt-4 space-y-3 text-start"
    >
      <h3 id="crash-prompt-title" className="text-base font-semibold">
        {copy.title}
      </h3>
      <p className="text-sm text-neutral-600 dark:text-neutral-400">{copy.body}</p>
      <div>
        <p className="text-sm font-medium">{copy.fieldsHeading}</p>
        <ul className="mt-1 list-disc ps-5 text-sm text-neutral-600 dark:text-neutral-400">
          {REPORT_FIELDS.filter((field) => report[field] !== undefined).map((field) => (
            <li key={field}>{copy.fieldLabels[field]}</li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-neutral-500">{copy.errorTextNote}</p>
        <pre
          dir="ltr"
          className="mt-1 max-h-40 overflow-auto rounded-lg bg-neutral-100 p-2 text-start text-xs dark:bg-black/30"
        >
          {report.errorName}: {report.errorMessage}
        </pre>
      </div>
      <p className="text-xs text-neutral-500">{copy.noTicket}</p>
      <p className="text-xs text-neutral-500">{copy.cannotWithdraw}</p>
      <div className="flex flex-wrap gap-3">
        <Button
          variant="secondary"
          disabled={busy}
          onClick={async () => {
            setBusy(true)
            setOutcome(await sendPendingCrash())
            setBusy(false)
          }}
        >
          {copy.send}
        </Button>
        <Button variant="ghost" disabled={busy} onClick={dismissPendingCrash}>
          {copy.notNow}
        </Button>
      </div>
    </section>
  )
}

'use client'

/**
 * CNV-001 and CNV-007 on the inbox row, and CNV-008's stored source (spec 17.09).
 *
 * A capture that came from a page keeps what the conversion dropped: the badge says how much, and
 * the report lists each kind with its count, most lost first, in plain words. The badge is text and
 * an icon, never colour alone (CNV-001 rule 4). A capture whose conversion dropped nothing shows no
 * badge, and its report is the single line that says the page converted fully (CNV-007 rule 3). A
 * capture the converter marked degraded says parts of the page were not kept, even when it recorded
 * no per-kind loss, because "converted fully" would be false for exactly the pages that matter most.
 *
 * Dismissing hides the report for that item on this device and changes nothing stored (rule 7).
 *
 * The stored source (SNAP-1): the report used to say "no snapshot was kept" for every item because
 * no column existed. Now it asks the server, once, when the report is opened - so a person who never
 * opens a report never pays for the read - and shows the cleaned source as plain text, with the days
 * left before it is deleted and a delete-now action. The source is untrusted content and is rendered
 * in a text block, never as HTML (rule 11).
 */
import { useCallback, useEffect, useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import { conversionReport } from '@learning-hub/core/convert/report'
import type { ConversionState, LossList } from '@learning-hub/core/convert/loss'
import { classifyError } from '@learning-hub/core/errors'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { snapshotReportKey } from '@learning-hub/core/convert/snapshot-retention'
import { apiGet, apiSend } from '@/lib/transport'
import { Badge, Button } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import './capture-lane-catalogs'

export interface ItemConversion {
  state: string
  losses: Record<string, number>
  sourceChars: number
  textChars: number
}

const DISMISSED_KEY = 'lh.capture.report.dismissed.v1'

type SnapshotState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'none' }
  | { status: 'kept'; daysLeft: number; bytes: number }
  // A read that never answered is not "nothing is kept": a 404 is the honest none, anything else
  // is a failure (#5662 census).
  | { status: 'failed'; error: unknown }

/** A 404 is the honest "nothing is kept"; every other failure is a failure. */
function snapshotFailure(err: unknown): SnapshotState {
  const online = typeof navigator === 'undefined' ? true : navigator.onLine
  return classifyError(err, { online }).code === 'not_found'
    ? { status: 'none' }
    : { status: 'failed', error: err }
}

function readDismissed(): number[] {
  try {
    const raw = window.localStorage.getItem(DISMISSED_KEY)
    const parsed = raw === null ? [] : (JSON.parse(raw) as unknown)
    return Array.isArray(parsed) ? parsed.filter((n): n is number => typeof n === 'number') : []
  } catch {
    return []
  }
}

/** Rule 7: the dismissal is per item and per device, and never touches the stored loss data. */
function rememberDismissed(id: number): void {
  try {
    const kept = [...readDismissed().filter((n) => n !== id), id].slice(-200)
    window.localStorage.setItem(DISMISSED_KEY, JSON.stringify(kept))
  } catch {
    // No storage is no dismissal: the report stays, which is the honest fallback.
  }
}

function reportOf(conversion: ItemConversion, dismissed: boolean, hasSnapshot: boolean) {
  return conversionReport({
    state: conversion.state as ConversionState,
    losses: conversion.losses as LossList,
    sourceChars: conversion.sourceChars,
    textChars: conversion.textChars,
    hasSnapshot,
    dismissed,
  })
}

/** The row badge: the count, in text, with an icon (rule 4). Nothing for a clean conversion. */
export function ConversionBadge({ conversion }: { conversion: ItemConversion | null }) {
  const { t } = useAppTranslator()
  if (conversion === null) return null
  const report = reportOf(conversion, false, false)
  // Rule 3 hides the badge for a clean capture, and the state is the test rather than the count: a
  // degraded capture can carry no per-kind entry and still have lost most of its text, where a count
  // of zero would read as a clean one.
  if (report.state === 'clean') return null
  return (
    <Badge tone="neutral" icon={<AlertTriangle className="h-3.5 w-3.5" />}>
      {report.count === 0
        ? t('capture.conversion.badgeState')
        : t('capture.conversion.badge', { count: report.count })}
    </Badge>
  )
}

/** The report itself: collapsed by default, the count in its label (CNV-007 rule 7's shape). */
export function ConversionReport({
  id,
  conversion,
}: {
  id: number
  conversion: ItemConversion | null
}) {
  const { t } = useAppTranslator()
  const [dismissed, setDismissed] = useState(false)
  const [snapshot, setSnapshot] = useState<SnapshotState>({ status: 'idle' })
  const [source, setSource] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    setDismissed(readDismissed().includes(id))
  }, [id])

  /**
   * One read per item, when the report is first opened: the days left, and nothing else. A capture
   * whose conversion kept no source answers 404, which is the honest "nothing is kept" answer.
   */
  const loadSnapshot = useCallback(async () => {
    if (snapshot.status !== 'idle') return
    setSnapshot({ status: 'loading' })
    try {
      const kept = await apiGet<{ daysLeft: number; bytes: number }>('/api/snapshots', {
        captureId: id,
      })
      setSnapshot({ status: 'kept', daysLeft: kept.daysLeft, bytes: kept.bytes })
    } catch (err) {
      setSnapshot(snapshotFailure(err))
    }
  }, [id, snapshot.status])

  const openSource = useCallback(async () => {
    setBusy(true)
    try {
      const kept = await apiGet<{ source: string; daysLeft: number }>('/api/snapshots', {
        captureId: id,
      })
      setSource(kept.source)
      setSnapshot({ status: 'kept', daysLeft: kept.daysLeft, bytes: kept.source.length })
    } catch (err) {
      setSnapshot(snapshotFailure(err))
    } finally {
      setBusy(false)
    }
  }, [id])

  const deleteNow = useCallback(async () => {
    setBusy(true)
    try {
      await apiSend('/api/snapshots', 'POST', { action: 'delete', captureId: id })
      setSnapshot({ status: 'none' })
      setSource(null)
    } finally {
      setBusy(false)
    }
  }, [id])

  if (conversion === null) return null
  const hasSnapshot = snapshot.status === 'kept'
  const report = reportOf(conversion, dismissed, hasSnapshot)
  if (!report.show) return null

  // One sentence instead of a list, and rule 4's counts under it in both of its shapes: the clean
  // capture that kept everything, and the degraded one whose loss arrived as a verdict rather than as
  // a per-kind count.
  const singleLine = report.fullLine ?? report.stateLine
  if (singleLine !== null) {
    return (
      <div className="space-y-1">
        <p className="text-xs text-tertiary">{t(singleLine)}</p>
        <p className="text-xs text-tertiary">
          {t('capture.conversion.counts', {
            source: report.counts.sourceChars ?? 0,
            text: report.counts.textChars ?? 0,
          })}
        </p>
      </div>
    )
  }

  // `?report=1` opens every report: a bookmarkable link, and how the expanded state is photographed
  // without a click (the same trick `/scene?settings=1` uses for its sheet).
  const openByDefault =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('report') === '1'

  return (
    <details
      open={openByDefault}
      className="rounded-md border border-neutral-200 p-2 text-xs dark:border-neutral-700"
      onToggle={(event) => {
        if (event.currentTarget.open) void loadSnapshot()
      }}
    >
      <summary className="cursor-pointer select-none">
        {t('capture.conversion.reportLabel')}
      </summary>
      <ul className="mt-2 space-y-1">
        {report.lines.map((line) => (
          <li key={line.kind} className="flex items-baseline gap-2">
            <span className="min-w-4 text-end font-medium tabular-nums">{line.count}</span>
            <span dir="auto">{t(line.template)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-tertiary">
        {t('capture.conversion.counts', {
          source: report.counts.sourceChars ?? 0,
          text: report.counts.textChars ?? 0,
        })}
      </p>
      {snapshot.status === 'failed' ? (
        <div className="mt-1">
          <LocalizedLoadFailure error={snapshot.error} what={t('s6l.snapshot.state')} />
        </div>
      ) : (
        <p className="mt-1 text-tertiary" data-testid="snapshot-line">
          {t(
            snapshotReportKey({
              hasSnapshot,
              daysLeft: snapshot.status === 'kept' ? snapshot.daysLeft : null,
              state: conversion.state as ConversionState,
              settingEnabled: true,
            }),
            { count: snapshot.status === 'kept' ? snapshot.daysLeft : 0 },
          )}
        </p>
      )}

      {hasSnapshot ? (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Button variant="ghost" disabled={busy} onClick={() => void openSource()}>
            {t('s6l.snapshot.openSource')}
          </Button>
          <Button variant="ghost" disabled={busy} onClick={() => void deleteNow()}>
            {t('s6l.snapshot.deleteNow')}
          </Button>
        </div>
      ) : null}

      {source !== null ? (
        <pre
          dir="auto"
          className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap rounded-md bg-neutral-100 p-2 text-11 text-secondary dark:bg-(--hub-panel-2)"
          data-testid="snapshot-source"
        >
          {source}
        </pre>
      ) : null}

      <button
        type="button"
        className="mt-2 underline underline-offset-2 hover:no-underline"
        onClick={() => {
          rememberDismissed(id)
          setDismissed(true)
        }}
      >
        {t('capture.conversion.dismiss')}
      </button>
    </details>
  )
}

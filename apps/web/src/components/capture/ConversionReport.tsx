'use client'

/**
 * CNV-001 and CNV-007 on the inbox row (spec 17.09).
 *
 * A capture that came from a page keeps what the conversion dropped: the badge says how much, and
 * the report lists each kind with its count, most lost first, in plain words. The badge is text and
 * an icon, never colour alone (CNV-001 rule 4). A capture whose conversion dropped nothing shows no
 * badge, and its report is the single line that says the page converted fully (CNV-007 rule 3). A
 * capture the converter marked degraded says parts of the page were not kept, even when it recorded
 * no per-kind loss, because "converted fully" would be false for exactly the pages that matter most.
 *
 * Dismissing hides the report for that item on this device and changes nothing stored (rule 7). The
 * open-source action is offered only when a snapshot was kept; none is kept yet, so the report says
 * so rather than showing a button that cannot work (CNV-008).
 */
import { useEffect, useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import { conversionReport } from '@learning-hub/core/convert/report'
import type { ConversionState, LossList } from '@learning-hub/core/convert/loss'
import { Badge } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'

export interface ItemConversion {
  state: string
  losses: Record<string, number>
  sourceChars: number
  textChars: number
}

const DISMISSED_KEY = 'lh.capture.report.dismissed.v1'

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

function reportOf(conversion: ItemConversion, dismissed: boolean) {
  return conversionReport({
    state: conversion.state as ConversionState,
    losses: conversion.losses as LossList,
    sourceChars: conversion.sourceChars,
    textChars: conversion.textChars,
    // CNV-008: no snapshot column exists yet, so no source was kept for any item.
    hasSnapshot: false,
    dismissed,
  })
}

/** The row badge: the count, in text, with an icon (rule 4). Nothing for a clean conversion. */
export function ConversionBadge({ conversion }: { conversion: ItemConversion | null }) {
  const { t } = useAppTranslator()
  if (conversion === null) return null
  const report = reportOf(conversion, false)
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

  useEffect(() => {
    setDismissed(readDismissed().includes(id))
  }, [id])

  if (conversion === null) return null
  const report = reportOf(conversion, dismissed)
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
            source: report.counts.sourceChars,
            text: report.counts.textChars,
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
          source: report.counts.sourceChars,
          text: report.counts.textChars,
        })}
      </p>
      <p className="mt-1 text-tertiary">{t(report.openSourceTemplate)}</p>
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

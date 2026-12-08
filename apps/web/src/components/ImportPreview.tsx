/**
 * The import preview step (spec 17.70, IRS-003).
 *
 * Before this, choosing a file imported it: one click and a deck existed, so a file that parsed into the
 * wrong shape cost a deck, a hundred wrong cards and an undo. The preview answers what the import would
 * do — how many cards, how many skipped and why, how many repeat, and the first five fronts in the
 * learner's own order — and the Import button waits for that answer (IRS-003 rule 5).
 *
 * Presentational on purpose: the counts and the sample rows come in as props, the two sentences come from
 * `summarizePreview` in the page, and nothing here fetches. That keeps the component testable without a
 * transport and keeps the wording in one place, where the result line reads it too.
 *
 * Two things it deliberately does not do: it never says a deck exists (the tense comes from the caller),
 * and it never hides a refusal behind a count — the reasons are listed when the server sent any, in the
 * same shape the result panel uses.
 */
import React from 'react'
import { MotionSurface } from '@/motion/MotionSurface'
import { Button } from '@/ui'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import type { PreviewSample } from '@learning-hub/core/import/preview'

export interface ImportPreviewProps {
  /** The file the learner picked; shown so it is clear what is being previewed. */
  fileName: string
  /** The deck name the real import would use, including any collision suffix. */
  deckName: string
  /** The preview sentences from `summarizePreview`: headline plus warning, already in the future tense. */
  headline: string
  warning: string | null
  /** The first few cards, in the file's order. */
  samples: PreviewSample[]
  /** Refused cards with their reasons, when the server sent any. */
  rejections?: { index: number; reason: string; codes?: string[]; path?: string }[]
  /** The two buttons' words, translated by the caller. */
  confirmLabel: string
  cancelLabel: string
  /** True while the preview is still loading or the import is running: Import stays disabled. */
  busy?: boolean
  /** True while the real import is running, for the button's own label. */
  importing?: boolean
  onConfirm: () => void
  onCancel: () => void
  className?: string
}

export function ImportPreview({
  fileName,
  deckName,
  headline,
  warning,
  samples,
  rejections,
  confirmLabel,
  cancelLabel,
  busy = false,
  importing = false,
  onConfirm,
  onCancel,
  className,
}: ImportPreviewProps) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  return (
    <MotionSurface id="import.preview" className={className}>
      <section
        className="rounded-2xl border border-neutral-200 bg-white/70 p-4 dark:border-(--hub-border) dark:bg-(--hub-panel)/60"
        aria-label={t('s4.el.preview.aria')}
      >
        <p className="truncate text-xs text-tertiary" title={fileName}>
          {fileName}
        </p>
        <p className="mt-1 text-sm font-medium">{headline}</p>
        <p className="text-sm text-secondary">{t('s4.el.preview.newDeck', { name: deckName })}</p>
        {warning && <p className="mt-1 text-sm text-status-warning-text">{warning}</p>}

        {samples.length > 0 && (
          <div className="mt-3">
            <p className="text-xs font-medium text-tertiary">{t('s4.el.preview.firstCards')}</p>
            <ol className="mt-1 space-y-1">
              {samples.map((sample, i) => (
                <li key={i} className="flex gap-2 text-sm">
                  <span className="shrink-0 tabular-nums text-tertiary">{i + 1}</span>
                  {/* A card with no text (an image occlusion) shows its type rather than a made-up label. */}
                  <span className="min-w-0 break-words text-secondary">
                    {sample.front === ''
                      ? t('s4.el.preview.typeCard', { type: sample.type })
                      : sample.front}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        )}

        {rejections && rejections.length > 0 && (
          <details className="mt-3 text-sm">
            <summary className="cursor-pointer font-medium">
              {t('s4.el.preview.whyRefused')}
            </summary>
            <ol className="mt-1 space-y-1">
              {rejections.map((row) => (
                <li key={`${row.index}-${row.reason}`} className="flex gap-2">
                  <span className="shrink-0 tabular-nums text-tertiary">{row.index}</span>
                  <span className="min-w-0 break-words text-secondary">
                    {/* A refusal that carries issue codes is worded here, in the reader's language.
                        The validator's English sentence stays the fallback for the refusals that
                        carry no code - the JSON path parses elsewhere and reports only its words.
                        An unknown format is named as such: "does not match the format it claims"
                        is untrue when the format itself is the thing the app cannot read. */}
                    {row.codes?.includes('unknown_format')
                      ? t('s4.el.preview.reason.unknownFormat')
                      : row.codes && row.codes.length > 0
                        ? row.path
                          ? t('s4.el.preview.reason.field', { field: row.path })
                          : t('s4.el.preview.reason.whole')
                        : row.reason}
                  </span>
                </li>
              ))}
            </ol>
          </details>
        )}

        <div className="mt-4 flex gap-2">
          {/* Disabled until the preview exists: importing a file whose counts nobody has seen is the
              thing this step is for (IRS-003 rule 5). */}
          <Button onClick={onConfirm} disabled={busy}>
            {importing ? t('s4.el.preview.importing') : confirmLabel}
          </Button>
          <Button variant="ghost" onClick={onCancel} disabled={importing}>
            {cancelLabel}
          </Button>
        </div>
      </section>
    </MotionSurface>
  )
}

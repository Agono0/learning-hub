'use client'

/**
 * The preview step of a deck import (spec 17.70 IRS-003): choose file, check, import. When a deck
 * file is picked the page parks it here instead of importing straight away. The panel asks the
 * server for a dry run (same parser and validation as the real import, nothing written), shows
 * the counts in the future tense, the deck name that will be used and the first few cards, and
 * only then enables Import. A file the server refuses shows its error here, in the preview step,
 * and Import stays disabled. Cancel drops the file; nothing was created either way.
 *
 * Decision: the dry run is one request per picked file, keyed by a unique id the page gives each
 * pick, so choosing the same file twice previews it twice and a stale answer can never be
 * confirmed for a different file.
 */
import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { createTranslator } from '@learning-hub/core'
import type { ImportPreview } from '@learning-hub/core/capture/import-preview'
import { apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { Button, Callout } from '@/ui'

/** A deck file waiting for the person's go-ahead. */
export interface PendingImport {
  /** Unique per pick; keys the preview request. */
  id: number
  kind: 'apkg' | 'txt' | 'json'
  payload: string
  fileName: string
  deckName?: string
}

const GLASS =
  'rounded-2xl border border-neutral-200/60 dark:border-(--hub-border)/60 bg-white/40 dark:bg-(--hub-panel)/40 backdrop-blur-md'

/** The most unsupported note-type names listed in the sentence; the count still covers all. */
const MAX_MODEL_NAMES = 5

export function ImportPreviewPanel({
  pending,
  busy,
  onConfirm,
  onCancel,
}: {
  pending: PendingImport
  /** True while the real import runs, so Import cannot be pressed twice. */
  busy: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useMemo(() => createTranslator(locale), [locale])

  const preview = useQuery({
    queryKey: ['import-preview', pending.id],
    retry: false,
    staleTime: Infinity,
    gcTime: 0,
    queryFn: () =>
      apiSend<ImportPreview | { ok?: false; error?: string }>('/api/import', 'POST', {
        kind: pending.kind,
        payload: pending.payload,
        deckName: pending.deckName,
        dryRun: true,
      }),
  })

  const data = preview.data && 'dryRun' in preview.data ? preview.data : null
  // A 200 with ok:false, or a thrown API error, both land here as the refusal text.
  const refusal =
    preview.isError || (preview.data && !data)
      ? preview.error instanceof Error && preview.error.message
        ? preview.error.message
        : ((preview.data as { error?: string } | undefined)?.error ??
          t('l6.importPreview.errorGeneric'))
      : null

  const models = data?.skippedModels ?? []

  return (
    <section
      dir={dir}
      aria-label={t('l6.importPreview.title')}
      data-testid="import-preview"
      className={`space-y-3 p-4 text-sm ${GLASS}`}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-semibold text-strong">{t('l6.importPreview.title')}</h3>
        <span className="text-tertiary">
          {t('l6.importPreview.file', { name: pending.fileName })}
        </span>
      </div>

      {preview.isLoading && (
        <p role="status" className="text-tertiary">
          {t('l6.importPreview.loading')}
        </p>
      )}

      {refusal && (
        <Callout tone="danger" title={t('l6.importPreview.errorTitle')}>
          {refusal}
        </Callout>
      )}

      {data && (
        <div className="space-y-2">
          <p className="font-medium">{t('l6.importPreview.willImport', { n: data.wouldImport })}</p>
          {data.wouldReject > 0 && (
            <p className="text-secondary">
              {t('l6.importPreview.willReject', { n: data.wouldReject })}
            </p>
          )}
          {models.length > 0 && (
            <p className="text-secondary">
              {t('l6.importPreview.willSkipModels', {
                n: models.length,
                names:
                  models.slice(0, MAX_MODEL_NAMES).join(', ') +
                  (models.length > MAX_MODEL_NAMES ? ', …' : ''),
              })}
            </p>
          )}
          <p className="text-secondary">{t('l6.importPreview.newDeck', { name: data.deckName })}</p>
          {data.samples.length > 0 ? (
            <div>
              <p className="mb-1 text-xs font-medium uppercase tracking-wide text-tertiary">
                {t('l6.importPreview.samples')}
              </p>
              <ul className="space-y-1" data-testid="import-preview-samples">
                {data.samples.map((s, i) => (
                  <li
                    key={i}
                    className="truncate rounded-xl border border-neutral-200/60 bg-white/50 px-3 py-1.5 dark:border-(--hub-border)/60 dark:bg-(--hub-panel)/50"
                  >
                    {s.text}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="text-tertiary">{t('l6.importPreview.noSamples')}</p>
          )}
        </div>
      )}

      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="secondary" type="button" onClick={onCancel} disabled={busy}>
          {t('l6.importPreview.cancel')}
        </Button>
        <Button
          variant="primary"
          type="button"
          onClick={onConfirm}
          disabled={!data || data.wouldImport === 0 || busy}
        >
          {t('l6.importPreview.confirm')}
        </Button>
      </div>
    </section>
  )
}

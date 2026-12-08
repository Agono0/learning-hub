'use client'

/**
 * The report sheet on a shared card (spec 10.108 RCE-001, RCE-002).
 *
 * One channel back upstream and nothing more: four reasons, an optional line, and a purpose sentence
 * that says it is errata rather than a conversation. When the publisher has said they do not read
 * reports, the sheet says so before the subscriber types, because an unmonitored queue presented as
 * a promise is the status lie this spec refuses.
 */
import { useState } from 'react'
import { Button, Callout, Panel, TextArea } from '@/ui'
import { shareAction } from './api'
import { useAppTranslator } from '@/lib/use-app-translator'
import './share-lane-catalogs'

const KINDS = ['typo', 'wrongAnswer', 'unclear', 'other'] as const
type Kind = (typeof KINDS)[number]

export interface CardReportSheetProps {
  channelId: string
  sourceKey: string
  /**
   * True when the channel's manifest says the publisher does not read reports. The notice is shown
   * for that case only: an unmonitored queue presented as a promise is the status lie this spec
   * refuses, and a monitored channel warned about as unread is the same lie the other way round.
   */
  reportsNotMonitored: boolean
  onClose?: () => void
  onFiled?: () => void
}

export function CardReportSheet({
  channelId,
  sourceKey,
  reportsNotMonitored,
  onClose,
  onFiled,
}: CardReportSheetProps) {
  const t = useAppTranslator().t
  const [kind, setKind] = useState<Kind>('typo')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<'sent' | 'rateLimited' | 'failed' | null>(null)

  const submit = async () => {
    setBusy(true)
    setMessage(null)
    try {
      const result = await shareAction<{ ok: boolean; error?: string }>({
        action: 'report-file',
        channelId,
        sourceKey,
        kind,
        ...(note.trim() === '' ? {} : { note: note.trim() }),
      })
      if (result.ok) {
        setMessage('sent')
        onFiled?.()
      } else {
        setMessage(result.error?.includes('too many') ? 'rateLimited' : 'failed')
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <Panel className="space-y-3" data-testid="card-report-sheet">
      <h2 className="text-base font-medium">{t('l11b.report.title')}</h2>
      <p className="text-sm text-secondary">{t('l11b.report.purpose')}</p>
      {reportsNotMonitored && <Callout tone="warning">{t('l11b.report.notMonitored')}</Callout>}

      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t('l11b.report.title')}>
        {KINDS.map((option) => (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={kind === option}
            onClick={() => setKind(option)}
            className={
              kind === option
                ? 'rounded border border-neutral-300 dark:border-(--hub-border-strong) px-2 py-1 text-sm'
                : 'rounded border px-2 py-1 text-sm'
            }
          >
            {t(`l11b.report.kind.${option}`)}
          </button>
        ))}
      </div>

      <TextArea
        value={note}
        onChange={(event) => setNote(event.target.value)}
        maxLength={280}
        placeholder={
          kind === 'other' ? t('l11b.report.note.other') : t('l11b.report.note.optional')
        }
        label={t('l11b.report.note.optional')}
      />

      {message === 'sent' && (
        <p className="text-sm text-status-success-text">{t('l11b.report.sent')}</p>
      )}
      {message === 'rateLimited' && (
        <p className="text-sm text-status-warning-text">{t('l11b.report.rateLimited')}</p>
      )}
      {message === 'failed' && (
        <p role="alert" className="text-sm text-danger-text">
          {t('l11b.report.failed')}
        </p>
      )}

      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose} disabled={busy}>
          {t('l11b.report.cancel')}
        </Button>
        <Button onClick={submit} disabled={busy || (kind === 'other' && note.trim() === '')}>
          {t('l11b.report.submit')}
        </Button>
      </div>
    </Panel>
  )
}

'use client'

/**
 * Voice and audio (spec 17.05, VOX-003; CAP-32).
 *
 * The section shows what the device's voice notes take, lets one note lose its audio and keep its
 * transcript, and holds the retention choice: off until someone picks 30, 90 or 365 days. The pass
 * that choice drives runs here, on this device, because the audio never leaves it, and it leaves a
 * monthly summary instead of deleting quietly. Audio in the trash keeps counting until the trash is
 * emptied, which the section says rather than quietly dropping it from the total.
 */
import { useCallback, useEffect, useState } from 'react'
import type { Translator } from '@learning-hub/core/i18n'
import {
  RETENTION_CHOICES,
  parseRetention,
  retentionLabelKey,
  type RetentionChoice,
} from '@learning-hub/core/capture/audio-retention'
import { Button } from '@/ui/Button'
import { Panel } from '@/ui/Panel'
import {
  audioUsageNow,
  deleteAudioFor,
  lastRetentionSummary,
  listAudio,
  runRetentionPass,
  type LedgerEntry,
  type RetentionSummary,
} from './audio-ledger'
import { useCaptureSettings } from './store'

export function AudioSection({
  t,
  size,
}: {
  t: Translator['t']
  /** Writes a byte count in the app's digits and unit. */
  size: (bytes: number) => string
}) {
  const { settings, save } = useCaptureSettings()
  const [entries, setEntries] = useState<LedgerEntry[]>([])
  const [summary, setSummary] = useState<RetentionSummary | null>(null)
  const [note, setNote] = useState<string | null>(null)

  const refresh = useCallback(() => {
    setEntries(listAudio())
    setSummary(lastRetentionSummary())
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  useEffect(() => {
    if (settings.retention === null) return
    const result = runRetentionPass(settings.retention)
    if (result.deleted === 0) return
    refresh()
    setNote(
      t('capture.settings.audio.summary', { count: result.deleted, size: size(result.bytes) }),
    )
  }, [settings.retention, refresh, size, t])

  const usage = audioUsageNow()
  const held = entries.filter((entry) => entry.audioHeld)
  const choice: RetentionChoice = parseRetention(settings.retention)

  return (
    <Panel title={t('capture.settings.row.audio.label')}>
      <div data-testid="capture-audio-section" className="flex flex-col gap-3">
        {held.length === 0 ? (
          <p className="text-sm opacity-70">{t('capture.settings.audio.empty')}</p>
        ) : (
          <p className="text-sm">
            {t('capture.settings.audio.total', {
              size: size(usage.totalBytes),
              count: held.length,
            })}
          </p>
        )}

        {entries.length > 0 && (
          <ul className="flex flex-col gap-2">
            {entries.map((entry) => (
              <li key={entry.id} className="flex flex-wrap items-center gap-2 text-sm">
                <span dir="ltr">{new Date(entry.recordedAt).toISOString().slice(0, 10)}</span>
                <span>{size(entry.byteSize)}</span>
                {entry.audioHeld ? (
                  <Button
                    variant="ghost"
                    onClick={() => {
                      if (!deleteAudioFor(entry.id)) return
                      refresh()
                      setNote(t('capture.settings.audio.deleted'))
                    }}
                  >
                    {t('capture.settings.audio.delete')}
                  </Button>
                ) : (
                  <span className="opacity-70">{t('capture.settings.audio.transcriptOnly')}</span>
                )}
              </li>
            ))}
          </ul>
        )}

        <label className="flex flex-wrap items-center gap-2 text-sm">
          {t('capture.settings.audio.retention')}
          <select
            aria-label={t('capture.settings.audio.retention')}
            value={choice === null ? 'off' : String(choice)}
            onChange={(event) => {
              const next = parseRetention(event.target.value)
              save({ retention: next })
              setNote(null)
            }}
            className="max-w-full rounded border px-2 py-1 [@media(pointer:coarse)]:min-h-11"
          >
            <option value="off">{t(retentionLabelKey(null))}</option>
            {RETENTION_CHOICES.map((days) => (
              <option key={days} value={String(days)}>
                {t(retentionLabelKey(days))}
              </option>
            ))}
          </select>
        </label>
        <p className="text-sm opacity-70">{t('capture.settings.audio.retentionHint')}</p>
        {summary !== null && (
          <p role="status" className="text-sm">
            {t('capture.settings.audio.summary', {
              count: summary.count,
              size: size(summary.bytes),
            })}
          </p>
        )}
        {entries.some((entry) => entry.inTrash) && (
          <p className="text-sm opacity-70">{t('capture.settings.audio.trashNote')}</p>
        )}
        {note !== null && (
          <p role="status" className="text-sm">
            {note}
          </p>
        )}
      </div>
    </Panel>
  )
}

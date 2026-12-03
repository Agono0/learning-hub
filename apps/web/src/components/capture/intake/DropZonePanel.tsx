'use client'

/**
 * Drop anything on `/ingest` (spec 17.03, SHR-005).
 *
 * A drop arrives before the page can send it more often than it sounds: the person drags a file
 * while the previous save is still in flight. So a drop is routed first (`routeDrop` decides what it
 * is and refuses an unsupported one with a named reason), then held in a queue of at most twenty
 * while the page is busy, and sent when it is free. A payload that waits more than a minute is
 * dropped with a count rather than sent late into a screen that moved on.
 */
import { useCallback, useMemo, useRef, useState, type DragEvent } from 'react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  DROP_MAX_FILES,
  drainDrops,
  queueDrop,
  routeDrop,
  type DropPayload,
  type DropQueueEntry,
} from '@learning-hub/core/capture/drop-target'
import { apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { Callout } from '@/ui'

const REFUSAL_KEY: Record<string, string> = {
  'too-many-files': 'capture.drop.refused.too-many-files',
  empty: 'capture.drop.refused.empty',
  unsupported: 'capture.drop.refused.unsupported',
}

function payloadOf(transfer: DataTransfer): DropPayload {
  const files = Array.from(transfer.files).map((file) => file.name)
  if (files.length > 0) return { kind: 'files', files }
  const text = transfer.getData('text/plain').trim()
  if (/^https?:\/\/\S+$/i.test(text)) return { kind: 'url', url: text }
  return { kind: 'text', text }
}

export function DropZonePanel({ onCaptured }: { onCaptured?: () => void }) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useMemo(() => createTranslator(locale), [locale])

  const [over, setOver] = useState(false)
  const [queued, setQueued] = useState<DropQueueEntry[]>([])
  const [refusal, setRefusal] = useState<string | null>(null)
  const [expired, setExpired] = useState(0)
  const [saved, setSaved] = useState(0)
  const busy = useRef(false)

  const send = useCallback(
    async (payload: DropPayload) => {
      const outcome = routeDrop(payload)
      if (outcome.kind === 'refuse') {
        setRefusal(t(REFUSAL_KEY[outcome.reason] ?? 'capture.drop.refused.unsupported'))
        return
      }
      busy.current = true
      try {
        if (outcome.itemKind === 'file') {
          // A dropped file is named, not uploaded: the capture route takes text, and a file body
          // would need an upload path this build does not have.
          await apiSend('/api/hud/capture', 'POST', { text: outcome.body })
        } else {
          await apiSend('/api/hud/capture', 'POST', {
            text: outcome.body,
            ...(outcome.itemKind === 'link' ? { sourceUrl: outcome.body } : {}),
          })
        }
        setSaved((n) => n + 1)
        onCaptured?.()
      } catch {
        setRefusal(t('capture.quick.failed'))
      } finally {
        busy.current = false
      }
    },
    [onCaptured, t],
  )

  const drain = useCallback(async () => {
    const { send: ready, dropped } = drainDrops(queued, Date.now())
    if (dropped > 0) setExpired(dropped)
    setQueued([])
    for (const payload of ready) await send(payload)
  }, [queued, send])

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setOver(false)
    setRefusal(null)
    const payload = payloadOf(event.dataTransfer)
    if (busy.current) {
      const held = queueDrop(queued, payload, Date.now())
      setQueued(held.queue)
      return
    }
    void send(payload)
  }

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={onDrop}
      className={`rounded-[18px] border-2 border-dashed p-4 text-center text-sm transition-colors ${
        over ? 'border-indigo-400 bg-indigo-400/10' : 'border-black/10 dark:border-white/15'
      }`}
    >
      <p className="font-medium">{t('capture.drop.heading')}</p>
      <p className="opacity-70">{t('capture.drop.hint', { max: DROP_MAX_FILES })}</p>

      {queued.length > 0 && (
        <div className="mt-2 space-y-1">
          <Callout tone="neutral">{t('capture.drop.queued', { count: queued.length })}</Callout>
          <button type="button" className="btn btn-ghost" onClick={() => void drain()}>
            {t('capture.drop.sendNow')}
          </button>
        </div>
      )}
      {expired > 0 && <p className="mt-2 text-xs opacity-80">{t('capture.drop.expired')}</p>}
      {refusal !== null && (
        <div className="mt-2">
          <Callout tone="danger">{refusal}</Callout>
        </div>
      )}
      {saved > 0 && <p className="mt-2 text-xs opacity-70">{t('capture.quick.saved')}</p>}
    </div>
  )
}

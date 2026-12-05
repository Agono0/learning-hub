'use client'

/**
 * The audio tab on `/ingest` (spec 17.05, VOX-004).
 *
 * A recording shared from another app or made on a watch arrives as a file. The panel answers the
 * one question that decides whether it can be kept at all, before anything is saved: is this a
 * format we take, and is it under the limit. A refused file names the limit rather than failing
 * quietly, and an accepted one says the format it is converted to.
 *
 * The recording itself is not uploaded by this build: the capture route takes text, so the item is
 * created with the file named and the audio kept on the device. Saying that here is better than an
 * upload bar that ends in nothing.
 */
import { useState } from 'react'

import {
  AUDIO_SHARE_MAX_BYTES,
  AUDIO_SHARE_TYPES,
  acceptSharedAudio,
} from '@learning-hub/core/capture/audio-share'
import { apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { Button, Callout, Panel } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../capture-lane-catalogs'

export function AudioSharePanel({ onCaptured }: { onCaptured?: () => void }) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [file, setFile] = useState<File | null>(null)
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle')

  const decision = file === null ? null : acceptSharedAudio(file.type, file.size)

  const save = async () => {
    if (file === null || decision === null || !decision.accepted) return
    setStatus('saving')
    try {
      await apiSend('/api/hud/capture', 'POST', {
        text: `${t('capture.audio.named')}: ${file.name}`,
        sourceTitle: file.name,
      })
      setFile(null)
      setStatus('saved')
      onCaptured?.()
    } catch {
      setStatus('failed')
    }
  }

  return (
    <Panel title={t('capture.audio.heading')}>
      <div className="space-y-3">
        <p className="text-sm opacity-80">
          {t('capture.audio.hint', { types: AUDIO_SHARE_TYPES.join(', ') })}
        </p>
        <input
          type="file"
          accept="audio/*"
          className="block w-full text-sm"
          onChange={(e) => {
            setFile(e.target.files?.[0] ?? null)
            setStatus('idle')
          }}
        />
        {file !== null && decision !== null && (
          <div className="space-y-2 text-sm">
            <p className="opacity-80">
              {file.name} · {Math.round(file.size / 1024)} KB
            </p>
            {decision.accepted ? (
              <Callout tone="success">
                {t('capture.audio.accepted', { format: decision.convertsTo ?? '' })}
              </Callout>
            ) : (
              <Callout tone="danger">
                {decision.reason === 'too-large'
                  ? t('capture.audio.tooLarge', {
                      limit: Math.round(AUDIO_SHARE_MAX_BYTES / (1024 * 1024)),
                    })
                  : t('capture.audio.unsupported')}
              </Callout>
            )}
          </div>
        )}
        <div className="flex items-center gap-2">
          <Button
            loading={status === 'saving'}
            disabled={decision === null || !decision.accepted}
            onClick={() => void save()}
          >
            {t('capture.audio.save')}
          </Button>
          {status === 'saved' && (
            <span className="text-sm opacity-80">{t('capture.quick.saved')}</span>
          )}
          {status === 'failed' && (
            <span role="alert" className="text-sm text-danger-text">
              {t('capture.quick.failed')}
            </span>
          )}
        </div>
        <p className="text-xs opacity-60">{t('capture.audio.keptOnDevice')}</p>
      </div>
    </Panel>
  )
}

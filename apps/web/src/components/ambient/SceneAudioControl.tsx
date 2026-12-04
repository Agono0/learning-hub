'use client'

/**
 * Scene audio control (AMB-104, AMB-2000): the ONLY way scene audio starts.
 *
 * A scene opened by a deep link shows the play button and stays silent
 * until a tap (rule 1). The control owns an AudioSession wired to the real
 * browser surface: the shared AudioContext, visibilitychange, and the
 * context's statechange for interruptions (calls, other apps, lock screen).
 * After two failed resumes the session reports 'blocked' and this control
 * shows the resume banner instead of retrying (rule 7).
 */

import { useEffect, useRef, useState } from 'react'
import { Pause, Play, Volume2 } from 'lucide-react'
import type { MixerState } from '@learning-hub/core'
import { AudioSession, type AudioSessionStatus } from '@/lib/audio-session'
import { ambientEngine } from '@/lib/ambient-engine'
import { getSharedAudioContext } from '@/lib/audio-graph'
import { readStoredSetting, useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'

export function SceneAudioControl({ mixer }: { mixer: MixerState }) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [status, setStatus] = useState<AudioSessionStatus>('idle')
  const sessionRef = useRef<AudioSession | null>(null)
  const mixerRef = useRef(mixer)
  mixerRef.current = mixer

  useEffect(() => {
    // Interruption wiring: the shared context only exists after the first
    // gesture, so the statechange listener attaches lazily on first resume.
    // Suspensions the session asks for itself are suppressed here so the
    // session only ever hears about EXTERNAL interruptions.
    let ctxWatched = false
    let suppressOwnSuspend = false
    let interruptionCb: () => void = () => {}

    const session = new AudioSession({
      resumeContext: async () => {
        const ctx = await getSharedAudioContext()
        if (!ctxWatched) {
          ctxWatched = true
          ctx.addEventListener('statechange', () => {
            if (ctx.state !== 'suspended') return
            if (suppressOwnSuspend) {
              suppressOwnSuspend = false
              return
            }
            interruptionCb()
          })
        }
        if (ctx.state === 'suspended') await ctx.resume()
      },
      suspendContext: async () => {
        suppressOwnSuspend = true
        const ctx = await getSharedAudioContext()
        await ctx.suspend()
      },
      applyMixer: (state, fadeMs) =>
        ambientEngine.applyMixer(state, fadeMs ? { fadeMs } : undefined),
      onVisibilityChange: (listener) => {
        const handler = () => listener(document.hidden)
        document.addEventListener('visibilitychange', handler)
        return () => document.removeEventListener('visibilitychange', handler)
      },
      onInterruption: (listener) => {
        interruptionCb = listener
        return () => {
          interruptionCb = () => {}
        }
      },
      isBackgroundAudioEnabled: () => readStoredSetting<boolean>('ambient.background-audio'),
      onStatusChange: setStatus,
    })
    sessionRef.current = session
    return () => {
      session.dispose()
      sessionRef.current = null
    }
  }, [])

  // Scene switched while audio plays: the switch tap is a gesture, so the
  // session may start the new scene's mixer immediately.
  useEffect(() => {
    if (status === 'playing') void sessionRef.current?.startFromGesture(mixer)
    // deps pinned to the mixer object: status changes must not restart audio
  }, [mixer])

  const start = () => void sessionRef.current?.startFromGesture(mixerRef.current)
  const pause = () => void sessionRef.current?.pause()
  const resume = () => void sessionRef.current?.resumeFromGesture()

  return (
    <>
      {status === 'blocked' && (
        <div
          role="status"
          className="absolute inset-x-4 top-24 mx-auto flex max-w-md items-center justify-between gap-3 rounded-xl bg-black/[0.04] dark:bg-black/60 px-4 py-2.5 text-sm text-white backdrop-blur"
        >
          <span>{t('audio.session.resumeBanner')}</span>
          <button
            type="button"
            onClick={resume}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-black/[0.08] dark:bg-white/15 px-3 py-1.5 text-xs font-medium hover:bg-black/[0.08] dark:hover:bg-white/25"
          >
            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
            {t('audio.session.resume')}
          </button>
        </div>
      )}

      {status === 'playing' ? (
        <button
          type="button"
          onClick={pause}
          aria-label={t('audio.session.pause')}
          className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-black/[0.04] dark:bg-black/50 text-white/90 backdrop-blur hover:bg-black/[0.04] dark:hover:bg-black/70"
        >
          <Pause className="h-5 w-5" aria-hidden="true" />
        </button>
      ) : (
        <button
          type="button"
          onClick={status === 'paused' || status === 'blocked' ? resume : start}
          aria-label={t('audio.session.play')}
          className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-black/[0.04] dark:bg-black/50 text-white/90 backdrop-blur hover:bg-black/[0.04] dark:hover:bg-black/70"
        >
          <Play className="h-5 w-5" aria-hidden="true" />
        </button>
      )}
    </>
  )
}

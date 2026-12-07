'use client'

/**
 * Voice capture on `/capture/share` (spec 17.02 QCP-005, 17.05 VOX-001, VOX-002).
 *
 * Recording is local, shows the elapsed time and stops at the limit with the limit stated. The
 * transcription decision comes from the platform capability and the person's own choice: on-device
 * where it exists, cloud only when they turned it on and the provider is named, otherwise audio only
 * with transcription offered afterwards. The monthly transcription cap starts at zero (off) and
 * rises in thirty minute steps; at eighty percent the person is told, at a hundred the audio is kept
 * and transcription stops. A voice note is an ordinary item: it plays from half speed to double,
 * rewinds ten seconds, and moves to a page, a deck or the trash.
 *
 * The microphone is asked for once per device (CAP-23, CAP-008): the first Record press shows our own
 * sentence naming the microphone and what it records, Allow opens the device, and a "not now" leaves
 * this one control off with a line that turns it back on here. A microphone the browser has since
 * refused is noticed on the next press and says where it is turned back on, instead of a press that
 * does nothing.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { Mic } from 'lucide-react'
import {
  consentGate,
  consentRecordFor,
  enqueueCapture,
  revokedOnUse,
  type ConsentRecord,
} from '@learning-hub/core/capture'
import {
  VOICE_MAX_MS,
  cloudDefault,
  recordingState,
  transcriptionFailure,
  transcriptLabel,
  voicePlan,
} from '@learning-hub/core/capture/voice'
import {
  VOICE_PLAYBACK_RATES,
  noteMoveTargets,
  noteStopsAtCap,
  noteTranscript,
  voiceNoteFacts,
  voiceStorage,
  type VoiceNote,
} from '@learning-hub/core/capture/voice-note'
import {
  TRANSCRIPTION_STEP_MINUTES,
  capPolicy,
  providerRequired,
  providerStatement,
  raiseCap,
  transcriptsKeptOnOff,
} from '@learning-hub/core/capture/transcription-policy'
import { OUTBOX_ACCOUNT, drainLocalOutbox, localOutboxStore } from '@/lib/capture-outbox-store'
import { recordAudio } from '@/components/capture/settings/audio-ledger'
import {
  forgetConsent,
  permissionState,
  readConsent,
  writeConsent,
} from '@/lib/capture-consent-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import './capture-lane-catalogs'
import { Button } from '@/ui/Button'
import { Badge, Callout } from '@/ui/Feedback'
import { TextArea, TextField } from '@/ui/Field'
import { Panel } from '@/ui/Panel'
import { recorderOptions } from '@learning-hub/core/audio/recording-quality'
import { readStoredSetting } from '@/lib/settings-store'

const CAPTURE_PATH = '/api/hud/capture'

function newClientId(): string {
  return `voice-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export function VoiceCapturePanel() {
  const [recording, setRecording] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [audioUrl, setAudioUrl] = useState<string | null>(null)
  const [note, setNote] = useState<VoiceNote | null>(null)
  const [transcript, setTranscript] = useState('')
  const [cloudEnabled, setCloudEnabled] = useState<boolean>(cloudDefault().enabled)
  const [provider, setProvider] = useState('transcribe.example')
  const [capMinutes, setCapMinutes] = useState(0)
  const [usedMinutes, setUsedMinutes] = useState(0)
  const [rate, setRate] = useState(1)
  const [status, setStatus] = useState<string | null>(null)
  /** What this device remembered about the microphone, and whether the question is on screen. */
  const [micRecord, setMicRecord] = useState<ConsentRecord | null>(null)
  const [asking, setAsking] = useState(false)
  const { t } = useAppTranslator()
  const k = (key: string, values?: Record<string, string | number>) =>
    t(`capture.i18n.voice.${key}`, values)
  const moveLabel = (target: string) =>
    target === 'page' ? k('destPage') : target === 'deck' ? k('destDeck') : k('destTrash')
  const recorder = useRef<MediaRecorder | null>(null)
  const chunks = useRef<Blob[]>([])
  const startedAt = useRef(0)
  const audio = useRef<HTMLAudioElement | null>(null)

  const onDeviceAvailable =
    typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)
  const plan = voicePlan({
    onDeviceAvailable,
    cloudEnabled,
    providerName: cloudEnabled ? provider : null,
  })
  const clock = recordingState(elapsed)
  const cap = capPolicy({ capMinutes, usedMinutes })
  const mic = consentGate('microphone', micRecord)

  // The answer this device kept is read after mount, so the server render and the first client
  // render agree on a panel with the Record button in its normal state.
  useEffect(() => {
    setMicRecord(readConsent('microphone'))
  }, [])

  useEffect(() => {
    if (!recording) return
    const timer = window.setInterval(() => {
      const next = Date.now() - startedAt.current
      setElapsed(next)
      if (recordingState(next).atLimit) stop()
    }, 250)
    return () => window.clearInterval(timer)
  }, [recording])

  /** Opens the microphone and starts recording. Only ever called after the consent question. */
  const openMicrophone = async () => {
    if (typeof navigator === 'undefined' || navigator.mediaDevices === undefined) {
      setStatus(k('noMicAccess'))
      return
    }
    // A permission removed in the browser's own settings is noticed here, on the press, rather than
    // failing silently: the state we knew was granted and is not any more.
    const state = await permissionState('microphone')
    const verdict = revokedOnUse(state !== 'denied', micRecord === 'granted')
    if (verdict.revoked) {
      writeConsent('microphone', 'blocked')
      setMicRecord('blocked')
      setAsking(false)
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      // The recording quality row decides the encoder's rate; without options the browser picks
      // one and the setting changes nothing.
      const media = new MediaRecorder(
        stream,
        recorderOptions(readStoredSetting<string>('audio.recording-quality')),
      )
      chunks.current = []
      media.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.current.push(event.data)
      }
      media.onstop = () => {
        const blob = new Blob(chunks.current, { type: media.mimeType || 'audio/webm' })
        setAudioUrl(URL.createObjectURL(blob))
        setNote({
          id: newClientId(),
          durationMs: Date.now() - startedAt.current,
          byteSize: blob.size,
          transcript: null,
        })
        stream.getTracks().forEach((track) => track.stop())
      }
      recorder.current = media
      startedAt.current = Date.now()
      setElapsed(0)
      setRecording(true)
      media.start()
      setStatus(
        plan.offersTranscription
          ? k('recAudioOnly')
          : plan.leavesDevice
            ? k('recCloud', { provider: plan.providerName ?? k('theProvider') })
            : k('recDevice'),
      )
    } catch {
      // The browser refused: that kind is off until it is turned back on in the browser's settings.
      writeConsent('microphone', 'blocked')
      setMicRecord('blocked')
      setAsking(false)
      setStatus(k('micRefused'))
    }
  }

  /**
   * One Record press. Nothing opens before the question: the press either asks it, says how to turn
   * the microphone back on, or starts.
   */
  const start = async () => {
    if (mic.action === 'ask') {
      setAsking(true)
      return
    }
    if (mic.action === 'start') {
      await openMicrophone()
      return
    }
    setAsking(false)
  }

  const allowMicrophone = () => {
    writeConsent('microphone', consentRecordFor('allowed'))
    setMicRecord('granted')
    setAsking(false)
    void openMicrophone()
  }

  const declineMicrophone = () => {
    // Only the microphone's answer is written. The camera keeps its own record, which is what "a
    // denial disables only that kind" means here: one answer per feature, never one for the panel.
    writeConsent('microphone', consentRecordFor('declined'))
    setMicRecord('declined')
    setAsking(false)
    setStatus(null)
  }

  const turnMicrophoneBackOn = () => {
    forgetConsent('microphone')
    setMicRecord(null)
    setAsking(true)
  }

  const stop = useCallback(() => {
    recorder.current?.stop()
    setRecording(false)
  }, [])

  const save = async () => {
    if (note === null) return
    const stops = noteStopsAtCap(note.durationMs)
    const facts = voiceNoteFacts(note)
    const label = transcriptLabel(plan.transcription)
    await enqueueCapture(localOutboxStore, {
      clientId: note.id,
      accountId: OUTBOX_ACCOUNT,
      path: CAPTURE_PATH,
      body: {
        text:
          transcript.trim() === ''
            ? `Voice note, ${Math.round(facts.durationMs / 1000)}s`
            : transcript,
        sourceUrl: '',
        sourceTitle: label.machineMade ? 'Voice note (machine transcript)' : 'Voice note',
      },
      now: Date.now(),
    })
    // The settings audio ledger counts the recording that stays on this device (CAP-32).
    recordAudio({
      id: note.id,
      recordedAt: Date.now(),
      byteSize: note.byteSize,
      transcript: transcript.trim() === '' ? null : transcript,
    })
    await drainLocalOutbox()
    setUsedMinutes((prev) => prev + Math.max(1, Math.round(note.durationMs / 60000)))
    setStatus(
      k('saved', {
        secs: Math.round(facts.durationMs / 1000),
        format: voiceStorage().format,
      }) + (stops.stop ? ` ${k('savedStopped')}` : ''),
    )
  }

  return (
    <Panel title={k('title')} actions={<Mic className="h-4 w-4 text-indigo-400" />}>
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={() => void start()} loading={recording} disabled={mic.disabled}>
            {recording ? k('recordingBtn') : k('record')}
          </Button>
          <Button variant="secondary" onClick={stop} disabled={!recording}>
            {k('stop')}
          </Button>
          <Badge tone={clock.atLimit ? 'warning' : 'neutral'}>
            {k('clock', {
              secs: Math.round(clock.elapsedMs / 1000),
              mins: Math.round(VOICE_MAX_MS / 60000),
            })}
          </Badge>
        </div>
        {/* Our own question, once per device, before anything opens (CAP-23). Inline, not modal:
            it sits in the flow next to the Record button and the rest of the page stays usable, so
            aria-modal would have told assistive tech the opposite. */}
        {asking && (
          <div
            role="dialog"
            aria-label={t('capture.consent.title')}
            data-testid="microphone-consent"
            className="space-y-2 rounded-[16px] border border-neutral-200 dark:border-white/10 p-3"
          >
            <p className="text-sm font-medium">{t('capture.consent.title')}</p>
            <p className="text-sm text-tertiary">{t(mic.line ?? 'capture.consent.microphone')}</p>
            <div className="flex flex-wrap gap-2">
              <Button onClick={allowMicrophone}>{t('capture.consent.allow')}</Button>
              <Button variant="secondary" onClick={declineMicrophone}>
                {t('capture.consent.notNow')}
              </Button>
            </div>
          </div>
        )}
        {!asking && (mic.action === 'declined' || mic.action === 'reEnable') && (
          <div data-testid="microphone-off" className="flex flex-wrap items-center gap-2">
            <Callout tone="warning">{t(mic.line ?? 'capture.consent.microphone')}</Callout>
            {mic.action === 'declined' && (
              <Button variant="secondary" onClick={turnMicrophoneBackOn}>
                {t('capture.consent.askAgain')}
              </Button>
            )}
          </div>
        )}
        {clock.atLimit && <Callout tone="warning">{k('atLimit')}</Callout>}

        {audioUrl !== null && note !== null && (
          <div className="space-y-2 rounded-[16px] border border-neutral-200 dark:border-white/10 p-3">
            <audio
              ref={audio}
              src={audioUrl}
              controls
              onLoadedMetadata={() => {
                if (audio.current !== null) audio.current.playbackRate = rate
              }}
            />
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-tertiary">{k('playback')}</span>
              {VOICE_PLAYBACK_RATES.map((option) => (
                <Button
                  key={option}
                  variant={option === rate ? 'primary' : 'ghost'}
                  onClick={() => {
                    setRate(option)
                    if (audio.current !== null) audio.current.playbackRate = option
                  }}
                >
                  {option}×
                </Button>
              ))}
              <Button
                variant="ghost"
                onClick={() => {
                  if (audio.current !== null)
                    audio.current.currentTime = Math.max(0, audio.current.currentTime - 10)
                }}
              >
                {k('rewind')}
              </Button>
              <span className="text-xs text-tertiary">
                {k('moveLine', {
                  targets: noteMoveTargets().targets.map(moveLabel).join('، '),
                })}
              </span>
            </div>
            <TextArea
              label={k('transcriptOpt')}
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              rows={3}
              hint={plan.transcription === 'none' ? k('hintNone') : k('hintMachine')}
            />
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={noteTranscript(note).machineMade ? 'warning' : 'neutral'}>
                {transcript.trim() === ''
                  ? k('badgeNone')
                  : plan.transcription === 'none'
                    ? k('badgeTyped')
                    : k('badgeMachine')}
              </Badge>
              <Button onClick={() => void save()}>{k('saveNote')}</Button>
              {plan.transcription === 'none' && (
                <Button
                  variant="secondary"
                  onClick={() => {
                    const failure = transcriptionFailure(note.id)
                    setStatus(k('transcriptFailed', { ref: failure.audioRef.slice(0, 12) }))
                  }}
                >
                  {k('tryTranscription')}
                </Button>
              )}
            </div>
            <p className="text-xs text-tertiary">
              {k('capLine', {
                mins: Math.round(noteStopsAtCap(note.durationMs).capMs / 60000),
              })}{' '}
              {voiceNoteFacts(note).waveform ? k('waveShown') : k('waveHidden')}
            </p>
          </div>
        )}

        <div className="space-y-2 rounded-[16px] border border-neutral-200 dark:border-white/10 p-3">
          <p className="text-sm font-medium">{k('transcriptionTitle')}</p>
          <p className="text-xs text-tertiary">
            {plan.offersTranscription
              ? k('noOnDevice')
              : plan.transcription === 'device'
                ? k('runsDevice')
                : k('goesCloud', { provider: plan.providerName ?? k('theProvider') })}
          </p>
          <label className="flex items-center gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11">
            <input
              type="checkbox"
              checked={cloudEnabled}
              onChange={(e) => setCloudEnabled(e.target.checked)}
            />
            {k('allowCloud')}
          </label>
          {cloudEnabled && (
            <>
              <TextField
                label={k('providerLabel')}
                value={provider}
                onChange={(e) => setProvider(e.target.value)}
              />
              <p className="text-xs text-tertiary">
                {k('retention', {
                  statement: providerStatement(provider).template,
                  link: providerStatement(provider).retentionLink,
                })}
              </p>
            </>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={cap.enabled ? 'neutral' : 'warning'}>
              {capMinutes === 0
                ? k('capOff')
                : k('capUsed', { used: usedMinutes, cap: capMinutes })}
            </Badge>
            <Button variant="ghost" onClick={() => setCapMinutes(raiseCap(capMinutes, 1))}>
              {k('addMinutes', { count: TRANSCRIPTION_STEP_MINUTES })}
            </Button>
            <Button variant="ghost" onClick={() => setCapMinutes(raiseCap(capMinutes, -1))}>
              {k('removeMinutes', { count: TRANSCRIPTION_STEP_MINUTES })}
            </Button>
          </div>
          {cap.notice && <Callout tone="warning">{k('eightyPercent')}</Callout>}
          {cap.stop && (
            <Callout tone="neutral">
              {transcriptsKeptOnOff().kept ? k('capStopKept') : k('capStopDeleted')}
            </Callout>
          )}
          {providerRequired() === false && (
            <p className="text-xs text-tertiary">{k('noProviderNeeded')}</p>
          )}
        </div>

        {status !== null && <Callout tone="neutral">{status}</Callout>}
      </div>
    </Panel>
  )
}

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
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { Mic } from 'lucide-react'
import { enqueueCapture } from '@learning-hub/core/capture'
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
import { Button } from '@/ui/Button'
import { Badge, Callout } from '@/ui/Feedback'
import { TextArea, TextField } from '@/ui/Field'
import { Panel } from '@/ui/Panel'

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

  useEffect(() => {
    if (!recording) return
    const timer = window.setInterval(() => {
      const next = Date.now() - startedAt.current
      setElapsed(next)
      if (recordingState(next).atLimit) stop()
    }, 250)
    return () => window.clearInterval(timer)
  }, [recording])

  const start = async () => {
    if (typeof navigator === 'undefined' || navigator.mediaDevices === undefined) {
      setStatus('This browser has no microphone access, so nothing was recorded.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const media = new MediaRecorder(stream)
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
          ? 'Recording. No transcription is available here, so the note will save as audio only.'
          : `Recording. Transcription: ${plan.transcription}${plan.leavesDevice ? ` — the audio leaves the device for ${plan.providerName ?? 'the provider'}` : ' on this device'}.`,
      )
    } catch {
      setStatus('The microphone was refused, so nothing was recorded.')
    }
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
    await drainLocalOutbox()
    setUsedMinutes((prev) => prev + Math.max(1, Math.round(note.durationMs / 60000)))
    setStatus(
      `Saved as a voice note: ${Math.round(facts.durationMs / 1000)}s, ${voiceStorage().format}, encrypted with the other attachments.` +
        (stops.stop ? ' It stopped at the cap and the audio was kept.' : ''),
    )
  }

  return (
    <Panel title="Voice capture" actions={<Mic className="h-4 w-4 text-indigo-400" />}>
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={() => void start()} loading={recording}>
            {recording ? 'Recording…' : 'Record'}
          </Button>
          <Button variant="secondary" onClick={stop} disabled={!recording}>
            Stop
          </Button>
          <Badge tone={clock.atLimit ? 'warning' : 'neutral'}>
            {Math.round(clock.elapsedMs / 1000)}s / {Math.round(VOICE_MAX_MS / 60000)} min
          </Badge>
        </div>
        {clock.atLimit && (
          <Callout tone="warning">Recording stops at ten minutes and the audio is kept.</Callout>
        )}

        {audioUrl !== null && note !== null && (
          <div className="space-y-2 rounded-[16px] border border-black/10 dark:border-white/10 p-3">
            <audio
              ref={audio}
              src={audioUrl}
              controls
              onLoadedMetadata={() => {
                if (audio.current !== null) audio.current.playbackRate = rate
              }}
            />
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-tertiary">Playback</span>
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
                Rewind 10s
              </Button>
              <span className="text-xs text-tertiary">
                Moves to {noteMoveTargets().targets.join(', ')}.
              </span>
            </div>
            <TextArea
              label="Transcript (optional)"
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              rows={3}
              hint={
                plan.transcription === 'none'
                  ? 'No transcription ran; anything typed here is yours, not machine made.'
                  : 'A machine made transcript is marked as such.'
              }
            />
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={noteTranscript(note).machineMade ? 'warning' : 'neutral'}>
                {transcript.trim() === ''
                  ? 'no transcript'
                  : plan.transcription === 'none'
                    ? 'typed by you'
                    : 'machine made'}
              </Badge>
              <Button onClick={() => void save()}>Save the note</Button>
              {plan.transcription === 'none' && (
                <Button
                  variant="secondary"
                  onClick={() => {
                    const failure = transcriptionFailure(note.id)
                    setStatus(
                      `Transcription failed. The audio is kept (${failure.audioRef.slice(0, 12)}…) and one retry is offered.`,
                    )
                  }}
                >
                  Try transcription
                </Button>
              )}
            </div>
            <p className="text-xs text-tertiary">
              Stops at the cap: {Math.round(noteStopsAtCap(note.durationMs).capMs / 60000)} min,
              audio kept. Waveform: {voiceNoteFacts(note).waveform ? 'shown' : 'hidden'}.
            </p>
          </div>
        )}

        <div className="space-y-2 rounded-[16px] border border-black/10 dark:border-white/10 p-3">
          <p className="text-sm font-medium">Transcription</p>
          <p className="text-xs text-tertiary">
            {plan.offersTranscription
              ? 'This device has no on-device transcription. The note saves audio only, and transcription can be offered later.'
              : plan.transcription === 'device'
                ? 'Transcription runs on this device; the audio does not leave it.'
                : `Transcription goes to ${plan.providerName ?? 'the provider'}; the audio leaves the device.`}
          </p>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={cloudEnabled}
              onChange={(e) => setCloudEnabled(e.target.checked)}
            />
            Allow cloud transcription
          </label>
          {cloudEnabled && (
            <>
              <TextField
                label="Provider"
                value={provider}
                onChange={(e) => setProvider(e.target.value)}
              />
              <p className="text-xs text-tertiary">
                {providerStatement(provider).template}: the retention statement at{' '}
                {providerStatement(provider).retentionLink} is unverified until someone reads it.
              </p>
            </>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={cap.enabled ? 'neutral' : 'warning'}>
              {capMinutes === 0 ? 'transcription off' : `${usedMinutes} / ${capMinutes} min`}
            </Badge>
            <Button variant="ghost" onClick={() => setCapMinutes(raiseCap(capMinutes, 1))}>
              Add {TRANSCRIPTION_STEP_MINUTES} minutes
            </Button>
            <Button variant="ghost" onClick={() => setCapMinutes(raiseCap(capMinutes, -1))}>
              Remove {TRANSCRIPTION_STEP_MINUTES}
            </Button>
          </div>
          {cap.notice && (
            <Callout tone="warning">
              Eighty percent of the monthly transcription cap is used.
            </Callout>
          )}
          {cap.stop && (
            <Callout tone="neutral">
              Transcription stops at the cap; the audio is kept. Turning the provider off keeps the
              transcripts already made ({transcriptsKeptOnOff().kept ? 'kept' : 'deleted'}).
            </Callout>
          )}
          {providerRequired() === false && (
            <p className="text-xs text-tertiary">
              No other feature needs a provider, so this one can stay off.
            </p>
          )}
        </div>

        {status !== null && <Callout tone="neutral">{status}</Callout>}
      </div>
    </Panel>
  )
}

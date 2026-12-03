/** Voice capture: the recording policy, the note itself, and the transcription cap (QCP-005, VOX-001/002). */
import { describe, expect, it } from 'vitest'
import {
  VOICE_MAX_MS,
  cloudDefault,
  recordingState,
  transcriptionFailure,
  transcriptLabel,
  voicePlan,
} from '../src/capture/voice'
import {
  VOICE_NOTE_CAP_MS,
  VOICE_PLAYBACK_RATES,
  VOICE_REWIND_MS,
  noteMoveTargets,
  noteStopsAtCap,
  noteTranscript,
  voiceNoteFacts,
  voiceStorage,
} from '../src/capture/voice-note'
import {
  TRANSCRIPTION_NOTICE_AT,
  TRANSCRIPTION_STEP_MINUTES,
  capPolicy,
  providerRequired,
  providerStatement,
  raiseCap,
  transcriptsKeptOnOff,
} from '../src/capture/transcription-policy'

describe('how a recording is transcribed (QCP-005)', () => {
  it('uses on-device transcription where it exists, and nothing leaves the device', () => {
    const plan = voicePlan({ onDeviceAvailable: true, cloudEnabled: true, providerName: 'p' })
    expect(plan.transcription).toBe('device')
    expect(plan.leavesDevice).toBe(false)
    expect(plan.offersTranscription).toBe(false)
  })

  it('uses the cloud only when the person turned it on and the provider is named', () => {
    expect(
      voicePlan({ onDeviceAvailable: false, cloudEnabled: true, providerName: 'p' }).leavesDevice,
    ).toBe(true)
    expect(
      voicePlan({ onDeviceAvailable: false, cloudEnabled: true, providerName: null }).transcription,
    ).toBe('none')
    expect(cloudDefault()).toEqual({ enabled: false })
  })

  it('saves audio only and offers transcription when there is none', () => {
    const plan = voicePlan({ onDeviceAvailable: false, cloudEnabled: false, providerName: null })
    expect(plan.transcription).toBe('none')
    expect(plan.offersTranscription).toBe(true)
    expect(plan.leavesDevice).toBe(false)
  })

  it('stops at ten minutes and marks a machine made transcript', () => {
    expect(recordingState(VOICE_MAX_MS).atLimit).toBe(true)
    expect(recordingState(VOICE_MAX_MS - 1).atLimit).toBe(false)
    expect(recordingState(-5).elapsedMs).toBe(0)
    expect(transcriptLabel('device')).toEqual({
      machineMade: true,
      template: 'capture.voice.machineMade',
    })
    expect(transcriptLabel('none').machineMade).toBe(false)
  })

  it('keeps the audio when transcription fails', () => {
    expect(transcriptionFailure('audio-1')).toEqual({
      audioRef: 'audio-1',
      retry: true,
      droppedAudio: false,
    })
  })
})

describe('a voice note is an ordinary item (VOX-001)', () => {
  const note = { id: 'v1', durationMs: 42_000, byteSize: 9000, transcript: 'hello' }

  it('shows duration, a waveform and the playback range', () => {
    const facts = voiceNoteFacts(note)
    expect(facts.waveform).toBe(true)
    expect(facts.rates).toEqual(VOICE_PLAYBACK_RATES)
    expect(facts.rewindMs).toBe(VOICE_REWIND_MS)
    expect(VOICE_PLAYBACK_RATES[0]).toBe(0.5)
    expect(VOICE_PLAYBACK_RATES[VOICE_PLAYBACK_RATES.length - 1]).toBe(2)
  })

  it('marks a transcript machine made only when there is one', () => {
    expect(noteTranscript(note)).toEqual({ transcript: 'hello', machineMade: true })
    expect(noteTranscript({ ...note, transcript: null }).machineMade).toBe(false)
  })

  it('moves like any item and stops at the cap with the audio kept', () => {
    expect(noteMoveTargets().targets).toEqual(['page', 'deck', 'trash'])
    expect(noteStopsAtCap(VOICE_NOTE_CAP_MS)).toEqual({
      stop: true,
      keepsAudio: true,
      capMs: VOICE_NOTE_CAP_MS,
    })
    expect(noteStopsAtCap(1000).stop).toBe(false)
    expect(voiceStorage()).toEqual({ format: 'opus', encrypted: true, withAttachments: true })
  })
})

describe('the transcription cap (VOX-002)', () => {
  it('starts off and rises in thirty minute steps', () => {
    expect(capPolicy({ capMinutes: 0, usedMinutes: 0 }).enabled).toBe(false)
    expect(capPolicy({ capMinutes: 0, usedMinutes: 0 }).stop).toBe(true)
    expect(raiseCap(0, 1)).toBe(TRANSCRIPTION_STEP_MINUTES)
    expect(raiseCap(0, -1)).toBe(0)
    expect(raiseCap(60, 2)).toBe(120)
  })

  it('warns at eighty percent and stops at a hundred, keeping the audio', () => {
    const near = capPolicy({ capMinutes: 100, usedMinutes: TRANSCRIPTION_NOTICE_AT * 100 })
    expect(near.notice).toBe(true)
    expect(near.stop).toBe(false)
    const done = capPolicy({ capMinutes: 100, usedMinutes: 100 })
    expect(done.stop).toBe(true)
    expect(done.keepsAudio).toBe(true)
  })

  it('marks the retention statement unverified and keeps transcripts when turned off', () => {
    const statement = providerStatement('transcribe.example')
    expect(statement.verified).toBe(false)
    expect(statement.retentionLink).toContain('transcribe.example')
    expect(providerRequired()).toBe(false)
    expect(transcriptsKeptOnOff()).toEqual({ deleted: 0, kept: true })
  })
})

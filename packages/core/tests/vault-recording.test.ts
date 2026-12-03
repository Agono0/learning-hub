import { describe, expect, it } from 'vitest'

import {
  LOCK_STOPS_PLAYBACK_MS,
  RECORDING_CHUNK_SECONDS,
  RECORDING_LIMITS,
  playback,
  recordingChunks,
  recordingLimits,
  recordingMetadata,
  recordingNeedsUnlock,
  recordingReminder,
  shareRecording,
  transcriptRules,
  trimRecording,
  workspaceStricterDefault,
} from '../src/private-vault/recording'

const MIN = 60 * 1000

describe('a recording is encrypted as it is made', () => {
  it('writes thirty second chunks with their own nonces and no plain file', () => {
    expect(RECORDING_CHUNK_SECONDS).toBe(30)
    const chunks = recordingChunks({ seconds: 95, crashedAfter: 2 })
    expect(chunks.chunks).toBe(4)
    expect(chunks.chunkSeconds).toBe(30)
    expect(chunks.ownNoncePerChunk).toBe(true)
    expect(chunks.plainFileWritten).toBe(false)
    expect(chunks.readableAfterCrash).toBe(2)
    expect(chunks.itemKeyMadeAtStart).toBe(true)
    expect(chunks.memoryHoldsPlainAudio).toBe(true)
  })

  it('cannot start while the vault is locked and always shows the indicator', () => {
    expect(recordingNeedsUnlock({ locked: true }).canStart).toBe(false)
    expect(recordingNeedsUnlock({ locked: false })).toEqual({
      canStart: true,
      indicatorAlwaysVisible: true,
    })
  })
})

describe('transcripts', () => {
  it('are off by default, made locally and never sent anywhere', () => {
    const rules = transcriptRules()
    expect(rules.defaultOn).toBe(false)
    expect(rules.madeBy).toBe('localModel')
    expect(rules.sentAnywhere).toBe(false)
    expect(rules.ownMaskRule).toBe(true)
    expect(rules.deletableWhileKeepingAudio).toBe(true)
    expect(rules.canBeWrong).toBe(true)
  })
})

describe('metadata on a recording', () => {
  it('keeps the minute, drops the device name and keeps location off by default', () => {
    const meta = recordingMetadata({ keepLocation: false, now: 5 * MIN + 42_000 })
    expect(meta.timeRoundedToMinute).toBe(5 * MIN)
    expect(meta.locationKept).toBe(false)
    expect(meta.deviceNameStored).toBe(false)
    expect(recordingMetadata({ keepLocation: true, now: 0 }).locationKept).toBe(true)
  })
})

describe('playing a recording', () => {
  it('routes where the person picks, stops within a second of lock and clears the buffer', () => {
    const player = playback({ route: 'headset' })
    expect(player.route).toBe('headset')
    expect(player.stopsWithinMs).toBe(LOCK_STOPS_PLAYBACK_MS)
    expect(player.bufferClearedAtLock).toBe(true)
    expect(player.fixedTitle.key).toBe('vault.recording.playing')
    expect(player.lockScreenWaveform).toBe(false)
  })
})

describe('trimming and editing', () => {
  it('makes a new item under a new key and leaves the original unchanged', () => {
    const trim = trimRecording({ originalSeconds: 60, keptSeconds: 50 })
    expect(trim.newItem).toBe(true)
    expect(trim.newKey).toBe(true)
    expect(trim.originalUnchanged).toBe(true)
    expect(trim.asksConfirmation).toBe(false)
    expect(trim.logNotes).toBe('thatAnEditHappened')
  })

  it('asks for confirmation when more than ninety percent is trimmed', () => {
    expect(trimRecording({ originalSeconds: 100, keptSeconds: 5 }).asksConfirmation).toBe(true)
    expect(trimRecording({ originalSeconds: 100, keptSeconds: 20 }).asksConfirmation).toBe(false)
  })
})

describe('recording other people', () => {
  it('shows the reminder once per session without changing the recording', () => {
    const first = recordingReminder({ shownThisSession: false })
    expect(first.shows).toBe(true)
    expect(first.changesRecording).toBe(false)
    expect(first.claimsLegalAdvice).toBe(false)
    expect(first.canBeTurnedOff).toBe(true)
    expect(recordingReminder({ shownThisSession: true }).shows).toBe(false)
  })

  it('lets a workspace set a stricter default', () => {
    expect(workspaceStricterDefault()).toEqual({ allowed: true, recordedAs: 'policy' })
  })
})

describe('sharing a recording', () => {
  it('sends a wrap and a pointer, never plain audio', () => {
    const share = shareRecording({ recipientHoldsKey: true, ended: false })
    expect(share.wrapAndPointer).toBe(true)
    expect(share.plainAudioOnServer).toBe(false)
    expect(share.recipientCanListen).toBe(true)
    expect(share.oneRecordingPerShare).toBe(true)
    expect(share.wrapRemovedOnEnd).toBe(false)
  })

  it('stops the recipient listening when the share ends', () => {
    expect(shareRecording({ recipientHoldsKey: true, ended: true }).recipientCanListen).toBe(false)
    expect(shareRecording({ recipientHoldsKey: true, ended: true }).wrapRemovedOnEnd).toBe(true)
  })
})

describe('what a recording cannot promise', () => {
  it('states six limits', () => {
    expect(RECORDING_LIMITS).toHaveLength(6)
    expect(recordingLimits()).toEqual([...RECORDING_LIMITS])
    expect(RECORDING_LIMITS).toContain('aRecordingCannotHideAVoice')
    expect(RECORDING_LIMITS).toContain('aRecordingCannotDecideLegalRules')
  })
})

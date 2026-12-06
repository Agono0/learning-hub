/**
 * `audio.recording-quality` (spec 13, settings > audio and playback).
 *
 * The row existed and both recorders ignored it: they constructed `MediaRecorder` with no options.
 * These tests pin the bit rates and the fallback, which is what makes the row real.
 */
import { describe, expect, it } from 'vitest'
import { recorderOptions, recordingBitrate } from '@learning-hub/core/audio/recording-quality'

describe('recording quality', () => {
  it('asks the encoder for the standard rate by default', () => {
    expect(recordingBitrate('standard')).toBe(64_000)
    expect(recorderOptions('standard')).toEqual({ audioBitsPerSecond: 64_000 })
  })

  it('asks for twice that when the person chose high', () => {
    expect(recordingBitrate('high')).toBe(128_000)
    expect(recorderOptions('high')).toEqual({ audioBitsPerSecond: 128_000 })
  })

  it('records at the standard rate when the stored value is not a quality', () => {
    expect(recorderOptions('')).toEqual({ audioBitsPerSecond: 64_000 })
    expect(recorderOptions('ultra')).toEqual({ audioBitsPerSecond: 64_000 })
  })
})

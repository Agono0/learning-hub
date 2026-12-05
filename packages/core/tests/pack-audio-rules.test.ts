/** Audio rules for a sound pack (spec 08 file 35, AMB-3301). */
import { describe, expect, it } from 'vitest'
import {
  MAX_TRANSIENT_DB,
  PACK_DOWNLOAD_CAP_MB,
  SAMPLE_RATES,
  audioFailures,
  reviewOutcome,
  sizeRefusal,
} from '../src/audio/pack-rules/audio-rules'
import { PACK_MAX_BYTES } from '../src/audio/packs'

const good = {
  sampleRate: 48000,
  channels: 2 as const,
  clipping: false,
  loopClick: false,
  loopGap: false,
  loudnessLufs: -18,
  referenceRangeLufs: [-20, -14] as [number, number],
  transientDb: 3,
  hasMetadata: false,
}

describe('the audio checks', () => {
  it('passes a clean layer', () => {
    expect(audioFailures(good)).toEqual([])
    expect(SAMPLE_RATES).toEqual([44100, 48000])
  })

  it('names each failure', () => {
    expect(audioFailures({ ...good, sampleRate: 22050 })).toEqual(['sample rate'])
    expect(audioFailures({ ...good, clipping: true, loopGap: true })).toEqual([
      'clipping',
      'loop gap',
    ])
    expect(audioFailures({ ...good, loudnessLufs: -30 })).toEqual(['loudness out of range'])
    expect(audioFailures({ ...good, transientDb: MAX_TRANSIENT_DB + 1 })).toEqual([
      'transient over 6 dB',
    ])
    expect(audioFailures({ ...good, hasMetadata: true })).toEqual(['embedded metadata'])
  })
})

describe('size and outcome', () => {
  it('refuses an oversized pack and states the size', () => {
    expect(PACK_DOWNLOAD_CAP_MB).toBe(8)
    // The review cap is the import cap: a review cap above PACK_MAX_BYTES would admit
    // packs the import path refuses, so it would bind nothing.
    expect(PACK_DOWNLOAD_CAP_MB * 1024 * 1024).toBe(PACK_MAX_BYTES)
    expect(sizeRefusal(8)).toBeNull()
    expect(sizeRefusal(9)).toMatch(/9 MB, over the 8 MB cap/)
    expect(sizeRefusal(30)).toMatch(/30 MB/)
  })

  it('refuses with the failing checks named and fixes nothing silently', () => {
    expect(reviewOutcome(['loop click'])).toEqual({
      accepted: false,
      named: ['loop click'],
      fixedSilently: false,
    })
    expect(reviewOutcome([]).accepted).toBe(true)
  })
})

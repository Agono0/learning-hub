import { describe, expect, it } from 'vitest'
import {
  AMBIENT_LOOP_CAP,
  INLINE_MEDIA_MAX_BYTES,
  THUMBNAIL_CONCURRENCY,
  THUMBNAIL_SIZES,
  UNIVERSAL_IMAGE_FORMATS,
  animationAutoplays,
  backgroundAudioAllowed,
  captureFailure,
  captureSavesToVault,
  corruptionDetectionPoint,
  exportFormat,
  fullLoadAllowed,
  hdrMetadataPreservedOnSync,
  mediaEvictionOrder,
  mediaRender,
  planShareMetadata,
  playbackDecision,
  previewDecision,
  sniffImageFormat,
  thumbnailGamut,
  thumbnailRetryAllowed,
  unpreviewableActions,
} from '../src/platform-media'

function bytes(...values: number[]): Uint8Array {
  return new Uint8Array(values)
}

describe('formats', () => {
  it('sniffs content, never the extension (PLAT-360 rule 4)', () => {
    expect(sniffImageFormat(bytes(0xff, 0xd8, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0))).toBe('jpeg')
    expect(sniffImageFormat(bytes(0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0, 0, 0, 0, 0))).toBe('png')
    expect(sniffImageFormat(bytes(0x47, 0x49, 0x46, 0, 0, 0, 0, 0, 0, 0, 0, 0))).toBe('gif')
    expect(sniffImageFormat(bytes(0x52, 0x49, 0x46, 0, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50))).toBe(
      'webp',
    )
    expect(
      sniffImageFormat(bytes(0, 0, 0, 0, 0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x69, 0x63)),
    ).toBe('heic')
    expect(sniffImageFormat(bytes(1, 2, 3))).toBeNull()
    expect(sniffImageFormat(bytes(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0))).toBeNull()
    expect(UNIVERSAL_IMAGE_FORMATS).toEqual(['jpeg', 'png', 'gif', 'webp'])
  })

  it('shows a placeholder for unsupported formats, never an error (PLAT-360 rule 2)', () => {
    expect(previewDecision(false)).toBe('placeholder')
    expect(previewDecision(true)).toBe('preview')
  })

  it('converts exports to universal formats unless original is picked (PLAT-360 rule 3)', () => {
    expect(exportFormat('heic', false)).toBe('jpeg')
    expect(exportFormat('png', false)).toBe('png')
    expect(exportFormat('heic', true)).toBe('heic')
  })
})

describe('thumbnails and size', () => {
  it('caps concurrency and fixes sizes (PLAT-361 rules 1 and 3)', () => {
    expect(THUMBNAIL_CONCURRENCY).toBe(4)
    expect(THUMBNAIL_SIZES).toEqual({ list: 128, detail: 512 })
    expect(thumbnailRetryAllowed(false)).toBe(true)
    expect(thumbnailRetryAllowed(true)).toBe(false)
  })

  it('renders oversized media as file cards and never full-loads (PLAT-602)', () => {
    expect(mediaRender(INLINE_MEDIA_MAX_BYTES)).toBe('inline')
    expect(mediaRender(INLINE_MEDIA_MAX_BYTES + 1)).toBe('file-card')
    expect(mediaRender(Number.NaN)).toBe('file-card')
    expect(fullLoadAllowed()).toBe(false)
  })

  it('detects corruption at decode and always offers a way out (PLAT-603)', () => {
    expect(corruptionDetectionPoint()).toBe('decode')
    expect(unpreviewableActions()).toEqual(['download', 'open-in-other-app'])
  })

  it('keeps thumbnails SDR and HDR metadata intact (PLAT-604)', () => {
    expect(thumbnailGamut()).toBe('sdr')
    expect(hdrMetadataPreservedOnSync()).toBe(true)
  })
})

describe('sharing, pressure and playback', () => {
  it('strips location by default and notes it (PLAT-605)', () => {
    expect(planShareMetadata(false)).toEqual({
      stripLocation: true,
      keepOtherExif: false,
      noteStripInPreview: true,
    })
    expect(planShareMetadata(true).keepOtherExif).toBe(true)
  })

  it('evicts previews first, originals never (PLAT-606)', () => {
    expect(mediaEvictionOrder()).toEqual(['previews-first', 'originals-never'])
  })

  it('autoplays only in focus contexts and never under reduced motion (PLAT-608)', () => {
    expect(animationAutoplays('focus', false)).toBe(true)
    expect(animationAutoplays('list', false)).toBe(false)
    expect(animationAutoplays('ambient', false)).toBe(false)
    expect(animationAutoplays('focus', true)).toBe(false)
    expect(AMBIENT_LOOP_CAP).toBe(3)
  })

  it('handles capture failures and explicit saves (PLAT-609)', () => {
    expect(captureFailure('denied')).toBe('education-path')
    expect(captureFailure('interrupted')).toBe('keep-partial')
    expect(captureFailure('hardware-in-use')).toBe('named-cause-error')
    expect(captureSavesToVault(false)).toBe(false)
    expect(captureSavesToVault(true)).toBe(true)
  })

  it('hands unplayable formats off and never plays in background (PLAT-363)', () => {
    expect(playbackDecision(true)).toBe('platform-player')
    expect(playbackDecision(false)).toBe('system-handoff')
    expect(backgroundAudioAllowed()).toBe(false)
  })
})

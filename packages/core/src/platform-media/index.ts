/**
 * @file index.ts
 * @description Media handling rules (spec 25, PLAT-360..363, PLAT-602..609).
 *
 * Pure, no I/O. Unsupported formats still attach and sync as files with a placeholder, never an
 * error (PLAT-360 rule 2); format detection sniffs content, never the extension (rule 4).
 */

/** Universally readable image formats (PLAT-360 rule 1). */
export const UNIVERSAL_IMAGE_FORMATS = ['jpeg', 'png', 'gif', 'webp'] as const

/** Magic-byte signatures for content sniffing (PLAT-360 rule 4). */
export function sniffImageFormat(bytes: Uint8Array): string | null {
  if (bytes.length < 12) return null
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return 'jpeg'
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'png'
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) return 'gif'
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'webp'
  }
  if (bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70) {
    const brand = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11])
    if (brand === 'heic' || brand === 'heix' || brand === 'mif1' || brand === 'msf1') return 'heic'
  }
  return null
}

/** What an item whose format the platform cannot preview shows (PLAT-360 rule 2, PLAT-603 rule 1). */
export type PreviewDecision = 'preview' | 'placeholder'

export function previewDecision(formatSupported: boolean): PreviewDecision {
  return formatSupported ? 'preview' : 'placeholder'
}

/** Export conversion target unless the user picks original (PLAT-360 rule 3). */
export function exportFormat(format: string, keepOriginal: boolean): string {
  if (keepOriginal) return format
  if (format === 'png') return 'png'
  return 'jpeg'
}

/** Thumbnail job concurrency cap (PLAT-361 rule 1, proposal). */
export const THUMBNAIL_CONCURRENCY = 4

/** Thumbnail surfaces with fixed sizes; no unbounded previews (PLAT-361 rule 3, proposal). */
export const THUMBNAIL_SIZES = { list: 128, detail: 512 } as const

/** Whether a failed thumbnail may retry automatically (PLAT-361 rule 4): never in a loop. */
export function thumbnailRetryAllowed(alreadyFailed: boolean): boolean {
  return !alreadyFailed
}

/** Media over this size renders as a file card with on-demand preview (PLAT-602 rule 1, proposal). */
export const INLINE_MEDIA_MAX_BYTES = 25 * 1024 * 1024

export type MediaRender = 'inline' | 'file-card'

export function mediaRender(sizeBytes: number): MediaRender {
  return Number.isFinite(sizeBytes) && sizeBytes <= INLINE_MEDIA_MAX_BYTES ? 'inline' : 'file-card'
}

/** Whether the editor may load a full oversized item into memory (PLAT-602 rule 4): never. */
export function fullLoadAllowed(): false {
  return false
}

/** Corruption detects at decode, not at import (PLAT-603 rule 2). */
export function corruptionDetectionPoint(): 'decode' {
  return 'decode'
}

/** Unpreviewable media always offers download or open-in-other-app (PLAT-603 rule 4). */
export function unpreviewableActions(): readonly ['download', 'open-in-other-app'] {
  return ['download', 'open-in-other-app']
}

/** Thumbnails generate in SDR everywhere; HDR metadata survives sync (PLAT-604 rules 2 and 3). */
export function thumbnailGamut(): 'sdr' {
  return 'sdr'
}

export function hdrMetadataPreservedOnSync(): true {
  return true
}

/**
 * Share stripping (PLAT-605): location metadata strips by default (rule 1), other EXIF follows
 * the include-metadata option (rule 2), originals in the vault keep everything (rule 3), and the
 * share preview notes the strip (rule 4).
 */
export interface ShareMetadataPlan {
  stripLocation: boolean
  keepOtherExif: boolean
  noteStripInPreview: boolean
}

export function planShareMetadata(includeMetadataOption: boolean): ShareMetadataPlan {
  return {
    stripLocation: true,
    keepOtherExif: includeMetadataOption,
    noteStripInPreview: true,
  }
}

/** Under storage pressure, previews and thumbnails evict first; originals never (PLAT-606). */
export type MediaEviction = 'previews-first' | 'originals-never'

export function mediaEvictionOrder(): readonly MediaEviction[] {
  return ['previews-first', 'originals-never']
}

/**
 * Animated media (PLAT-608): autoplay only in focus contexts (rule 1), reduced motion disables
 * it everywhere (rule 2), a play control is always available (rule 3), loops cap in ambient
 * contexts (rule 4, proposal 3).
 */
export const AMBIENT_LOOP_CAP = 3

export function animationAutoplays(
  context: 'focus' | 'list' | 'ambient',
  reducedMotion: boolean,
): boolean {
  if (reducedMotion) return false
  return context === 'focus'
}

/**
 * Capture failures (PLAT-609): denial shows the education path (rule 1), interruption saves
 * partial recordings where the format allows (rule 2), hardware-in-use names the cause (rule 3),
 * and captured media lands in the vault only after explicit save (rule 4).
 */
export type CaptureOutcome = 'education-path' | 'keep-partial' | 'named-cause-error'

export function captureFailure(kind: 'denied' | 'interrupted' | 'hardware-in-use'): CaptureOutcome {
  switch (kind) {
    case 'denied':
      return 'education-path'
    case 'interrupted':
      return 'keep-partial'
    default:
      return 'named-cause-error'
  }
}

export function captureSavesToVault(explicitSave: boolean): boolean {
  return explicitSave
}

/** Playback hands unplayable formats to the system handler (PLAT-363 rule 2). */
export type PlaybackDecision = 'platform-player' | 'system-handoff'

export function playbackDecision(platformCanPlay: boolean): PlaybackDecision {
  return platformCanPlay ? 'platform-player' : 'system-handoff'
}

/** Leaving the app pauses playback; background audio is out of scope (PLAT-363 rule 4). */
export function backgroundAudioAllowed(): false {
  return false
}

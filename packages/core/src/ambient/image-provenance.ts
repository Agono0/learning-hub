/**
 * User images: provenance and takedown (AMB-953).
 *
 * A user image keeps a local record of how it arrived (picker, paste, drag), when
 * it was added and its hash, and never the original file name in anything shared.
 * Removing it deletes every stored variant and replaces any scene reference with
 * the fallback gradient. Sharing a scene with attachments is an explicit choice
 * that lists the image first; a scene shared without attachments never carries
 * image bytes. Metadata, including GPS, is never read into the record and is
 * stripped on re-encode.
 */

export type ImportSource = 'picker' | 'paste' | 'drag'

/** The variants every image has, all deleted together on removal (rule 2). */
export const IMAGE_VARIANTS = ['full', 'thumbnail', 'blurred-placeholder'] as const
export type ImageVariant = (typeof IMAGE_VARIANTS)[number]

export interface ImageRecord {
  hash: string
  source: ImportSource
  /** ISO date the image was added. */
  addedAt: string
  variants: readonly ImageVariant[]
}

/** Builds the record for a new image; the original file name is not kept (rule 1). */
export function imageRecord(hash: string, source: ImportSource, addedAt: string): ImageRecord {
  return { hash, source, addedAt, variants: [...IMAGE_VARIANTS] }
}

/** Removing an image deletes its variants and falls the scene back to a gradient (rule 2). */
export function removeImage(record: ImageRecord): {
  deleted: readonly ImageVariant[]
  sceneFallback: 'gradient'
  remoteDeletionAttempted: false
} {
  return {
    deleted: [...record.variants],
    sceneFallback: 'gradient',
    remoteDeletionAttempted: false,
  }
}

export interface ShareRequest {
  /** The user ticked the "include images" box. */
  withAttachments: boolean
  images: readonly ImageRecord[]
}

/** What a share carries. Bytes only travel on an explicit choice (rules 3 and 4). */
export function sharePlan(req: ShareRequest): {
  includesImageBytes: boolean
  listed: { hash: string }[]
  requiresConfirmation: boolean
} {
  if (!req.withAttachments) {
    return { includesImageBytes: false, listed: [], requiresConfirmation: false }
  }
  return {
    includesImageBytes: true,
    listed: req.images.map((image) => ({ hash: image.hash })),
    requiresConfirmation: true,
  }
}

/** A removed local image leaves other people's copies alone (rule 5). */
export function remoteDeletionSupported(): false {
  return false
}

/** Metadata is never read into the record and is stripped when re-encoding (rules 6 and 7). */
export function metadataPolicy(): {
  readIntoRecord: false
  stripOnReencode: true
  keepsGps: false
} {
  return { readIntoRecord: false, stripOnReencode: true, keepsGps: false }
}

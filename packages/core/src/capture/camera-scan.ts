/**
 * The camera, the framing and a multi page scan (spec 17.05, OCR-004).
 *
 * The permission prompt says photos stay on the device unless upload is enabled. A denied permission
 * keeps the import-from-file path open, the framing suggests a crop the person can adjust, pages
 * keep their order until the person reorders them, a dark or blurred page asks for a retake with the
 * reason, and the camera closing on background never loses the pages already captured.
 */

export interface CapturedPage {
  id: string
  imageRef: string
  darkness: number
  blur: number
  /** A crop suggestion as fractions of the frame. Shown over the page, never applied (rule 3). */
  crop?: { x: number; y: number; width: number; height: number } | null
}

export const CAMERA_DARK_THRESHOLD = 0.7
export const CAMERA_BLUR_THRESHOLD = 0.6

/** The prompt states that photos stay on the device unless upload is on (rule 1). */
export function permissionPrompt(uploadEnabled: boolean): { template: string; uploads: boolean } {
  return {
    template: uploadEnabled ? 'capture.camera.permissionUpload' : 'capture.camera.permissionLocal',
    uploads: uploadEnabled,
  }
}

/** A denied permission shows a settings link and keeps the file import path (rule 2). */
export function permissionDenied(): {
  settingsLink: true
  importFromFile: true
  blocked: false
} {
  return { settingsLink: true, importFromFile: true, blocked: false }
}

/** Framing suggests a crop from the detected edges, and the person can adjust it (rule 3). */
export function framingGuide(
  edges: { x: number; y: number; width: number; height: number } | null,
): { crop: typeof edges; adjustable: true; suggested: boolean } {
  return { crop: edges, adjustable: true, suggested: edges !== null }
}

/** Multi page order is kept until the person reorders it (rule 4). */
export function reorderPages(pages: CapturedPage[], from: number, to: number): CapturedPage[] {
  if (from < 0 || from >= pages.length || to < 0 || to >= pages.length || from === to)
    return [...pages]
  const next = [...pages]
  const [moved] = next.splice(from, 1)
  next.splice(to, 0, moved)
  return next
}

/** A page too dark or too blurred asks for a retake, with the reason (rule 5). */
export function retakeHint(page: CapturedPage): {
  retake: boolean
  reason: 'dark' | 'blurred' | null
} {
  if (page.darkness >= CAMERA_DARK_THRESHOLD) return { retake: true, reason: 'dark' }
  if (page.blur >= CAMERA_BLUR_THRESHOLD) return { retake: true, reason: 'blurred' }
  return { retake: false, reason: null }
}

/** Backgrounding closes the camera and keeps every captured page (rule 6). */
export function onBackground(pages: CapturedPage[]): {
  closesCamera: true
  pages: CapturedPage[]
  lost: 0
} {
  return { closesCamera: true, pages: [...pages], lost: 0 }
}

// ─── The live camera, the batch keys and the batch line (CAP-16) ─────────────────────────────

/** The one constraint the live camera asks for: the back camera, because pages are shot from it. */
export const CAMERA_CONSTRAINTS = { video: { facingMode: 'environment' } } as const

/** What went wrong opening the camera: refused by the person, or not there at all. */
export function cameraFailure(error: unknown): 'denied' | 'unavailable' {
  const name = (error as { name?: string } | null)?.name ?? ''
  return name === 'NotAllowedError' || name === 'SecurityError' ? 'denied' : 'unavailable'
}

/** A short stable hash (FNV-1a, base 36) so a page id of any length fits a key of 80 characters. */
function shortHash(value: string): string {
  let hash = 0x811c9dc5
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return hash.toString(36)
}

/**
 * The key a page's capture is sent under (CRL-001). It comes from the scan session and the page id
 * and nothing else, so sending the same page again, after a retry or a whole batch resent, answers
 * with the item it already made and never adds a second.
 */
export function scanClientId(sessionId: string, pageId: string): string {
  return `scan-${sessionId.slice(0, 40)}-${shortHash(pageId)}`
}

/** The key of the same page's image upload. */
export function scanImageClientId(sessionId: string, pageId: string): string {
  return `${scanClientId(sessionId, pageId)}-img`
}

/** Where each page of a batch stands after a send. */
export type ScanPageState = 'saved' | 'queued' | 'failed'

/** The one line for a batch: how many pages are saved, waiting to send, and failed. */
export function batchLine(states: ScanPageState[]): {
  saved: number
  queued: number
  failed: number
  template: string
  params: { saved: number; queued: number; failed: number }
} {
  const saved = states.filter((s) => s === 'saved').length
  const queued = states.filter((s) => s === 'queued').length
  const failed = states.filter((s) => s === 'failed').length
  const template =
    failed > 0
      ? 'capture.camera.batchFailed'
      : queued > 0
        ? 'capture.camera.batchQueued'
        : 'capture.camera.batchSaved'
  return { saved, queued, failed, template, params: { saved, queued, failed } }
}

/**
 * A crop suggestion from the page's own pixels: the box around the bright area, kept when it is
 * clearly smaller than the frame. It is a suggestion only: the page is never cropped by it.
 * Coordinates are fractions of the frame. `luma` is row-major, 0 to 255.
 */
export function suggestCrop(
  luma: ArrayLike<number>,
  width: number,
  height: number,
): { x: number; y: number; width: number; height: number } | null {
  if (width < 4 || height < 4 || luma.length < width * height) return null
  let sum = 0
  for (let i = 0; i < width * height; i += 1) sum += luma[i]
  const threshold = Math.max(90, (sum / (width * height)) * 1.1)
  let minX = width
  let minY = height
  let maxX = -1
  let maxY = -1
  for (let y = 0; y < height; y += 1)
    for (let x = 0; x < width; x += 1)
      if (luma[y * width + x] >= threshold) {
        if (x < minX) minX = x
        if (x > maxX) maxX = x
        if (y < minY) minY = y
        if (y > maxY) maxY = y
      }
  if (maxX < minX || maxY < minY) return null
  const box = {
    x: minX / width,
    y: minY / height,
    width: (maxX - minX + 1) / width,
    height: (maxY - minY + 1) / height,
  }
  const area = box.width * box.height
  return area < 0.25 || area > 0.9 ? null : box
}

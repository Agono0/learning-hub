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

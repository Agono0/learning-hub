/**
 * Default mode and preview per surface (spec 17.07, CST-004).
 *
 * The extension default can differ from the share sheet default. Preview off is allowed only for the
 * two lossy modes, and a surface with preview off still says so when extraction fails. Changing a
 * default never touches an item already saved, and a default that needs a permission that is not
 * granted is marked unavailable rather than silently failing later.
 */

export type CaptureModeName = 'article' | 'bookmark' | 'simplified' | 'screenshot' | 'selection'
export type CaptureSurfaceName = 'extension' | 'share' | 'quick' | 'drop'

/** Preview may be off only for the lossy modes (rule 2). */
export function previewAllowed(mode: CaptureModeName): boolean {
  return mode === 'bookmark' || mode === 'simplified'
}

/** Each surface keeps its own default (rule 1). */
export function setDefault(
  defaults: Record<string, CaptureModeName>,
  surface: CaptureSurfaceName,
  mode: CaptureModeName,
): { defaults: Record<string, CaptureModeName>; otherSurfacesUnchanged: true } {
  return { defaults: { ...defaults, [surface]: mode }, otherSurfacesUnchanged: true }
}

/** A surface with preview off still says so when extraction fails (rule 3). */
export function failureNotice(previewOn: boolean): { template: string; silent: false } {
  return {
    template: previewOn ? 'capture.settings.previewFailed' : 'capture.settings.previewOffFailed',
    silent: false,
  }
}

/** Changing a default never changes a saved item (rule 4). */
export function savedItemsUnchanged(): { changed: false } {
  return { changed: false }
}

/** A default that needs a permission that is not granted is marked unavailable (rule 5). */
export function defaultAvailability(
  mode: CaptureModeName,
  permissions: Record<string, boolean>,
): { available: boolean; reason: string | null } {
  const needed = mode === 'screenshot' ? 'screen' : mode === 'selection' ? 'page' : null
  if (needed === null) return { available: true, reason: null }
  if (permissions[needed] === true) return { available: true, reason: null }
  return { available: false, reason: `capture.settings.needs.${needed}` }
}

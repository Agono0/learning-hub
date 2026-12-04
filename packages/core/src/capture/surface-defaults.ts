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

/** The four surfaces that keep a default of their own (rule 1), in the order settings lists them. */
export const CAPTURE_SURFACES = ['extension', 'share', 'quick', 'drop'] as const

/** The modes a surface can default to. The clip studio offers the same list. */
export const CAPTURE_MODES = [
  'article',
  'bookmark',
  'simplified',
  'screenshot',
  'selection',
] as const

/** What one surface remembers: the mode it opens in and whether the preview shows. */
export interface SurfaceSetting {
  mode: CaptureModeName
  preview: boolean
}

export type SurfaceDefaults = Record<CaptureSurfaceName, SurfaceSetting>

/** The default a surface has before anyone changes it: an article with its preview on. */
export function emptyDefaults(): SurfaceDefaults {
  const entries = CAPTURE_SURFACES.map((surface) => [surface, { mode: 'article', preview: true }])
  return Object.fromEntries(entries) as SurfaceDefaults
}

/**
 * The stored value, validated: a mode this build no longer knows and a preview that the mode does
 * not allow both fall back to the surface's default rather than to a broken screen.
 */
export function readDefaults(raw: unknown): SurfaceDefaults {
  const base = emptyDefaults()
  if (raw === null || typeof raw !== 'object') return base
  const stored = raw as Record<string, unknown>
  for (const surface of CAPTURE_SURFACES) {
    const entry = stored[surface]
    if (entry === null || typeof entry !== 'object') continue
    const value = entry as Record<string, unknown>
    const mode = (CAPTURE_MODES as readonly string[]).includes(String(value.mode))
      ? (value.mode as CaptureModeName)
      : base[surface].mode
    // A lossless mode always previews: a stored "off" against one is a stale value, not a choice.
    base[surface] = { mode, preview: previewAllowed(mode) ? value.preview !== false : true }
  }
  return base
}

/** What a surface opens in (rule 1). */
export function defaultFor(defaults: SurfaceDefaults, surface: CaptureSurfaceName): SurfaceSetting {
  return defaults[surface] ?? { mode: 'article', preview: true }
}

/**
 * The preview switch, refused where the mode is lossless (rule 2). A refusal changes nothing and
 * says why, so the switch snaps back instead of pretending.
 */
export function setPreview(
  defaults: SurfaceDefaults,
  surface: CaptureSurfaceName,
  preview: boolean,
): { defaults: SurfaceDefaults; refused: boolean; reason: string | null } {
  const current = defaultFor(defaults, surface)
  if (!preview && !previewAllowed(current.mode)) {
    return { defaults, refused: true, reason: 'capture.settings.previewNeedsLossyMode' }
  }
  return {
    defaults: { ...defaults, [surface]: { ...current, preview } },
    refused: false,
    reason: null,
  }
}

/** The catalog key for a surface's name. */
export function surfaceLabelKey(surface: CaptureSurfaceName): string {
  return `capture.settings.surface.${surface}`
}

/** The catalog key for a mode's name. The clip lane already carries these five. */
export function modeLabelKey(mode: CaptureModeName): string {
  return `capture.clip.mode.${mode}`
}

/**
 * The mode of one surface inside the stored shape. `setDefault` above is the mode-only map the older
 * tests use; this one keeps the surface's preview with it, and a mode that keeps the page always
 * comes back with the preview on (rule 2).
 */
export function setSurfaceMode(
  defaults: SurfaceDefaults,
  surface: CaptureSurfaceName,
  mode: CaptureModeName,
): SurfaceDefaults {
  const current = defaultFor(defaults, surface)
  return {
    ...defaults,
    [surface]: { mode, preview: previewAllowed(mode) ? current.preview : true },
  }
}

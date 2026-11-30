/**
 * What an imported scene may change (AMB-801).
 *
 * Importing never plays audio and never starts a timer. Before the scene is
 * saved the user sees a plain list of anything that needs attention, each
 * item with a switch. User limits always win over scene settings.
 *
 * `reviewImport` builds the list. `applyImport` returns the scene to save and
 * the list of what was turned off so it can be shown afterwards.
 */
import type { Scene } from './scene'

export interface UserLimits {
  /** Highest master volume the user allows, 0..1. */
  volumeCap: number
  /** True when the user (or the OS) asked for reduced motion. */
  reducedMotion: boolean
}

export type ReviewItemKind =
  'online-embed' | 'volume-clamp' | 'motion-off' | 'link-text' | 'pack-missing'

export interface ReviewItem {
  id: string
  kind: ReviewItemKind
  /** Catalog key for the one-line reason. */
  reasonKey: string
  /** Default switch state. Embeds and links start off, clamps and motion are forced and cannot be switched on. */
  enabled: boolean
  /** True when the user may not override it (limits win). */
  locked: boolean
}

const URL_RE = /\b(?:https?:\/\/|www\.)[^\s]+/i

/** Any text field of the scene that holds a link. Shown as text, never opened. */
export function sceneLinks(scene: Scene): string[] {
  const hits: string[] = []
  for (const text of [scene.name, scene.license, ...scene.tags]) {
    const m = URL_RE.exec(text)
    if (m) hits.push(m[0])
  }
  return hits
}

export function reviewImport(
  scene: Scene,
  limits: UserLimits,
  knownSoundIds: readonly string[] = [],
): ReviewItem[] {
  const items: ReviewItem[] = []
  if (scene.background.kind === 'embed') {
    items.push({
      id: 'embed',
      kind: 'online-embed',
      reasonKey: 'ambient.import.reason.embed',
      enabled: false,
      locked: false,
    })
  }
  if (scene.mixer.masterVolume > limits.volumeCap) {
    items.push({
      id: 'volume',
      kind: 'volume-clamp',
      reasonKey: 'ambient.import.reason.volume',
      enabled: false,
      locked: true,
    })
  }
  if (limits.reducedMotion && scene.overlays.length > 0) {
    items.push({
      id: 'motion',
      kind: 'motion-off',
      reasonKey: 'ambient.import.reason.motion',
      enabled: false,
      locked: true,
    })
  }
  if (sceneLinks(scene).length > 0) {
    items.push({
      id: 'links',
      kind: 'link-text',
      reasonKey: 'ambient.import.reason.links',
      enabled: false,
      locked: false,
    })
  }
  if (knownSoundIds.length > 0) {
    const missing = scene.mixer.channels.filter((c) => !knownSoundIds.includes(c.sound))
    if (missing.length)
      items.push({
        id: 'packs',
        kind: 'pack-missing',
        reasonKey: 'ambient.import.reason.pack',
        enabled: false,
        locked: true,
      })
  }
  return items
}

export interface ImportOutcome {
  scene: Scene
  /** What was turned off or changed, for the result list. */
  disabled: ReviewItem[]
  /** Always false. Import never plays or starts a timer. */
  autoplay: false
}

/**
 * Apply the user's choices. `enabledIds` lists the unlocked items the user
 * switched ON. Locked items cannot be switched on, so a limit always wins.
 */
export function applyImport(
  scene: Scene,
  limits: UserLimits,
  enabledIds: readonly string[] = [],
  knownSoundIds: readonly string[] = [],
): ImportOutcome {
  const items = reviewImport(scene, limits, knownSoundIds)
  const on = new Set(enabledIds)
  const disabled: ReviewItem[] = []
  let out: Scene = structuredClone(scene)

  for (const it of items) {
    const switchedOn = !it.locked && on.has(it.id)
    if (switchedOn) continue
    disabled.push({ ...it, enabled: false })
    if (it.kind === 'online-embed' && out.background.kind === 'embed') {
      out = {
        ...out,
        background: { kind: 'image', assetHash: out.background.fallbackHash, dim: 0, blur: 0 },
      }
    } else if (it.kind === 'volume-clamp') {
      out = {
        ...out,
        mixer: { ...out.mixer, masterVolume: Math.min(out.mixer.masterVolume, limits.volumeCap) },
      }
    } else if (it.kind === 'motion-off') {
      out = { ...out, overlays: [] }
    } else if (it.kind === 'link-text') {
      const strip = (s: string) =>
        s.replace(new RegExp(URL_RE.source, 'gi'), '').replace(/\s+/g, ' ').trim()
      out = {
        ...out,
        name: strip(out.name) || 'Imported scene',
        license: strip(out.license) || 'unknown',
        tags: out.tags.map(strip).filter(Boolean),
      }
    } else if (it.kind === 'pack-missing') {
      // Missing sound: keep the channel list shape but switch the channel off so synthesis is never silently replaced.
      out = {
        ...out,
        mixer: {
          ...out.mixer,
          channels: out.mixer.channels.map((c) =>
            knownSoundIds.includes(c.sound) ? c : { ...c, on: false },
          ),
        },
      }
    }
  }
  // Rule 2: nothing plays on import, whatever the document says.
  out = {
    ...out,
    mixer: { ...out.mixer, channels: out.mixer.channels.map((c) => ({ ...c, on: false })) },
  }
  return { scene: out, disabled, autoplay: false }
}

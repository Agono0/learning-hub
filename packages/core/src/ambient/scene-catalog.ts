/**
 * Learning HUB — Scene catalog rules (AMB-1203, AMB-1205, AMB-1206).
 *
 * The scene picker needs rules that no single screen owns: what a scene may be
 * called, what order the list is in, which scene a part of the day opens, and
 * what "reset" and "clean up" mean. They live here as pure functions so the
 * web app, the native shell and the tests agree on all four.
 *
 * Rules encoded here (08.12):
 * - A name is trimmed, inner whitespace collapsed and 1..80 characters after
 *   that (AMB-1206 rule 1). Two scenes may not share a name; a duplicate gets
 *   the next free " (2)", " (3)" suffix instead of an error (rule 2).
 * - The list is ordered by an explicit integer, ties broken by id, so a
 *   reorder survives a reload on every device (rule 3). At most 60 scenes are
 *   installed; the 61st is refused with the limit named (rule 4).
 * - A part of the day may open one scene: morning, day, evening, night, with
 *   the boundaries as defaults the user can move (AMB-1203 rules 1-3). A slot
 *   that points at a deleted scene falls back to the next slot earlier in the
 *   day, then to the plain default scene, so the screen never opens empty.
 * - Reset restores one scene's background, overlays, mixer and timer to the
 *   factory defaults and keeps its id and name (AMB-1205 rule 1). Cleanup drops
 *   references to assets this device no longer has, replacing the background
 *   with the default gradient and reporting every hash it removed (rule 2).
 */
import { MIXER_LIMITS } from '../audio/mixer'
import { createDefaultScene, type Scene } from './scene'

/** Hard limits for the scene catalog (AMB-1206). */
export const SCENE_LIMITS = {
  /** Installed scenes, built-ins included. */
  maxScenes: 60,
  /** Characters in a name after normalization. */
  nameMin: 1,
  nameMax: 80,
  /** Tags per scene; the document schema caps this too. */
  tagsMax: 12,
  /** Sort values are integers; a reorder rewrites them in steps of this. */
  sortStep: 10,
} as const

/** The four parts of the day a scene can be bound to (AMB-1203). */
export const SCENE_SLOTS = ['morning', 'day', 'evening', 'night'] as const
export type SceneSlot = (typeof SCENE_SLOTS)[number]

/** Default hour boundaries; `morning` starts at 5, `night` at 21. */
export const DEFAULT_SLOT_HOURS: Record<SceneSlot, number> = {
  morning: 5,
  day: 9,
  evening: 18,
  night: 21,
}

export interface SlotHours {
  morning: number
  day: number
  evening: number
  night: number
}

/** A scene as the catalog sees it: the document plus its position. */
export interface CatalogScene {
  id: string
  name: string
  sortOrder: number
  builtIn?: boolean
}

export interface NameResult {
  ok: boolean
  name: string
  error?: 'empty' | 'too-long'
}

/** Trims and collapses whitespace so "  Deep   work " and "Deep work" compare equal. */
export function normalizeSceneName(name: string): string {
  return name.replace(/\s+/g, ' ').trim()
}

/** Validates a scene name against the catalog limits. */
export function validateSceneName(name: string): NameResult {
  const normalized = normalizeSceneName(name)
  if (normalized.length < SCENE_LIMITS.nameMin)
    return { ok: false, name: normalized, error: 'empty' }
  if (normalized.length > SCENE_LIMITS.nameMax)
    return { ok: false, name: normalized, error: 'too-long' }
  return { ok: true, name: normalized }
}

/**
 * Returns a name no installed scene uses: the desired one when it is free,
 * otherwise the next free " (n)" suffix. Matching ignores case and
 * surrounding whitespace so two scenes never look identical in the picker.
 */
export function uniqueSceneName(desired: string, existing: string[]): string {
  const base = normalizeSceneName(desired) || 'Scene'
  const taken = new Set(existing.map((n) => normalizeSceneName(n).toLowerCase()))
  if (!taken.has(base.toLowerCase())) return base
  for (let n = 2; n <= SCENE_LIMITS.maxScenes + 1; n++) {
    const candidate = `${base} (${n})`
    if (!taken.has(candidate.toLowerCase())) return candidate
  }
  return `${base} (${taken.size + 1})`
}

/**
 * True when another scene already has this name (case and spacing
 * insensitive). `exceptId` is the scene being renamed, which may keep its own
 * name.
 */
export function sceneNameTaken(
  name: string,
  existing: { id: string; name: string }[],
  exceptId?: string,
): boolean {
  const target = normalizeSceneName(name).toLowerCase()
  return existing.some(
    (scene) => scene.id !== exceptId && normalizeSceneName(scene.name).toLowerCase() === target,
  )
}

/**
 * Catalog order: explicit sort order first, then id, so the list is stable
 * across devices even before every scene has been positioned.
 */
export function orderScenes<T extends CatalogScene>(scenes: T[]): T[] {
  return scenes.slice().sort((a, b) => {
    if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder
    return a.id.localeCompare(b.id)
  })
}

/** Sort values for a list in its current order, spaced by `sortStep`. */
export function assignSortOrders(ids: string[]): Record<string, number> {
  const out: Record<string, number> = {}
  ids.forEach((id, index) => {
    out[id] = (index + 1) * SCENE_LIMITS.sortStep
  })
  return out
}

/**
 * Moves one scene to a new position and returns the full id order. An index
 * outside the list clamps to the ends; an unknown id returns the order
 * unchanged, so a stale client cannot scramble the list.
 */
export function moveScene(ids: string[], id: string, toIndex: number): string[] {
  const from = ids.indexOf(id)
  if (from < 0) return ids.slice()
  const rest = ids.slice()
  rest.splice(from, 1)
  const clamped = Math.max(0, Math.min(rest.length, Math.trunc(toIndex)))
  rest.splice(clamped, 0, id)
  return rest
}

/** Refuses to add a scene past the catalog limit, naming the limit. */
export function canAddScene(installed: number): { ok: boolean; error?: 'scene-limit' } {
  return installed >= SCENE_LIMITS.maxScenes ? { ok: false, error: 'scene-limit' } : { ok: true }
}

/** The part of the day an hour belongs to, with movable boundaries (AMB-1203). */
export function slotForHour(hour: number, hours: SlotHours = DEFAULT_SLOT_HOURS): SceneSlot {
  const h = ((Math.trunc(hour) % 24) + 24) % 24
  if (h >= hours.night || h < hours.morning) return 'night'
  if (h < hours.day) return 'morning'
  if (h < hours.evening) return 'day'
  return 'evening'
}

/**
 * Resolves which scene a moment opens (AMB-1203 rule 4). A slot pointing at a
 * scene that is no longer installed falls back to the nearest earlier slot in
 * the day, then to `fallbackId`; when nothing resolves the result is null and
 * the screen keeps whatever it shows.
 */
export function resolveSceneForSlot(
  slots: Partial<Record<SceneSlot, string | null | undefined>>,
  hour: number,
  installedIds: string[],
  fallbackId?: string | null,
  hours: SlotHours = DEFAULT_SLOT_HOURS,
): { slot: SceneSlot; sceneId: string | null; viaFallback: boolean } {
  const slot = slotForHour(hour, hours)
  const installed = new Set(installedIds)
  const order = SCENE_SLOTS
  const startIndex = order.indexOf(slot)
  for (let step = 0; step < order.length; step++) {
    const candidateSlot = order[(startIndex - step + order.length) % order.length]!
    const candidate = slots[candidateSlot]
    if (candidate && installed.has(candidate)) {
      return { slot, sceneId: candidate, viaFallback: step > 0 }
    }
  }
  if (fallbackId && installed.has(fallbackId)) {
    return { slot, sceneId: fallbackId, viaFallback: true }
  }
  return { slot, sceneId: null, viaFallback: true }
}

/**
 * Reset (AMB-1205 rule 1): the factory document under the same id and name.
 * Tags, layout and theme references are dropped too — a reset scene must not
 * keep pointing at the layout of the scene it used to be.
 */
export function resetSceneToDefaults(scene: Scene): Scene {
  const fresh = createDefaultScene(scene.id, scene.name)
  return { ...fresh, v: scene.v }
}

/** Content hashes a scene references, for asset bookkeeping and cleanup. */
export function collectSceneAssets(scene: Scene): string[] {
  const hashes: string[] = []
  const bg = scene.background
  if (bg.kind === 'image') hashes.push(bg.assetHash)
  if (bg.kind === 'video') hashes.push(bg.assetHash, bg.posterHash)
  if (bg.kind === 'embed') hashes.push(bg.fallbackHash)
  return hashes
}

/**
 * Cleanup (AMB-1205 rule 2): drops references to assets this device no longer
 * has. An image, video or embed background whose bytes are missing becomes the
 * default gradient, so the screen still opens; the returned `missing` list
 * names every hash that was removed so the UI can say what happened.
 */
export function stripMissingAssets(
  scene: Scene,
  hasAsset: (hash: string) => boolean,
): { scene: Scene; missing: string[] } {
  const bg = scene.background
  const referenced = collectSceneAssets(scene)
  const missing = referenced.filter((hash) => !hasAsset(hash))
  if (missing.length === 0) return { scene, missing }
  if (bg.kind === 'image' || bg.kind === 'video' || bg.kind === 'embed') {
    const fallback = createDefaultScene(scene.id, scene.name).background
    return { scene: { ...scene, background: fallback }, missing }
  }
  return { scene, missing }
}

/**
 * True when the mixer in the scene would ask for more channels than the mixer
 * can run. The document schema caps this, so it only fires for a document that
 * bypassed validation; the scene list uses it to flag an imported scene.
 */
export function sceneExceedsMixerLimit(scene: Scene): boolean {
  return scene.mixer.channels.filter((c) => c.on).length > MIXER_LIMITS.maxChannels
}

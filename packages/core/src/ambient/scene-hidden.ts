/**
 * Hiding a scene from the list (spec 08 AMB-14100 to AMB-14104).
 *
 * A hidden scene is not a deleted one. It keeps its row, its name and its place
 * in the catalog order, and it keeps working: a session that already names it
 * plays it, and the record keeps its name. All this module does is decide what
 * the list shows, so every surface (list, switcher, session start) answers the
 * same question the same way instead of each filtering on its own.
 *
 * The hidden flag is a preference about the list, not about the scene, so it
 * lives in `scene_prefs` beside the scene row rather than in the shared scene
 * document: sharing a scene must not carry someone else's hidden flag with it.
 */

/** The only shape this module needs from a scene: its id, and its list order. */
export interface SceneListEntry {
  id: string
  sortOrder?: number
}

/**
 * Scenes the list shows, in the app's own order (AMB-13300 rule 1). The order
 * comes from the caller, which already has the catalog order; a hidden scene is
 * dropped from the list and never moved to the end of it, so unhiding puts it
 * back where it was (AMB-14100 rule 4, AMB-14102 rule 3).
 */
export function visibleScenes<T extends SceneListEntry>(
  scenes: readonly T[],
  hiddenIds: readonly string[],
): T[] {
  const hidden = new Set(hiddenIds)
  return scenes.filter((scene) => !hidden.has(scene.id))
}

/** Scenes the user hid, in the same order the list would show them (AMB-14102 rule 2). */
export function hiddenScenesInOrder<T extends SceneListEntry>(
  scenes: readonly T[],
  hiddenIds: readonly string[],
): T[] {
  const hidden = new Set(hiddenIds)
  return scenes.filter((scene) => hidden.has(scene.id))
}

/**
 * How many scenes are hidden. The list shows this number on its one control
 * (AMB-14102 rule 1) and nothing else counts hidden scenes (AMB-14100 rule 7).
 * A hidden id with no scene behind it (a scene deleted after it was hidden) is
 * not counted, so the number never promises a scene that is gone.
 */
export function hiddenSceneCount(
  scenes: readonly SceneListEntry[],
  hiddenIds: readonly string[],
): number {
  const present = new Set(scenes.map((scene) => scene.id))
  return hiddenIds.filter((id) => present.has(id)).length
}

/**
 * The scene a session runs, hidden or not (AMB-14101 rules 1 and 2).
 *
 * A session names its scene by id, and hiding that scene never swaps in another
 * one or asks the user to choose again: the answer is the scene itself, and the
 * caller has no reason to consult the hidden list before starting.
 */
export function sceneForSession<T extends { id: string }>(
  scenes: readonly T[],
  sceneId: string,
): T | undefined {
  return scenes.find((scene) => scene.id === sceneId)
}

/**
 * What a hide does to a scene (AMB-14104): the flag changes, nothing else does.
 * Returned as a fresh object so a caller cannot mutate the row it read.
 */
export function withSceneHidden<T extends { id: string }>(
  scene: T,
  hidden: boolean,
): T & { hidden: boolean } {
  return { ...scene, hidden }
}

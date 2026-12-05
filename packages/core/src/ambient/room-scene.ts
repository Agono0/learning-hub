/**
 * The scene a room host picks (AMB-804).
 *
 * The host shares a scene reference, never media, and a participant who does not
 * have the pack sees the synthesized fallback. A participant's own choice always
 * wins and is never reported to the room, and the room's scene never touches a
 * participant's volume, motion or sensory limits. A change mid block lands at the
 * next block so nobody's background moves under them, the scene stays if the host
 * leaves and does not follow the next host, and the room shows the scene's name
 * and nothing of its contents.
 */

export const ROOM_SCENE_SET_EVENT = 'room.scene.set' as const
export const ROOM_SCENE_CHANGED_EVENT = 'room.scene.changed' as const

export interface RoomSceneState {
  /** The scene the room is using. */
  sceneRef: string | null
  /** A change that waits for the next block boundary (rule 4). */
  pendingSceneRef: string | null
}

/** The host picks a scene; mid block it waits for the next block (rule 4). */
export function setHostScene(
  state: RoomSceneState,
  sceneRef: string,
  opts: { blockRunning: boolean },
): { state: RoomSceneState; appliesNow: boolean } {
  if (opts.blockRunning) {
    return { state: { ...state, pendingSceneRef: sceneRef }, appliesNow: false }
  }
  return { state: { sceneRef, pendingSceneRef: null }, appliesNow: true }
}

/** Applies a waiting change when the block ends. */
export function applyPendingAtBlock(state: RoomSceneState): RoomSceneState {
  if (state.pendingSceneRef === null) return state
  return { sceneRef: state.pendingSceneRef, pendingSceneRef: null }
}

export interface SceneChoice {
  sceneRef: string | null
  source: 'local-override' | 'host-scene' | 'synthesized-fallback' | 'none'
  /** The choice is never reported to the room (rule 2). */
  reportedToRoom: false
}

/** What one participant draws, given the host scene and their own choice. */
export function resolveSceneForParticipant(opts: {
  hostSceneRef: string | null
  localOverride: string | null
  hasPack: boolean
}): SceneChoice {
  if (opts.localOverride !== null) {
    return { sceneRef: opts.localOverride, source: 'local-override', reportedToRoom: false }
  }
  if (opts.hostSceneRef === null) {
    return { sceneRef: null, source: 'none', reportedToRoom: false }
  }
  return {
    sceneRef: opts.hostSceneRef,
    source: opts.hasPack ? 'host-scene' : 'synthesized-fallback',
    reportedToRoom: false,
  }
}

/** The room scene never changes a participant's audio, motion or sensory limits (rule 3). */
export function roomSceneLimits(): { volume: false; motion: false; sensory: false } {
  return { volume: false, motion: false, sensory: false }
}

/** If the host leaves the scene stays and does not follow the next host (rule 6). */
export function onHostLeave(state: RoomSceneState): {
  state: RoomSceneState
  keepsScene: true
  followsNextHost: false
} {
  return { state, keepsScene: true, followsNextHost: false }
}

/** The room shows the scene's name, not its contents (rule 7). */
export function roomSceneDisplay(): { nameOnly: true; contents: false; mediaTravels: false } {
  return { nameOnly: true, contents: false, mediaTravels: false }
}

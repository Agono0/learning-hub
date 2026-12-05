/**
 * The room strip on the scene screen (unit T7): which scene this person draws, and what the
 * room connection is doing. A thin composition of the host-scene rules and the reconnection
 * plan, so the panel renders one value and the two cannot disagree.
 */
import {
  applyPendingAtBlock,
  resolveSceneForParticipant,
  roomSceneDisplay,
  setHostScene,
  type RoomSceneState,
  type SceneChoice,
} from './room-scene'
import {
  connectionPlan,
  personalSessionUnaffected,
  resyncTimer,
  roomError,
  type ConnectionPlan,
} from './room-connection'

export interface RoomViewInput {
  room: RoomSceneState
  /** The scene ids that are installed on this device, packs included. */
  installedSceneIds: readonly string[]
  localOverride: string | null
  connection: { attempt: number; userLeft: boolean; roomClosedWhileOffline: boolean }
  serverRemainingMs?: number
  errorCode?: string
}

export interface RoomView {
  scene: SceneChoice
  /** The name shown to the room: a scene name and nothing of its contents. */
  display: ReturnType<typeof roomSceneDisplay>
  connection: ConnectionPlan
  personal: ReturnType<typeof personalSessionUnaffected>
  resync: ReturnType<typeof resyncTimer> | null
  error: ReturnType<typeof roomError> | null
}

export function roomView(input: RoomViewInput): RoomView {
  const hasPack =
    input.room.sceneRef === null ? false : input.installedSceneIds.includes(input.room.sceneRef)
  return {
    scene: resolveSceneForParticipant({
      hostSceneRef: input.room.sceneRef,
      localOverride: input.localOverride,
      hasPack,
    }),
    display: roomSceneDisplay(),
    connection: connectionPlan(input.connection),
    personal: personalSessionUnaffected(),
    resync: input.serverRemainingMs === undefined ? null : resyncTimer(input.serverRemainingMs),
    error: input.errorCode === undefined ? null : roomError(input.errorCode),
  }
}

/** The host picks a scene, and the block boundary applies a waiting one. */
export function hostPicks(
  room: RoomSceneState,
  sceneRef: string,
  blockRunning: boolean,
): { room: RoomSceneState; appliesNow: boolean } {
  const out = setHostScene(room, sceneRef, { blockRunning })
  return { room: out.state, appliesNow: out.appliesNow }
}

export function blockEnds(room: RoomSceneState): RoomSceneState {
  return applyPendingAtBlock(room)
}

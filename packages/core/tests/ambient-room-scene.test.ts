import { describe, expect, it } from 'vitest'
import {
  ROOM_SCENE_CHANGED_EVENT,
  ROOM_SCENE_SET_EVENT,
  applyPendingAtBlock,
  onHostLeave,
  resolveSceneForParticipant,
  roomSceneDisplay,
  roomSceneLimits,
  setHostScene,
} from '../src/ambient/room-scene'

describe('room scene chosen by the host (AMB-804)', () => {
  it('applies a host change immediately when no block is running', () => {
    expect(ROOM_SCENE_SET_EVENT).toBe('room.scene.set')
    expect(ROOM_SCENE_CHANGED_EVENT).toBe('room.scene.changed')
    const out = setHostScene({ sceneRef: null, pendingSceneRef: null }, 'scene-rain', {
      blockRunning: false,
    })
    expect(out.appliesNow).toBe(true)
    expect(out.state).toEqual({ sceneRef: 'scene-rain', pendingSceneRef: null })
  })

  it('waits for the next block when a change lands mid block', () => {
    const out = setHostScene({ sceneRef: 'scene-rain', pendingSceneRef: null }, 'scene-night', {
      blockRunning: true,
    })
    expect(out.appliesNow).toBe(false)
    expect(out.state).toEqual({ sceneRef: 'scene-rain', pendingSceneRef: 'scene-night' })
    expect(applyPendingAtBlock(out.state)).toEqual({
      sceneRef: 'scene-night',
      pendingSceneRef: null,
    })
    expect(applyPendingAtBlock({ sceneRef: 'a', pendingSceneRef: null })).toEqual({
      sceneRef: 'a',
      pendingSceneRef: null,
    })
  })

  it('lets a local override win without telling the room', () => {
    const choice = resolveSceneForParticipant({
      hostSceneRef: 'scene-rain',
      localOverride: 'scene-mine',
      hasPack: true,
    })
    expect(choice).toEqual({
      sceneRef: 'scene-mine',
      source: 'local-override',
      reportedToRoom: false,
    })
  })

  it('falls back to synthesis when the participant lacks the pack', () => {
    expect(
      resolveSceneForParticipant({
        hostSceneRef: 'scene-rain',
        localOverride: null,
        hasPack: false,
      }),
    ).toEqual({ sceneRef: 'scene-rain', source: 'synthesized-fallback', reportedToRoom: false })
    expect(
      resolveSceneForParticipant({ hostSceneRef: 'scene-rain', localOverride: null, hasPack: true })
        .source,
    ).toBe('host-scene')
    expect(
      resolveSceneForParticipant({ hostSceneRef: null, localOverride: null, hasPack: true }).source,
    ).toBe('none')
  })

  it('never changes a participant audio, motion or sensory limits', () => {
    expect(roomSceneLimits()).toEqual({ volume: false, motion: false, sensory: false })
  })

  it('keeps the scene when the host leaves and does not follow the next host', () => {
    const out = onHostLeave({ sceneRef: 'scene-rain', pendingSceneRef: null })
    expect(out.keepsScene).toBe(true)
    expect(out.followsNextHost).toBe(false)
    expect(out.state.sceneRef).toBe('scene-rain')
  })

  it('shows the name only and sends no media', () => {
    expect(roomSceneDisplay()).toEqual({ nameOnly: true, contents: false, mediaTravels: false })
  })
})

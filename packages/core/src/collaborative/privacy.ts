/**
 * Presence privacy (spec COL-015). Three independent switches decide what a participant shares:
 * whether they appear in the list, whether their cursor is shared, whether their current block is
 * shared. This file is the one place that applies them, so the server strips what a user has turned
 * off before anything leaves the room, and no later code has to remember to.
 *
 * Edits are not presence. Hiding never stops an operation from applying.
 */

export interface PresenceSettings {
  /** Show me in participant lists. */
  visible: boolean
  /** Share my cursor position. */
  cursor: boolean
  /** Share my current block. */
  block: boolean
}

/** All on, the default for a page the user can write to. */
export const DEFAULT_PRESENCE_SETTINGS: PresenceSettings = {
  visible: true,
  cursor: true,
  block: true,
}

export type PageRole = 'write' | 'read'

export interface CollabPresenceState {
  sessionId: string
  userId: string
  name: string
  /** `viewing` or `editing`, the coarse state every shared participant carries. */
  activity: 'viewing' | 'editing'
  cursor?: { blockId: string; offset: number } | null
  /** The block the participant is working in. */
  blockId?: string | null
}

/**
 * What other people may see of a participant, or null when they may see nothing. A hidden user is
 * absent from lists and cursors entirely. A read-only user never shares a current block, whatever
 * their switches say: they are `viewing`, and that is all.
 */
export function stripPresence(
  state: CollabPresenceState,
  settings: PresenceSettings,
  role: PageRole,
): CollabPresenceState | null {
  if (!settings.visible) return null
  const out: CollabPresenceState = {
    sessionId: state.sessionId,
    userId: state.userId,
    name: state.name,
    activity: role === 'read' ? 'viewing' : state.activity,
  }
  if (role === 'write' && settings.cursor && state.cursor) out.cursor = state.cursor
  if (role === 'write' && settings.block && state.blockId) out.blockId = state.blockId
  return out
}

/** Apply `stripPresence` to a room. Hidden users drop out; the order of the rest is kept. */
export function visibleParticipants(
  room: readonly { state: CollabPresenceState; settings: PresenceSettings; role: PageRole }[],
): CollabPresenceState[] {
  const out: CollabPresenceState[] = []
  for (const p of room) {
    const s = stripPresence(p.state, p.settings, p.role)
    if (s) out.push(s)
  }
  return out
}

/**
 * The header icon shows when the viewer's own presence is hidden, so an empty list is not a
 * mystery: true when any of the three switches is off.
 */
export function presenceIsHidden(settings: PresenceSettings): boolean {
  return !settings.visible || !settings.cursor || !settings.block
}

/**
 * The empty-state message key for the participant list. `presence_hidden` when the viewer is the
 * only one in the room and has hidden themselves; `alone` when they are alone and visible; `null`
 * when there are others to show.
 */
export function participantListEmptyState(
  shown: readonly CollabPresenceState[],
  viewerSettings: PresenceSettings,
): 'presence_hidden' | 'alone' | null {
  if (shown.length > 0) return null
  return viewerSettings.visible ? 'alone' : 'presence_hidden'
}

/**
 * The row a server may keep for routing a hidden user's operations. It carries no cursor and no
 * block, because the spec lets it keep only what routing needs.
 */
export function routingRow(state: CollabPresenceState): { sessionId: string; userId: string } {
  return { sessionId: state.sessionId, userId: state.userId }
}

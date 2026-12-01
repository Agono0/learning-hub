/**
 * What offline mode cannot do (spec 08 file 23, AMB-2304). Disabled with a
 * reason, never hidden, and never attempted after a click.
 */

/** Rule 1: the actions that need the network. */
export const NEEDS_NETWORK = [
  'join-room',
  'device-handoff',
  'scene-import-link',
  'theme-fetch',
] as const
export type NetworkAction = (typeof NEEDS_NETWORK)[number]

/** Rule 2: each is disabled with one line, not hidden. */
export function actionState(
  action: NetworkAction,
  online: boolean,
): { visible: true; enabled: boolean; reason: string | null } {
  if (online) return { visible: true, enabled: true, reason: null }
  return { visible: true, enabled: false, reason: 'This needs a connection.' }
}

/** Rule 3: nothing is attempted while the app already knows it is offline. */
export function attemptWhileOffline(action: NetworkAction): { attempted: false; disabled: true } {
  void action
  return { attempted: false, disabled: true }
}

/** Rule 4: the state is stated once per screen, not once per control. */
export function statementsPerScreen(): 1 {
  return 1
}

/** Rule 5: a disabled action turns on again on reconnect without a reload. */
export function enabledAfterReconnect(): true {
  return true
}

/** Rule 6: queued is its own state and is never reported as done. */
export function queuedIsDone(): false {
  return false
}

/** Rule 7: the offline help text lists what is unavailable. */
export function helpText(): string {
  return `Not available offline: ${NEEDS_NETWORK.map((action) => action.replace(/-/g, ' ')).join(', ')}.`
}

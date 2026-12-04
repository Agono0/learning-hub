/**
 * Message keys owned by the start path of the focus screen (spec 08 file 27, AMB-2704 and AMB-2706):
 * what a start says when the device is not ready, and what a discard says when it is refused or
 * when it leaves a room. Add this lane's keys here, in both locales, and nowhere else. Keys must be
 * unique across the whole catalog (tests/i18n-lanes.test.ts).
 *
 * The sentences are true of the state that produces them: `audioBlocked` covers both a device that
 * reports itself silent and a browser that needs a tap, so neither says "tap" and neither promises a
 * sound. `offline` says the session is kept on this device, which is what the 15 s snapshot and the
 * restore offer do, not that a queue exists that does not.
 */
export const en: Record<string, string> = {
  'focStart.start.audioBlocked':
    'Sound is blocked here. The session runs silently until you allow it.',
  'focStart.start.audioFailed': 'Sound could not start. The session runs silently.',
  'focStart.start.offline':
    'You are offline. This session is kept on this device and syncs when you are back.',
  'focStart.start.plannerLoading': 'Your plan is still loading. A plain session can start now.',
  'focStart.start.sceneFailed': 'That scene could not load. The default scene is playing.',
  'focStart.start.retry': 'Try again',

  'focStart.discard.refusedStrictLock':
    'A strict focus lock is running. End the session from the lock screen instead.',
  'focStart.discard.roomLeft': 'You left the room.',
}

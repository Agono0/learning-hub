/**
 * What do not disturb does not do (spec 08 file 34, AMB-3206). The app quiets
 * itself and nothing else, and says so once.
 */

/** Rule 2, 4 and 5: the wording is checked against the prohibited claims. */
export const PROHIBITED_CLAIMS = [
  'distraction free',
  'distraction-free',
  'uninterrupted',
  'protected session',
  'blocks other apps',
  'silences your phone',
]

/** Rules 1 and 6: one line of help on the start screen, not a modal. */
export const DND_STATEMENT =
  'This setting quiets this app only. Your phone and other apps keep their own settings.'

export function whereShown(): 'start-screen-help' {
  return 'start-screen-help'
}

/** Rule 3: no device notification permission is ever requested. */
export function requestsDevicePermission(): false {
  return false
}

/** Rule 7: no device notification API is called. */
export function callsDeviceNotificationApi(): false {
  return false
}

export function wordingCheck(copy: string): { clean: boolean; found: string[] } {
  const lowered = copy.toLowerCase()
  const found = PROHIBITED_CLAIMS.filter((claim) => lowered.includes(claim))
  return { clean: found.length === 0, found }
}

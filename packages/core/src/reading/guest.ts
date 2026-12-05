/**
 * Reading on a shared or borrowed device (spec 18/09 RDX-008).
 *
 * A guest session opens what is already on the device and what a link shares, reads it, and leaves nothing behind.
 * Positions, statistics, annotations and cards are all off for a guest, because the next person to open the app is
 * not the person who left those marks. Downloads and cached images are cleared on sign-out with a progress line, and
 * the sign-in screen says the rule out loud rather than leaving it to be discovered.
 */

export type SessionKind = 'account' | 'guest'

export type OpenSource = 'device' | 'link' | 'accountOnly'

export type WriteKind = 'position' | 'statistics' | 'annotation' | 'card'

export interface Session {
  kind: SessionKind
}

export function guestSession(): Session {
  return { kind: 'guest' }
}

/** A guest opens files on the device and files shared by link; anything that needs the account is closed. */
export function mayOpen(session: Session, source: OpenSource): boolean {
  if (session.kind === 'account') return true
  return source === 'device' || source === 'link'
}

/** A guest writes nothing that would outlive the session. */
export function mayWrite(session: Session, kind: WriteKind): boolean {
  void kind
  return session.kind === 'account'
}

export interface SignOutResult {
  /** What is removed from the device, so the next person finds nothing. */
  cleared: string[]
  progressKey: string
  noteKey: string
}

export const GUEST_ARTIFACTS: readonly string[] = [
  'downloads',
  'cachedImages',
  'sessionToken',
  'readerState',
]

export function onSignOut(session: Session): SignOutResult {
  if (session.kind !== 'guest') {
    return { cleared: [], progressKey: 'l6.guest.nothingToClear', noteKey: 'l6.guest.signedOut' }
  }
  return {
    cleared: [...GUEST_ARTIFACTS],
    progressKey: 'l6.guest.clearing',
    noteKey: 'l6.guest.cleared',
  }
}

/** The banner in the reader and the line on the sign-in screen both say the same thing. */
export function bannerKey(): string {
  return 'l6.guest.banner'
}

export function signInCopyKey(): string {
  return 'l6.guest.signInNote'
}

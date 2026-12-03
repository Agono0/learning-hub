/**
 * Learning HUB — service worker updates without surprise (PWS-003).
 *
 * The shipped worker calls `skipWaiting()` on install and `clients.claim()` on
 * activate, so a new version takes over open tabs at once. With content-hashed
 * assets that can hand a tab a bundle it did not load, in the middle of a
 * capture or a reading session.
 *
 * This module owns the decision instead: a waiting worker is announced, never
 * applied by itself, and a reload only happens when the reader asks and nothing
 * is in flight. The worker and the cache list stay in `apps/web/public/sw.js`;
 * this module only decides, and names the message the page posts.
 */

/** The message the page posts to a waiting worker to let it take over. */
export const SKIP_WAITING = 'SKIP_WAITING'

/**
 * Cache name prefix the worker keeps; anything else is removed on activate.
 *
 * It has to be the version `apps/web/public/sw.js` actually runs, and the worker
 * cannot import it (a service worker is a plain script with no module graph), so
 * the value lives here and `apps/web/tests/sw-cache-version.test.ts` reads the
 * worker's `VERSION` literal and asserts the two agree. Without that test the
 * next version bump drifts them apart and `cachesToDelete()` starts calling
 * every live cache deletable.
 */
export const CACHE_PREFIX = 'lh-sw-v2'

export interface SwState {
  /** A new worker finished installing and is waiting. */
  waiting: boolean
  /** Version string of the worker that is waiting, when known. */
  waitingVersion?: string
  /** The worker registration failed (offline, blocked, unsupported). */
  registrationFailed?: boolean
  /** Version currently controlling the page, when known. */
  activeVersion?: string
}

export interface SessionState {
  /** A draft has unsaved text. */
  dirtyDraft: boolean
  /** A reading session is open. */
  readingSessionOpen: boolean
}

export interface UpdateDecision {
  /** Show the polite "an update is ready" banner. */
  banner: boolean
  /** Catalog key for the banner text. */
  bannerKey: string
  /** The app may reload itself. Always false: only the reader reloads. */
  autoReload: false
  /** The Reload action is offered but will wait for the reader to finish. */
  reloadDeferred: boolean
}

/**
 * Decides what the page shows. A waiting worker always gets a banner, and a
 * dirty draft or an open reading session only defers the reload the reader
 * would trigger, never suppresses the notice.
 */
export function decideUpdate(state: SwState, session: SessionState): UpdateDecision {
  const banner = state.waiting
  return {
    banner,
    bannerKey: 'pws.update.ready',
    autoReload: false,
    reloadDeferred: banner && (session.dirtyDraft || session.readingSessionOpen),
  }
}

/** True only when nothing is in flight, so a reload cannot lose work. */
export function canReloadNow(session: SessionState): boolean {
  return !session.dirtyDraft && !session.readingSessionOpen
}

/** The message the page posts; the worker activates on it. */
export function skipWaitingMessage(): { type: string } {
  return { type: SKIP_WAITING }
}

/**
 * Cache names to delete on activate: everything that does not belong to the
 * current version. The worker performs the deletion; this names the set.
 */
export function cachesToDelete(
  names: readonly string[],
  currentVersion: string = CACHE_PREFIX,
): string[] {
  return names.filter((name) => !name.startsWith(currentVersion))
}

/**
 * The Offline settings row (rule 7). A failed registration is a state the
 * reader can see, not only a console warning.
 */
export interface RegistrationRow {
  ok: boolean
  statusKey: string
  versionLabel: string
}

export function registrationRow(state: SwState): RegistrationRow {
  if (state.registrationFailed) {
    return { ok: false, statusKey: 'pws.registration.failed', versionLabel: '' }
  }
  return {
    ok: true,
    statusKey: state.waiting ? 'pws.registration.waiting' : 'pws.registration.ready',
    versionLabel: state.activeVersion ?? '',
  }
}

/** Announced once per waiting worker, politely, never as an alert. */
export function updateAnnouncement(state: SwState): string | undefined {
  if (!state.waiting) return undefined
  return 'pws.update.announced'
}

/**
 * The join frame a study room socket sends on every open.
 *
 * One frame per open, built in one place. The assertion is single use on the server, so it goes
 * out on the first open only; a later open (a reconnect) asks for a fresh one first and falls back
 * to an anonymous join when it cannot get one.
 */

export interface JoinIdentity {
  userId?: string
  alias?: string
}

export interface JoinFrame {
  type: 'join'
  assertion?: unknown
  participant: {
    id: string
    alias: string
    status: 'studying'
    streak: number
    cardsReviewed: number
  }
}

export function buildJoinFrame(
  identity: JoinIdentity | undefined,
  assertion?: unknown,
  now: number = Date.now(),
): JoinFrame {
  return {
    type: 'join',
    ...(assertion ? { assertion } : {}),
    participant: {
      id: identity?.userId ?? `usr_${now}`,
      alias: identity?.alias ?? 'Learner',
      status: 'studying',
      streak: 1,
      cardsReviewed: 0,
    },
  }
}

export interface OpenJoinerOptions {
  identity: JoinIdentity | undefined
  /** The assertion the server gave for the first connection, when it gave one. */
  initialAssertion?: unknown
  /** Asks the server for a new assertion for later opens. */
  fetchAssertion: () => Promise<unknown>
}

/** Returns the function to call on every socket open; it sends exactly one join frame per call. */
export function createOpenJoiner(
  options: OpenJoinerOptions,
): (send: (f: JoinFrame) => void) => Promise<void> {
  let first = true
  return async (send) => {
    let assertion: unknown
    if (first) {
      first = false
      assertion = options.initialAssertion
    } else {
      try {
        assertion = await options.fetchAssertion()
      } catch {
        assertion = undefined
      }
    }
    send(buildJoinFrame(options.identity, assertion))
  }
}

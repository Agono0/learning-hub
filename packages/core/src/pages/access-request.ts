/**
 * Request access flow (spec PGS-323).
 *
 * A person who opens a page they cannot read asks for access. The no access
 * screen shows the page exists only when the viewer holds a link to it, and never
 * shows its title. A request carries the level asked for and an optional note up
 * to 300 characters. The owner and the managers hear about it, and the first one
 * to decide closes it for everyone. An approval sets the level the approver
 * chose, which can differ from the request. A denial sends one neutral message
 * and the person cannot ask again for 24 hours. A request expires after 14 days
 * and the person is told. A person holds one open request per page.
 */
import type { ShareLevel } from './share-levels'

/** Longest note on a request. */
export const REQUEST_NOTE_MAX = 300

/** A request expires after 14 days. */
export const REQUEST_TTL_MS = 14 * 86_400_000

/** After a denial the person waits 24 hours before asking again. */
export const REQUEST_COOLDOWN_MS = 86_400_000

/** Values a refusal names in its sentence; the catalog holds the words around them. */
export type RefusalParams = Readonly<Record<string, string | number>>

export type RequestState = 'open' | 'approved' | 'denied' | 'expired'

export interface AccessRequest {
  id: string
  pageId: string
  userId: string
  level: ShareLevel
  note: string
  state: RequestState
  createdAt: number
  decidedBy: string | null
  decidedAt: number | null
}

export interface NoAccessScreen {
  /** True only when the viewer already holds a link to the page. */
  showExistence: boolean
  /** The title is never shown on the no access screen. */
  title: string | null
}

export function noAccessScreen(input: { hasLink: boolean }): NoAccessScreen {
  return { showExistence: input.hasLink, title: null }
}

export type CreateRequestResult =
  | { ok: true; request: AccessRequest }
  | {
      ok: false
      key:
        'access.request.note-too-long' | 'access.request.already-open' | 'access.request.cooldown'
      /** The numbers the refusal's sentence names, so the screen never hardcodes them. */
      params?: RefusalParams
    }

/** One open request per page, and a denial blocks a new one for 24 hours. */
export function createRequest(input: {
  id: string
  pageId: string
  userId: string
  level: ShareLevel
  note: string
  at: number
  existing: readonly AccessRequest[]
}): CreateRequestResult {
  if ([...input.note].length > REQUEST_NOTE_MAX) {
    return { ok: false, key: 'access.request.note-too-long', params: { max: REQUEST_NOTE_MAX } }
  }
  const mine = input.existing.filter(
    (request) => request.pageId === input.pageId && request.userId === input.userId,
  )
  if (mine.some((request) => request.state === 'open')) {
    return { ok: false, key: 'access.request.already-open' }
  }
  const denied = mine
    .filter((request) => request.state === 'denied' && request.decidedAt !== null)
    .sort((a, b) => (b.decidedAt ?? 0) - (a.decidedAt ?? 0))[0]
  if (denied && denied.decidedAt !== null && input.at - denied.decidedAt < REQUEST_COOLDOWN_MS) {
    return {
      ok: false,
      key: 'access.request.cooldown',
      params: { hours: REQUEST_COOLDOWN_MS / 3_600_000 },
    }
  }
  return {
    ok: true,
    request: {
      id: input.id,
      pageId: input.pageId,
      userId: input.userId,
      level: input.level,
      note: [...input.note].slice(0, REQUEST_NOTE_MAX).join(''),
      state: 'open',
      createdAt: input.at,
      decidedBy: null,
      decidedAt: null,
    },
  }
}

export type DecideResult =
  | { ok: true; request: AccessRequest; level: ShareLevel }
  | { ok: false; key: 'access.request.closed' | 'access.request.expired'; params?: RefusalParams }

/**
 * The first decision closes the request for every other manager, and the
 * approver's level wins over the requested one.
 */
export function decideRequest(input: {
  request: AccessRequest
  approverId: string
  approve: boolean
  level: ShareLevel
  at: number
}): DecideResult {
  if (input.request.state !== 'open') return { ok: false, key: 'access.request.closed' }
  if (input.at > input.request.createdAt + REQUEST_TTL_MS) {
    return {
      ok: false,
      key: 'access.request.expired',
      params: { days: REQUEST_TTL_MS / 86_400_000 },
    }
  }
  const level = input.approve ? input.level : input.request.level
  return {
    ok: true,
    request: {
      ...input.request,
      state: input.approve ? 'approved' : 'denied',
      decidedBy: input.approverId,
      decidedAt: input.at,
    },
    level,
  }
}

/** Requests past 14 days become expired, and the returned list is who to tell. */
export function expireRequests(
  requests: readonly AccessRequest[],
  nowMs: number,
): { requests: AccessRequest[]; expired: AccessRequest[] } {
  const expired: AccessRequest[] = []
  const next = requests.map((request) => {
    if (request.state !== 'open') return request
    if (nowMs <= request.createdAt + REQUEST_TTL_MS) return request
    const stale: AccessRequest = { ...request, state: 'expired' }
    expired.push(stale)
    return stale
  })
  return { requests: next, expired }
}

export interface RequestRow {
  id: string
  userId: string
  createdAt: number
  level: ShareLevel
  state: RequestState
}

/** The dialog lists requests with the requester and the time, newest first. */
export function requestList(requests: readonly AccessRequest[]): RequestRow[] {
  return [...requests]
    .sort((a, b) => b.createdAt - a.createdAt)
    .map((request) => ({
      id: request.id,
      userId: request.userId,
      createdAt: request.createdAt,
      level: request.level,
      state: request.state,
    }))
}

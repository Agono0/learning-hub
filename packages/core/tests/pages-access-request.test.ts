import { describe, expect, it } from 'vitest'
import {
  REQUEST_COOLDOWN_MS,
  REQUEST_NOTE_MAX,
  REQUEST_TTL_MS,
  createRequest,
  decideRequest,
  expireRequests,
  noAccessScreen,
  requestList,
  type AccessRequest,
} from '../src/pages/access-request'

function request(overrides: Partial<AccessRequest> = {}): AccessRequest {
  return {
    id: 'r1',
    pageId: 'p1',
    userId: 'u1',
    level: 'view',
    note: '',
    state: 'open',
    createdAt: 0,
    decidedBy: null,
    decidedAt: null,
    ...overrides,
  }
}

describe('the no access screen', () => {
  it('shows the page exists only with a link and never shows the title', () => {
    expect(noAccessScreen({ hasLink: true })).toEqual({ showExistence: true, title: null })
    expect(noAccessScreen({ hasLink: false })).toEqual({ showExistence: false, title: null })
  })
})

describe('requesting access', () => {
  it('keeps a note up to 300 characters and refuses a longer one', () => {
    const ok = createRequest({
      id: 'r1',
      pageId: 'p1',
      userId: 'u1',
      level: 'comment',
      note: 'x'.repeat(REQUEST_NOTE_MAX),
      at: 0,
      existing: [],
    })
    expect(ok.ok).toBe(true)
    const long = createRequest({
      id: 'r2',
      pageId: 'p1',
      userId: 'u1',
      level: 'comment',
      note: 'x'.repeat(REQUEST_NOTE_MAX + 1),
      at: 0,
      existing: [],
    })
    expect(long).toEqual({
      ok: false,
      key: 'access.request.note-too-long',
      params: { max: REQUEST_NOTE_MAX },
    })
  })

  it('allows one open request per page', () => {
    const result = createRequest({
      id: 'r2',
      pageId: 'p1',
      userId: 'u1',
      level: 'view',
      note: '',
      at: 10,
      existing: [request()],
    })
    expect(result).toEqual({ ok: false, key: 'access.request.already-open' })
  })

  it('blocks a new request for 24 hours after a denial, then allows it', () => {
    const denied = request({ state: 'denied', decidedBy: 'owner', decidedAt: 1000 })
    const tooSoon = createRequest({
      id: 'r2',
      pageId: 'p1',
      userId: 'u1',
      level: 'view',
      note: '',
      at: 1000 + REQUEST_COOLDOWN_MS - 1,
      existing: [denied],
    })
    expect(tooSoon).toEqual({
      ok: false,
      key: 'access.request.cooldown',
      params: { hours: REQUEST_COOLDOWN_MS / 3_600_000 },
    })
    const later = createRequest({
      id: 'r3',
      pageId: 'p1',
      userId: 'u1',
      level: 'view',
      note: '',
      at: 1000 + REQUEST_COOLDOWN_MS,
      existing: [denied],
    })
    expect(later.ok).toBe(true)
  })
})

describe('deciding a request', () => {
  it('closes the request on the first decision and keeps the approver level', () => {
    const decided = decideRequest({
      request: request({ level: 'view' }),
      approverId: 'owner',
      approve: true,
      level: 'comment',
      at: 500,
    })
    expect(decided.ok).toBe(true)
    if (!decided.ok) return
    expect(decided.request.state).toBe('approved')
    expect(decided.request.decidedBy).toBe('owner')
    expect(decided.level).toBe('comment')
  })

  it('refuses a second decision and a request past its 14 days', () => {
    expect(
      decideRequest({
        request: request({ state: 'approved', decidedBy: 'owner', decidedAt: 1 }),
        approverId: 'other',
        approve: true,
        level: 'view',
        at: 2,
      }),
    ).toEqual({ ok: false, key: 'access.request.closed' })
    expect(
      decideRequest({
        request: request({ createdAt: 0 }),
        approverId: 'owner',
        approve: true,
        level: 'view',
        at: REQUEST_TTL_MS + 1,
      }),
    ).toEqual({ ok: false, key: 'access.request.expired', params: { days: 14 } })
  })

  it('expires open requests after 14 days and reports who to tell', () => {
    const open = request({ id: 'r1', createdAt: 0 })
    const fresh = request({ id: 'r2', createdAt: REQUEST_TTL_MS - 1 })
    const result = expireRequests([open, fresh], REQUEST_TTL_MS + 5)
    expect(result.expired.map((entry) => entry.id)).toEqual(['r1'])
    expect(result.requests.find((entry) => entry.id === 'r2')?.state).toBe('open')
  })

  it('lists requests newest first with the requester and the time', () => {
    const list = requestList([
      request({ id: 'a', createdAt: 1 }),
      request({ id: 'b', createdAt: 5 }),
    ])
    expect(list.map((entry) => entry.id)).toEqual(['b', 'a'])
    expect(list[0]?.userId).toBe('u1')
  })
})

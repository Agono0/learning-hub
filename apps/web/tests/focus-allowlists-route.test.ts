import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  authStub,
  get,
  invitesStub,
  post,
  principalsStub,
  requirePrincipal,
  reviewServiceStub,
} from './helpers/route-stubs'

const repo = vi.hoisted(() => ({
  createFocusAllowlist: vi.fn(),
  listFocusAllowlists: vi.fn(),
  updateFocusAllowlist: vi.fn(),
  deleteFocusAllowlist: vi.fn(),
}))
vi.mock('@learning-hub/db/repos/invites', () => invitesStub())
vi.mock('@learning-hub/db/repos/principals', () => principalsStub())
vi.mock('@learning-hub/db/review-service', () => reviewServiceStub())
vi.mock('@/lib/auth', () => authStub)

vi.mock('@learning-hub/db/repos/focus-lock', () => repo)

import { GET, POST } from '@/server/handlers/focus/allowlists/route'
import { DELETE, PUT } from '@/server/handlers/focus/allowlists/[id]/route'

const ctx = (id: string) => ({ params: Promise.resolve({ id }) })
const put = (body: unknown) =>
  new Request('http://localhost/api/focus/allowlists/1', {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
const del = () => new Request('http://localhost/api/focus/allowlists/1', { method: 'DELETE' })

describe('/api/focus/allowlists', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('GET needs content.read and lists presets', async () => {
    repo.listFocusAllowlists.mockReturnValue([{ id: 1, name: 'preset-zq1' }])
    const res = await GET(get('/api/focus/allowlists'), {})
    expect(requirePrincipal.mock.calls[0]![1]).toEqual({ capability: 'content.read' })
    // The list read is the caller's own: the route passes the principal's actor, not a bare call.
    expect(repo.listFocusAllowlists).toHaveBeenCalledWith({ actorId: 'test-actor' })
    expect(await res.json()).toEqual({ ok: true, allowlists: [{ id: 1, name: 'preset-zq1' }] })
  })

  it('POST needs study.state, applies schema defaults and answers 201', async () => {
    repo.createFocusAllowlist.mockReturnValue({ id: 7, name: 'Deep work' })
    const res = await POST(post('/api/focus/allowlists', { name: '  Deep work  ' }), {})
    expect(requirePrincipal.mock.calls[0]![1]).toEqual({ capability: 'study.state' })
    expect(repo.createFocusAllowlist).toHaveBeenCalledWith(
      { name: 'Deep work', domains: [], apps: [], isDefault: false },
      { actorId: 'test-actor' },
    )
    expect(res.status).toBe(201)
  })

  it('POST refuses an empty name with 400 and never calls the repo', async () => {
    const res = await POST(post('/api/focus/allowlists', { name: '   ' }), {})
    expect(res.status).toBe(400)
    expect(repo.createFocusAllowlist).not.toHaveBeenCalled()
  })

  it('POST turns a repo failure into a 400 with its message', async () => {
    repo.createFocusAllowlist.mockImplementation(() => {
      throw new Error('name already used')
    })
    const res = await POST(post('/api/focus/allowlists', { name: 'x' }), {})
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ ok: false, error: 'name already used' })
  })
})

describe('/api/focus/allowlists/[id]', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('PUT and DELETE need study.state', async () => {
    repo.updateFocusAllowlist.mockReturnValue({ id: 1 })
    repo.deleteFocusAllowlist.mockReturnValue(true)
    await PUT(put({ name: 'a' }), ctx('1'))
    await DELETE(del(), ctx('1'))
    expect(requirePrincipal.mock.calls.map((c) => c[1])).toEqual([
      { capability: 'study.state' },
      { capability: 'study.state' },
    ])
  })

  it('a non-numeric or zero id is a 400 before the repo is touched', async () => {
    for (const id of ['abc', '0', '']) {
      expect((await PUT(put({ name: 'a' }), ctx(id))).status).toBe(400)
      expect((await DELETE(del(), ctx(id))).status).toBe(400)
    }
    expect(repo.updateFocusAllowlist).not.toHaveBeenCalled()
    expect(repo.deleteFocusAllowlist).not.toHaveBeenCalled()
  })

  it('PUT takes a partial body and passes only the fields given', async () => {
    repo.updateFocusAllowlist.mockReturnValue({ id: 1, name: 'renamed' })
    const res = await PUT(put({ name: 'renamed' }), ctx('1'))
    expect(res.status).toBe(200)
    expect(repo.updateFocusAllowlist.mock.calls[0]![0]).toBe(1)
    expect(repo.updateFocusAllowlist.mock.calls[0]![2]).toEqual({ actorId: 'test-actor' })
  })

  it('PUT and DELETE answer 404 for a preset that does not exist', async () => {
    repo.updateFocusAllowlist.mockReturnValue(undefined)
    repo.deleteFocusAllowlist.mockReturnValue(false)
    expect((await PUT(put({ name: 'a' }), ctx('9'))).status).toBe(404)
    expect((await DELETE(del(), ctx('9'))).status).toBe(404)
  })

  it('DELETE answers ok when it removed one', async () => {
    repo.deleteFocusAllowlist.mockReturnValue(true)
    const res = await DELETE(del(), ctx('3'))
    expect(repo.deleteFocusAllowlist).toHaveBeenCalledWith(3, { actorId: 'test-actor' })
    expect(await res.json()).toEqual({ ok: true })
  })
})

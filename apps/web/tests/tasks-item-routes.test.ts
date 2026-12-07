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
  archiveTaskItem: vi.fn(),
  restoreTaskItem: vi.fn(),
  getTaskItem: vi.fn(),
  setTaskItemSection: vi.fn(),
  incrementCounter: vi.fn(),
  archiveTaskProjectRow: vi.fn(),
  updateTaskTag: vi.fn(),
  deleteTaskTag: vi.fn(),
}))
vi.mock('@learning-hub/db/repos/invites', () => invitesStub())
vi.mock('@learning-hub/db/repos/principals', () => principalsStub())
vi.mock('@learning-hub/db/review-service', () => reviewServiceStub())
vi.mock('@/lib/auth', () => authStub)

vi.mock('@learning-hub/db/repos/tasks', () => repo)

import { POST as archive } from '@/server/handlers/tasks/[id]/archive/route'
import { POST as restore } from '@/server/handlers/tasks/[id]/restore/route'
import { PUT as section } from '@/server/handlers/tasks/[id]/section/route'
import { POST as increment } from '@/server/handlers/tasks-counters/[id]/increment/route'
import { POST as archiveProject } from '@/server/handlers/tasks-projects/[id]/archive/route'
import { PATCH as patchTag, DELETE as deleteTag } from '@/server/handlers/tasks-tags/[id]/route'

const ctx = (id: string) => ({ params: Promise.resolve({ id }) })
const send = (method: string, body?: unknown) =>
  new Request('http://localhost/api/x', {
    method,
    headers: { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const caps = () => requirePrincipal.mock.calls.map((c) => c[1]?.capability)

beforeEach(() => vi.resetAllMocks())

describe('POST /api/tasks/[id]/archive', () => {
  it('needs content.edit, defaults the tier to young and returns the archive row', async () => {
    repo.archiveTaskItem.mockReturnValue({ taskId: 4, tier: 'young' })
    const res = await archive(send('POST', {}), ctx('4'))
    expect(caps()).toEqual(['content.edit'])
    expect(repo.archiveTaskItem.mock.calls[0]!.slice(0, 2)).toEqual([4, 'young'])
    expect(await res.json()).toEqual({ archive: { taskId: 4, tier: 'young' } })
  })
  it('passes the old tier and an explicit archivedAt through', async () => {
    repo.archiveTaskItem.mockReturnValue({})
    await archive(send('POST', { tier: 'old', archivedAt: '2026-12-01T00:00:00Z' }), ctx('4'))
    expect(repo.archiveTaskItem).toHaveBeenCalledWith(4, 'old', '2026-12-01T00:00:00Z')
  })
  it('refuses an unknown tier and a bad id before archiving', async () => {
    expect((await archive(send('POST', { tier: 'deep' }), ctx('4'))).status).toBe(400)
    expect((await archive(send('POST', {}), ctx('0'))).status).toBe(400)
    expect(repo.archiveTaskItem).not.toHaveBeenCalled()
  })
  it('maps a repo "not found" to 404', async () => {
    repo.archiveTaskItem.mockImplementation(() => {
      throw new Error('task #9 not found')
    })
    expect((await archive(send('POST', {}), ctx('9'))).status).toBe(404)
  })
})

describe('POST /api/tasks/[id]/restore', () => {
  it('restores an archived task', async () => {
    repo.restoreTaskItem.mockResolvedValue(true)
    const res = await restore(send('POST'), ctx('4'))
    expect(caps()).toEqual(['content.edit'])
    expect(await res.json()).toEqual({ restored: true })
  })
  it('404 with restored:false when the task is not archived', async () => {
    repo.restoreTaskItem.mockResolvedValue(false)
    const res = await restore(send('POST'), ctx('4'))
    expect(res.status).toBe(404)
    expect((await res.json()).restored).toBe(false)
  })
  it('400 on a bad id without calling the repo', async () => {
    expect((await restore(send('POST'), ctx('x'))).status).toBe(400)
    expect(repo.restoreTaskItem).not.toHaveBeenCalled()
  })
})

describe('PUT /api/tasks/[id]/section', () => {
  it('assigns a section and unassigns with null', async () => {
    repo.getTaskItem.mockReturnValue({ id: 4 })
    const a = await section(send('PUT', { sectionId: 3 }), ctx('4'))
    expect(await a.json()).toEqual({ taskId: 4, sectionId: 3 })
    await section(send('PUT', { sectionId: null }), ctx('4'))
    expect(repo.setTaskItemSection.mock.calls).toEqual([
      [4, 3],
      [4, null],
    ])
    expect(caps()).toEqual(['content.edit', 'content.edit'])
  })
  it('404 for an unknown task and writes nothing', async () => {
    repo.getTaskItem.mockReturnValue(undefined)
    expect((await section(send('PUT', { sectionId: 3 }), ctx('4'))).status).toBe(404)
    expect(repo.setTaskItemSection).not.toHaveBeenCalled()
  })
  it('refuses 0, negative and string section ids', async () => {
    repo.getTaskItem.mockReturnValue({ id: 4 })
    for (const sectionId of [0, -1, '3']) {
      expect((await section(send('PUT', { sectionId }), ctx('4'))).status).toBe(400)
    }
    expect(repo.setTaskItemSection).not.toHaveBeenCalled()
  })
})

describe('POST /api/tasks-counters/[id]/increment', () => {
  it('adds 1 for today by default', async () => {
    repo.incrementCounter.mockReturnValue({ count: 1 })
    await increment(send('POST', {}), ctx('2'))
    const [id, day, by] = repo.incrementCounter.mock.calls[0]!
    expect([id, by]).toEqual([2, 1])
    expect(day).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
  it('accepts a negative step to undo a tap and a given day', async () => {
    repo.incrementCounter.mockReturnValue({})
    await increment(send('POST', { day: '2026-12-01', by: -2 }), ctx('2'))
    expect(repo.incrementCounter).toHaveBeenCalledWith(2, '2026-12-01', -2)
  })
  it('refuses by 0, out-of-range by and impossible days', async () => {
    for (const body of [{ by: 0 }, { by: 1001 }, { by: -1001 }, { by: 1.5 }, { day: '2026-99-99' }]) {
      expect((await increment(send('POST', body), ctx('2'))).status).toBe(400)
    }
    expect(repo.incrementCounter).not.toHaveBeenCalled()
  })
})

describe('POST /api/tasks-projects/[id]/archive', () => {
  it('returns the archived project, 404 when missing', async () => {
    repo.archiveTaskProjectRow.mockReturnValueOnce({ id: 5 }).mockReturnValueOnce(undefined)
    expect(await (await archiveProject(send('POST'), ctx('5'))).json()).toEqual({ project: { id: 5 } })
    expect((await archiveProject(send('POST'), ctx('5'))).status).toBe(404)
    expect(caps()).toEqual(['content.edit', 'content.edit'])
  })
})

describe('/api/tasks-tags/[id]', () => {
  it('PATCH renames, and a name clash is 409', async () => {
    repo.updateTaskTag.mockReturnValueOnce({ id: 1, name: 'new' })
    expect((await patchTag(send('PATCH', { name: 'new' }), ctx('1'))).status).toBe(200)
    repo.updateTaskTag.mockImplementationOnce(() => {
      throw new Error('Tag "new" already exists')
    })
    expect((await patchTag(send('PATCH', { name: 'new' }), ctx('2'))).status).toBe(409)
  })
  it('PATCH 404 for an unknown tag, 400 for an empty name', async () => {
    repo.updateTaskTag.mockReturnValue(undefined)
    expect((await patchTag(send('PATCH', { color: 'red' }), ctx('1'))).status).toBe(404)
    expect((await patchTag(send('PATCH', { name: '' }), ctx('1'))).status).toBe(400)
  })
  it('DELETE needs content.delete (not content.edit) and 404s on a missing tag', async () => {
    repo.deleteTaskTag.mockReturnValueOnce(true).mockReturnValueOnce(false)
    expect(await (await deleteTag(send('DELETE'), ctx('1'))).json()).toEqual({ deleted: true })
    expect((await deleteTag(send('DELETE'), ctx('1'))).status).toBe(404)
    expect(caps()).toEqual(['content.delete', 'content.delete'])
  })
})

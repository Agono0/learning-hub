import { describe, it, expect } from 'vitest'
import { callRoute } from '../helpers/api-client'
import type { FocusSessionRow } from '../helpers/rows'
import * as focusRoute from '../../../apps/web/app/api/focus/route'
import * as focusIdRoute from '../../../apps/web/app/api/focus/[id]/route'

type PatchResult = { session: FocusSessionRow; xpAwarded: number }

async function start(plannedMinutes = 25, task = 'extend me') {
  const res = await callRoute<{ session: FocusSessionRow }>(focusRoute.POST, {
    method: 'POST',
    body: { plannedMinutes, task },
  })
  return res.data.session.id
}

const patch = (id: number, body: Record<string, unknown>) =>
  callRoute<PatchResult>(focusIdRoute.PATCH, {
    method: 'PATCH',
    params: { id: String(id) },
    body,
  })

describe('PATCH /api/focus/[id] on an open session (issue 2204)', () => {
  it('an extension changes the planned length and leaves the session open', async () => {
    const id = await start(25)
    const res = await patch(id, { plannedMinutes: 40 })
    expect(res.status).toBe(200)
    expect(res.data.session.plannedMinutes).toBe(40)
    expect(res.data.session.endedAt).toBeNull()
    expect(res.data.session.completed).toBe(false)
    expect(
      (await callRoute<{ running: FocusSessionRow | null }>(focusRoute.GET)).data.running?.id,
    ).toBe(id)
  })

  it('mood and notes alone do not end it either', async () => {
    const id = await start(25)
    const res = await patch(id, { mood: 4, notes: 'halfway' })
    expect(res.data.session.endedAt).toBeNull()
    expect(res.data.session.mood).toBe(4)
  })

  it('the label can change while open', async () => {
    const id = await start(25, 'old label')
    const res = await patch(id, { task: 'new label' })
    expect(res.data.session.task).toBe('new label')
    expect(res.data.session.endedAt).toBeNull()
  })

  it('actualMinutes or completed still ends it, and completion still pays XP after an extension', async () => {
    const id = await start(25)
    await patch(id, { plannedMinutes: 30 })
    const done = await patch(id, { actualMinutes: 30, completed: true })
    expect(done.data.session.endedAt).toBeTruthy()
    expect(done.data.session.completed).toBe(true)
    expect(done.data.xpAwarded).toBeGreaterThan(0)

    const other = await start(25)
    const ended = await patch(other, { actualMinutes: 4 })
    expect(ended.data.session.endedAt).toBeTruthy()
  })

  it('rejects a planned length outside 1..600', async () => {
    const id = await start(25)
    expect((await patch(id, { plannedMinutes: 0 })).status).toBe(400)
    expect((await patch(id, { plannedMinutes: 601 })).status).toBe(400)
  })
})

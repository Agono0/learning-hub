/**
 * A focus session writes itself back to its plan block, once (F15, spec 08 file 18 AMB-1804): a
 * normal end marks the block done with the actual seconds, an early end leaves it in progress with
 * the partial seconds, the same record twice adds nothing, a deleted block is not recreated and its
 * minutes read as unassigned, and a failed write is queued and cleared by the next open.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  PENDING_WRITE_BACK_KEY,
  blockWriteBackSender,
  readPending,
  retryPending,
  sendWriteBack,
  writeBackKey,
} from '@learning-hub/core/focus/plan-handoff/write-back'
import { en } from '../../../packages/core/src/i18n/catalogs/lanes/foc-writeback'
import { ar } from '../../../packages/core/src/i18n/catalogs/lanes/foc-writeback.ar'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-write-back-')), 'p.db')

const DAY = '2026-12-04'

function memoryStore() {
  const map = new Map<string, string>()
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  }
}

describe('write back over the block route', () => {
  let owner: Awaited<ReturnType<typeof import('./helpers/principal').makeTestOwner>>
  let idRoute: typeof import('../src/server/handlers/planner/blocks/[id]/route')
  let listRoute: typeof import('../src/server/handlers/planner/blocks/route')
  let dbm: typeof import('@learning-hub/db')

  beforeAll(async () => {
    dbm = await import('@learning-hub/db')
    await dbm.initDb({ path: process.env.LEARNING_HUB_DB })
    const { makeTestOwner } = await import('./helpers/principal')
    owner = await makeTestOwner()
    idRoute = await import('../src/server/handlers/planner/blocks/[id]/route')
    listRoute = await import('../src/server/handlers/planner/blocks/route')
  })

  const place = (starts: number[]) => {
    dbm.replacePlannedBlocks(
      starts.map((startMinute) => ({
        date: DAY,
        planningZone: 'Africa/Cairo',
        startMinute,
        endMinute: startMinute + 30,
        minutes: 30,
        courseId: null,
        label: `Block ${startMinute}`,
      })),
      { from: DAY, to: DAY },
    )
    return dbm.listPlannedBlocks({ from: DAY, to: DAY }).map((b) => b.id)
  }

  /** A kept record of `minutes` focused, planned for 30, started on `blockId`. */
  const record = (blockId: number, minutes: number) => {
    const t0 = Date.parse('2026-12-04T08:00:00.000Z')
    const made = dbm.insertSessionRecord({
      segments: [
        {
          startedAt: new Date(t0).toISOString(),
          endedAt: new Date(t0 + minutes * 60_000).toISOString(),
        },
      ],
      plannedMinutes: 30,
      breaks: 0,
      localDate: DAY,
      workspaceId: null,
      blockId: String(blockId),
    })
    return made!.id
  }

  const ctx = (id: number) => ({ params: Promise.resolve({ id: String(id) }) })
  const writeBackOf = (blockId: number, recordId: string) =>
    idRoute.PATCH(
      owner.request(`/api/planner/blocks/${blockId}`, {
        method: 'PATCH',
        json: { writeBack: { recordId } },
      }),
      ctx(blockId),
    )
  const blockOf = (id: number) => dbm.getPlannedBlock(id)!

  it('marks the block done with the actual seconds on a normal end', async () => {
    const [id] = place([540])
    const res = await writeBackOf(id!, record(id!, 30))
    expect(res.status).toBe(200)
    expect(blockOf(id!)).toMatchObject({
      status: 'done',
      actualSeconds: 1800,
      partialSeconds: null,
      startMinute: 540,
      endMinute: 570,
    })
  })

  it('leaves the block in progress with the partial seconds on an early end', async () => {
    const [id] = place([540])
    const res = await writeBackOf(id!, record(id!, 12))
    expect(res.status).toBe(200)
    expect(blockOf(id!)).toMatchObject({
      status: 'in-progress',
      partialSeconds: 720,
      actualSeconds: null,
    })
  })

  it('adds nothing when the same record writes back twice', async () => {
    const [id] = place([540])
    const rec = record(id!, 12)
    await writeBackOf(id!, rec)
    const once = blockOf(id!)
    const again = await writeBackOf(id!, rec)
    expect(again.status).toBe(200)
    expect((await again.json()).key).toBe(writeBackKey(rec))
    expect(blockOf(id!)).toEqual(once)
  })

  it('does not recreate a block deleted mid-session and shows its minutes as unassigned', async () => {
    const [id] = place([540])
    const rec = record(id!, 20)
    // Earlier tests replaced their blocks too, so their records are unassigned already: count the change.
    const before = dbm.unassignedSecondsByDay({ from: DAY, to: DAY })[0]?.seconds ?? 0
    place([])
    const res = await writeBackOf(id!, rec)
    expect(res.status).toBe(404)
    expect(dbm.listPlannedBlocks({ from: DAY, to: DAY })).toEqual([])
    const list = await listRoute.GET(owner.request(`/api/planner/blocks?from=${DAY}&to=${DAY}`))
    expect((await list.json()).unassigned).toEqual([{ date: DAY, seconds: before + 1200 }])
  })

  it('refuses a record that was not started on the block', async () => {
    const [a, b] = place([540, 600])
    expect((await writeBackOf(a!, record(b!, 10))).status).toBe(409)
  })
})

describe('a failed write back', () => {
  const entry = { blockId: '7', recordId: 'rec-1' }

  it('keeps a pending mark, and the next open retries it and clears the mark', async () => {
    const store = memoryStore()
    const failing = blockWriteBackSender(async () => {
      throw new Error('offline')
    })
    expect(await sendWriteBack(store, entry, failing)).toBe('failed')
    expect(readPending(store)).toEqual([entry])
    // The same record failing again is still one entry.
    await sendWriteBack(store, entry, failing)
    expect(readPending(store)).toHaveLength(1)

    const sent: string[] = []
    const working = blockWriteBackSender(async (path, _method, body) => {
      sent.push(`${path} ${JSON.stringify(body)}`)
    })
    expect(await retryPending(store, working)).toBe(1)
    expect(sent).toEqual(['/api/planner/blocks/7 {"writeBack":{"recordId":"rec-1"}}'])
    expect(readPending(store)).toEqual([])
    expect(store.getItem(PENDING_WRITE_BACK_KEY)).toBeNull()
  })

  it('treats a deleted block as an answer, not a failure', async () => {
    const store = memoryStore()
    const gone = blockWriteBackSender(async () => {
      throw Object.assign(new Error('gone'), { status: 404 })
    })
    expect(await sendWriteBack(store, entry, gone)).toBe('block-gone')
    expect(readPending(store)).toEqual([])
  })

  it('reads a damaged queue as empty', () => {
    const store = memoryStore()
    store.setItem(PENDING_WRITE_BACK_KEY, '{not json')
    expect(readPending(store)).toEqual([])
  })
})

describe('the write-back lane', () => {
  it('has the same keys in both locales, with the same placeholders', () => {
    expect(Object.keys(ar).sort()).toEqual(Object.keys(en).sort())
    for (const key of Object.keys(en)) {
      expect(ar[key]!.match(/\{\w+\}/g)?.sort()).toEqual(en[key]!.match(/\{\w+\}/g)?.sort())
    }
  })
})

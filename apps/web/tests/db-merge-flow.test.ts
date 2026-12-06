import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import {
  mergeDuplicateGroup,
  undoMerge,
  type MergeCommitSend,
  type MergePreviewSend,
  type MergeResponse,
} from '@/components/databases/merge-flow'
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'merge-flow-')), 'db.sqlite')
let H: {
  root: typeof import('@/server/handlers/databases/route')
  db: typeof import('@/server/handlers/databases/[id]/route')
  merge: typeof import('@/server/handlers/databases/[id]/merge/route')
  rows: typeof import('@/server/handlers/databases/[id]/rows/route')
  bulk: typeof import('@/server/handlers/databases/[id]/bulk/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
}
const req = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      ...ownerHeaders(),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })
beforeAll(async () => {
  H = {
    root: await import('@/server/handlers/databases/route'),
    db: await import('@/server/handlers/databases/[id]/route'),
    merge: await import('@/server/handlers/databases/[id]/merge/route'),
    rows: await import('@/server/handlers/databases/[id]/rows/route'),
    bulk: await import('@/server/handlers/databases/[id]/bulk/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
  }
})

/** A workspace, a database and two rows: the survivor keeps its title, the other is absorbed. */
async function fixture(name: string) {
  const { workspace: w } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  const scope = `workspaceId=${w.id}`
  const { database: d } = await (
    await H.root.POST(req(`databases?${scope}`, 'POST', { title: 'Merge flow' }))
  ).json()
  const titles = ['Ada Lovelace', 'Ada Lovelace (duplicate)']
  const rows: string[] = []
  for (const title of titles)
    rows.push(
      (
        await (
          await H.rows.POST(req(`databases/${d.id}/rows?${scope}`, 'POST', { title }), ctx(d.id))
        ).json()
      ).row.id,
    )
  // Every request the caller makes, so the test can see whether the fingerprint went back.
  const bodies: Record<string, unknown>[] = []
  const send = async (body: Record<string, unknown>) => {
    bodies.push(body)
    const response = await H.merge.POST(
      req(`databases/${d.id}/merge?${scope}`, 'POST', body),
      ctx(d.id),
    )
    expect(response.status).toBe(200)
    return (await response.json()) as MergeResponse
  }
  const preview: MergePreviewSend = (body) => send({ ...body })
  const commit: MergeCommitSend = (body, fingerprint) => send({ ...body, fingerprint })
  const live = async () =>
    (
      (await (await H.db.GET(req(`databases/${d.id}?${scope}`), ctx(d.id))).json()) as {
        rowCount: number
      }
    ).rowCount
  const trash = async () =>
    (
      (await (await H.bulk.GET(req(`databases/${d.id}/bulk?${scope}`), ctx(d.id))).json()) as {
        rows: { id: string }[]
      }
    ).rows.map((r) => r.id)
  return { d, scope, rows, bodies, send, preview, commit, live, trash }
}

it('a merge POST without a fingerprint only previews: nothing is written', async () => {
  const f = await fixture('Merge preview only')
  const preview = await f.send({
    survivorId: f.rows[0],
    absorbedIds: [f.rows[1]],
    picks: {},
  })
  expect(preview.committed).toBe(false)
  expect(await f.live()).toBe(2)
  expect(await f.trash()).toEqual([])
})

it('merging through the caller absorbs the row and returns an undo receipt', async () => {
  const f = await fixture('Merge commit')
  const outcome = await mergeDuplicateGroup(
    { survivorId: f.rows[0], absorbedIds: [f.rows[1]], picks: {} },
    f.preview,
    f.commit,
    async () => true,
  )
  expect(outcome.status).toBe('committed')
  if (outcome.status !== 'committed') throw new Error('unreachable')
  expect(outcome.result.undoToken).toBeTruthy()
  // The commit carried the fingerprint the preview returned; a caller that drops it only previews.
  expect(f.bodies).toHaveLength(2)
  expect(f.bodies[0].fingerprint).toBeUndefined()
  expect(f.bodies[1].fingerprint).toEqual(expect.any(String))
  // Read the row back afterwards: the absorbed row is in the trash, the survivor is not.
  expect(await f.live()).toBe(1)
  expect(await f.trash()).toEqual([f.rows[1]])
})

it('declining the summary leaves both rows alone', async () => {
  const f = await fixture('Merge declined')
  const outcome = await mergeDuplicateGroup(
    { survivorId: f.rows[0], absorbedIds: [f.rows[1]], picks: {} },
    f.preview,
    f.commit,
    async () => false,
  )
  expect(outcome.status).toBe('declined')
  expect(await f.live()).toBe(2)
  expect(await f.trash()).toEqual([])
})

it('undoing the merge restores the absorbed row', async () => {
  const f = await fixture('Merge undo')
  const outcome = await mergeDuplicateGroup(
    { survivorId: f.rows[0], absorbedIds: [f.rows[1]], picks: {} },
    f.preview,
    f.commit,
    async () => true,
  )
  expect(outcome.status).toBe('committed')
  if (outcome.status !== 'committed') throw new Error('unreachable')
  expect(await f.live()).toBe(1)
  await undoMerge(outcome.result.undoToken!, async (body) => {
    const response = await H.merge.POST(
      req(`databases/${f.d.id}/merge?${f.scope}`, 'POST', body),
      ctx(f.d.id),
    )
    expect(response.status).toBe(200)
    return response.json()
  })
  expect(await f.live()).toBe(2)
  expect(await f.trash()).toEqual([])
})

it('a commit that comes back as a plan again is reported, not treated as done', async () => {
  const f = await fixture('Merge not committed')
  const outcome = await mergeDuplicateGroup(
    { survivorId: f.rows[0], absorbedIds: [f.rows[1]], picks: {} },
    f.preview,
    // The defect this branch fixes, reproduced: a commit sender that drops the fingerprint. The
    // route answers a plan again, and the caller must report that instead of closing over it.
    (body) => f.send({ ...body }),
    async () => true,
  )
  expect(outcome.status).toBe('not_committed')
  expect(await f.live()).toBe(2)
  expect(await f.trash()).toEqual([])
})

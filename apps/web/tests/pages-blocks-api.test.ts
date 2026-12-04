import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'blocksapi-')), 'db.sqlite')

type Ctx = { params: Promise<{ id: string }> }
let H: {
  pages: typeof import('@/server/handlers/pages/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  detail: typeof import('@/server/handlers/pages/[id]/route')
  blocks: typeof import('@/server/handlers/pages/[id]/blocks/route')
  registry: typeof import('@/hub/handlers-registry')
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
const ctx = (id: string): Ctx => ({ params: Promise.resolve({ id }) })

beforeAll(async () => {
  H = {
    pages: await import('@/server/handlers/pages/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
    detail: await import('@/server/handlers/pages/[id]/route'),
    blocks: await import('@/server/handlers/pages/[id]/blocks/route'),
    registry: await import('@/hub/handlers-registry'),
  }
})

async function setup(name: string) {
  const { workspace } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  const scope = `workspaceId=${workspace.id}`
  const { page } = await (
    await H.pages.POST(req(`pages?${scope}`, 'POST', { title: 'P', markdown: 'Body' }))
  ).json()
  return { scope, id: page.id as string, workspaceId: workspace.id as string }
}
const tree = async (id: string, scope: string) =>
  (await (await H.blocks.GET(req(`pages/${id}/blocks?${scope}`), ctx(id))).json()).blocks as {
    id: string
    type: string
    parentId: string | null
    deletedAt: number | null
    text: { t: string }[]
  }[]

it('serves the block tree, applies ordered operations and scopes the page', async () => {
  const { scope, id, workspaceId } = await setup('Blocks routes')

  // The page was created with a body, so the first read hydrates that body as one paragraph.
  const initial = await tree(id, scope)
  expect(initial).toHaveLength(1)
  expect(initial[0]).toMatchObject({ type: 'paragraph', parentId: null, text: [{ t: 'Body' }] })
  const body = initial[0].id

  const inserted = await (
    await H.blocks.PATCH(
      req(`pages/${id}/blocks?${scope}`, 'PATCH', {
        ops: [
          { kind: 'insert', type: 'paragraph', text: [{ t: 'First block' }] },
          { kind: 'insert', type: 'to_do', text: [{ t: 'Second block' }] },
        ],
      }),
      ctx(id),
    )
  ).json()
  // The answer is the tree after the last operation: the body block, then the two inserts.
  expect(inserted.blocks.map((b: { text: { t: string }[] }) => b.text[0].t)).toEqual([
    'Body',
    'First block',
    'Second block',
  ])
  expect(inserted.blocks.map((b: { type: string }) => b.type)).toEqual([
    'paragraph',
    'paragraph',
    'to_do',
  ])
  expect(inserted.blocks[0].id).toBe(body)
  const first = inserted.blocks[1].id as string
  const second = inserted.blocks[2].id as string

  const edited = await (
    await H.blocks.PATCH(
      req(`pages/${id}/blocks?${scope}`, 'PATCH', {
        ops: [
          { kind: 'update', id: first, text: [{ t: 'Renamed' }] },
          { kind: 'convert', id: second, type: 'heading' },
          { kind: 'move', id: second, parentId: first, index: 0 },
        ],
      }),
      ctx(id),
    )
  ).json()
  expect(edited.blocks.find((b: { id: string }) => b.id === first).text).toEqual([{ t: 'Renamed' }])
  expect(edited.blocks.find((b: { id: string }) => b.id === second)).toMatchObject({
    type: 'heading',
    parentId: first,
  })

  const deleted = await (
    await H.blocks.PATCH(
      req(`pages/${id}/blocks?${scope}`, 'PATCH', { ops: [{ kind: 'delete', id: first }] }),
      ctx(id),
    )
  ).json()
  const tombstone = deleted.blocks.find((b: { id: string }) => b.id === first)
  expect(tombstone.deletedAt).toBeTruthy()
  // Deleting a parent takes its subtree with it.
  expect(deleted.blocks.find((b: { id: string }) => b.id === second).deletedAt).toBeTruthy()

  const restored = await (
    await H.blocks.PATCH(
      req(`pages/${id}/blocks?${scope}`, 'PATCH', { ops: [{ kind: 'restore', id: first }] }),
      ctx(id),
    )
  ).json()
  expect(restored.blocks.find((b: { id: string }) => b.id === first).deletedAt).toBeFalsy()
  expect(restored.blocks.find((b: { id: string }) => b.id === second).deletedAt).toBeFalsy()

  const wrongScope = await H.blocks.GET(
    req(`pages/${id}/blocks?workspaceId=${workspaceId}x`),
    ctx(id),
  )
  expect(wrongScope.status).toBe(400)

  const missing = await H.blocks.GET(req(`pages/missing/blocks?${scope}`), ctx('missing'))
  expect(missing.status).toBe(404)
})

it('refuses a bad operation with a 400 and leaves the page unchanged', async () => {
  const { scope, id } = await setup('Blocks validation')
  const before = await tree(id, scope)

  const unknown = await H.blocks.PATCH(
    req(`pages/${id}/blocks?${scope}`, 'PATCH', { ops: [{ kind: 'insert', type: 'nope' }] }),
    ctx(id),
  )
  expect(unknown.status).toBe(400)

  const after = await tree(id, scope)
  expect(after).toEqual(before)

  const badBody = await H.blocks.PATCH(
    req(`pages/${id}/blocks?${scope}`, 'PATCH', { ops: [] }),
    ctx(id),
  )
  expect(badBody.status).toBe(400)
})

it('is registered in the hub handler registry', () => {
  const route = H.registry.matchRoute('PATCH', '/api/pages/01JABCDEFGHJKMNPQRSTVWXYZ0/blocks')
  expect(route?.params.id).toBe('01JABCDEFGHJKMNPQRSTVWXYZ0')
})

it('refuses a write on a locked page and on a trashed page', async () => {
  const store = await import('@learning-hub/db')
  const { scope, id, workspaceId } = await setup('Blocks page guards')
  const insert = { ops: [{ kind: 'insert', type: 'paragraph', text: [{ t: 'x' }] }] }
  const send = () => H.blocks.PATCH(req(`pages/${id}/blocks?${scope}`, 'PATCH', insert), ctx(id))

  // A locked page takes no write, the same 409 the designer POST answers with.
  store.updateStoredPage(id, workspaceId, { locked: true })
  expect((await send()).status).toBe(409)
  store.updateStoredPage(id, workspaceId, { locked: false })
  expect((await send()).status).toBe(200)

  // A trashed page is missing, not a write target.
  expect((await H.detail.DELETE(req(`pages/${id}?${scope}`, 'DELETE'), ctx(id))).status).toBe(200)
  expect((await send()).status).toBe(404)
})

it('refuses a write on a locked block and on an imported snapshot', async () => {
  const store = await import('@learning-hub/db')
  const { scope, id } = await setup('Blocks block guards')
  const body = (await tree(id, scope))[0].id
  store.updatePageBlock(id, body, { props: { locked: true } })

  const update = await H.blocks.PATCH(
    req(`pages/${id}/blocks?${scope}`, 'PATCH', {
      ops: [{ kind: 'update', id: body, text: [{ t: 'nope' }] }],
    }),
    ctx(id),
  )
  expect(update.status).toBe(409)
  expect(((await update.json()) as { detail?: { code?: string } }).detail?.code).toBe(
    'block_locked',
  )

  const move = await H.blocks.PATCH(
    req(`pages/${id}/blocks?${scope}`, 'PATCH', {
      ops: [{ kind: 'move', id: body, parentId: null, index: 0 }],
    }),
    ctx(id),
  )
  expect(move.status).toBe(409)

  const convert = await H.blocks.PATCH(
    req(`pages/${id}/blocks?${scope}`, 'PATCH', {
      ops: [{ kind: 'convert', id: body, type: 'heading' }],
    }),
    ctx(id),
  )
  expect(convert.status).toBe(409)

  const deleted = await H.blocks.PATCH(
    req(`pages/${id}/blocks?${scope}`, 'PATCH', { ops: [{ kind: 'delete', id: body }] }),
    ctx(id),
  )
  expect(deleted.status).toBe(409)
  const after = await tree(id, scope)
  expect(after.find((block) => block.id === body)?.text).toEqual([{ t: 'Body' }])
  expect(after.find((block) => block.id === body)?.deletedAt).toBeFalsy()

  // An imported note snapshot stays read-only here too, the designer POST's own 400.
  store.createNote({ title: 'Legacy snapshot', content: 'old body' })
  const projected = store.projectLegacyNotes()
  const snapshot = store
    .listStoredPages(projected.workspaceId)
    .find((page) => page.title === 'Legacy snapshot')
  expect(snapshot).toBeTruthy()
  const legacy = await H.blocks.PATCH(
    req(`pages/${snapshot!.id}/blocks?workspaceId=${projected.workspaceId}`, 'PATCH', {
      ops: [{ kind: 'insert', type: 'paragraph', text: [{ t: 'new' }] }],
    }),
    ctx(snapshot!.id),
  )
  expect(legacy.status).toBe(400)
})

it('takes no identity from the body and refuses a body that carries one', async () => {
  const { scope, id } = await setup('Blocks identity')
  const ops = [{ kind: 'insert', type: 'paragraph', text: [{ t: 'ok' }] }]
  const withActor = await H.blocks.PATCH(
    req(`pages/${id}/blocks?${scope}`, 'PATCH', { ops, actorId: 'someone-else' }),
    ctx(id),
  )
  expect(withActor.status).toBe(400)
  const plain = await H.blocks.PATCH(req(`pages/${id}/blocks?${scope}`, 'PATCH', { ops }), ctx(id))
  expect(plain.status).toBe(200)
})

it('leaves the tree untouched when one op in a batch is refused', async () => {
  const { scope, id } = await setup('Blocks atomic batch')
  const before = await tree(id, scope)
  const refused = await H.blocks.PATCH(
    req(`pages/${id}/blocks?${scope}`, 'PATCH', {
      ops: [
        { kind: 'insert', type: 'paragraph', text: [{ t: 'ghost' }] },
        { kind: 'convert', id: '01JABCDEFGHJKMNPQRSTVWXYZ0', type: 'heading' },
      ],
    }),
    ctx(id),
  )
  expect(refused.status).toBe(404)
  // The insert that came first must not survive a refused op later in the same batch.
  expect(await tree(id, scope)).toEqual(before)
})

it('records one page-history snapshot per block batch (S1)', async () => {
  const store = await import('@learning-hub/db')
  const { scope, id, workspaceId } = await setup('Blocks history')
  const before = store.listStoredPageHistory(id, workspaceId).versions
  await H.blocks.PATCH(
    req(`pages/${id}/blocks?${scope}`, 'PATCH', {
      ops: [{ kind: 'insert', type: 'paragraph', text: [{ t: 'A new line' }] }],
    }),
    ctx(id),
  )
  const after = store.listStoredPageHistory(id, workspaceId).versions
  // The block write is a body write, so it leaves exactly one more saved version behind (a first
  // write also lays down the baseline row, so the total can grow by two).
  const saves = (versions: { reason: string }[]) =>
    versions.filter((v) => v.reason === 'save').length
  expect(saves(after)).toBe(saves(before) + 1)
  expect(after[0].reason).toBe('save')
  // A refused batch leaves no version at all, because the snapshot is inside the same transaction.
  await H.blocks.PATCH(
    req(`pages/${id}/blocks?${scope}`, 'PATCH', {
      ops: [
        { kind: 'insert', type: 'paragraph', text: [{ t: 'ghost' }] },
        { kind: 'convert', id: '01JABCDEFGHJKMNPQRSTVWXYZ0', type: 'heading' },
      ],
    }),
    ctx(id),
  )
  expect(store.listStoredPageHistory(id, workspaceId).versions.length).toBe(after.length)
})

it('creates a page from an unresolved link and links the mention in one go (S2)', async () => {
  const { scope, id } = await setup('Blocks from link')
  const before = await tree(id, scope)
  const body = before[0].id
  const fromLink = { blockId: body, index: 0, match: 'Body' }

  const created = await H.pages.POST(req(`pages?${scope}`, 'POST', { title: 'Body', fromLink }))
  expect(created.status).toBe(201)
  const answer = await created.json()
  expect(answer.page.title).toBe('Body')
  expect(answer.linked.sourcePageId).toBe(id)
  // The mention became a link to the page that was just made, in the same transaction.
  const after = await tree(id, scope)
  // A link run carries the page reference; the text itself is the link marker.
  expect(after[0].text).toEqual([{ t: '\ufffc', ref: { kind: 'page', title: 'Body' } }])

  // The title is taken now, so a second attempt is refused and changes nothing.
  const again = await H.pages.POST(req(`pages?${scope}`, 'POST', { title: 'Body', fromLink }))
  expect(again.status).toBe(400)
  expect((await again.json()).detail.code).toBe('already_exists')

  // A mention whose block no longer exists is refused too, and leaves no page behind.
  const stale = await H.pages.POST(
    req(`pages?${scope}`, 'POST', {
      title: 'Ghost page',
      fromLink: { blockId: '01JABCDEFGHJKMNPQRSTVWXYZ0', index: 0, match: 'Ghost' },
    }),
  )
  expect(stale.status).toBe(400)
  expect((await stale.json()).detail.code).toBe('stale_mention')
  const pages = await (await H.pages.GET(req(`pages?${scope}`))).json()
  expect(pages.pages.map((p: { title: string }) => p.title).sort()).toEqual(['Body', 'P'])
})

it('rebuilds the link index and the tags in the same transaction as the batch (S1)', async () => {
  const store = await import('@learning-hub/db')
  const { scope, id, workspaceId } = await setup('Blocks index')
  const target = await (
    await H.pages.POST(req(`pages?${scope}`, 'POST', { title: 'Target page' }))
  ).json()
  await H.blocks.PATCH(
    req(`pages/${id}/blocks?${scope}`, 'PATCH', {
      ops: [
        {
          kind: 'insert',
          type: 'paragraph',
          text: [
            { t: 'see ' },
            { t: '\ufffc', ref: { kind: 'page', title: 'Target page' } },
            { t: ' #focus' },
          ],
        },
      ],
    }),
    ctx(id),
  )
  // The link row and the tag row exist because the batch wrote them, not because a read rebuilt them.
  expect(store.storedPageBacklinks(target.page.id, workspaceId).map((b) => b.sourcePageId)).toEqual(
    [id],
  )
  expect(store.listPageTags(id).map((tag) => tag.key)).toContain('focus')

  // A refused batch leaves the index exactly as it was.
  await H.blocks.PATCH(
    req(`pages/${id}/blocks?${scope}`, 'PATCH', {
      ops: [{ kind: 'delete', id: '01JABCDEFGHJKMNPQRSTVWXYZ0' }],
    }),
    ctx(id),
  )
  expect(store.storedPageBacklinks(target.page.id, workspaceId)).toHaveLength(1)
  expect(store.listPageTags(id).map((tag) => tag.key)).toContain('focus')
})

it('a page created with the title an unresolved link names resolves that link (S2)', async () => {
  const store = await import('@learning-hub/db')
  const { scope, id, workspaceId } = await setup('Blocks unresolved')
  await H.blocks.PATCH(
    req(`pages/${id}/blocks?${scope}`, 'PATCH', {
      ops: [
        {
          kind: 'insert',
          type: 'paragraph',
          text: [{ t: '\ufffc', ref: { kind: 'page', title: 'New page' } }],
        },
      ],
    }),
    ctx(id),
  )
  const before = store.storedOutgoingLinks(id, workspaceId)
  expect(before).toHaveLength(1)
  expect(before[0]).toMatchObject({ rawTarget: 'New page', resolved: false, targetPageId: null })

  // Creating the page is the whole action: the link resolves by title and the backlink appears,
  // because createStoredPage rebuilds the workspace link index in its own transaction.
  const created = await H.pages.POST(req(`pages?${scope}`, 'POST', { title: 'New page' }))
  expect(created.status).toBe(201)
  const { page } = await created.json()
  const after = store.storedOutgoingLinks(id, workspaceId)
  expect(after[0]).toMatchObject({ resolved: true, targetPageId: page.id })
  expect(store.storedPageBacklinks(page.id, workspaceId).map((b) => b.sourcePageId)).toEqual([id])
})

it('adds no history version for a batch that changes nothing (S1)', async () => {
  const store = await import('@learning-hub/db')
  const { scope, id, workspaceId } = await setup('Blocks no-op')
  const body = (await tree(id, scope))[0]
  const ops = [{ kind: 'update', id: body.id, text: [{ t: 'Same words' }] }]
  await H.blocks.PATCH(req(`pages/${id}/blocks?${scope}`, 'PATCH', { ops }), ctx(id))
  const saves = () =>
    store.listStoredPageHistory(id, workspaceId).versions.filter((v) => v.reason === 'save').length
  const first = saves()
  expect(first).toBeGreaterThan(0)
  // The same body hashes the same, so the second identical write is not a new version.
  await H.blocks.PATCH(req(`pages/${id}/blocks?${scope}`, 'PATCH', { ops }), ctx(id))
  expect(saves()).toBe(first)
})

it('a block batch counts as an edit of the page (S1)', async () => {
  const store = await import('@learning-hub/db')
  const { scope, id, workspaceId } = await setup('Blocks edited at')
  const before = store.getStoredPage(id, workspaceId).page.updatedAt
  await new Promise((resolve) => setTimeout(resolve, 5))
  await H.blocks.PATCH(
    req(`pages/${id}/blocks?${scope}`, 'PATCH', {
      ops: [{ kind: 'insert', type: 'paragraph', text: [{ t: 'Typed in the editor' }] }],
    }),
    ctx(id),
  )
  const after = store.getStoredPage(id, workspaceId).page.updatedAt
  expect(after).toBeGreaterThan(before)
})

it('an insert or an update carries the block direction, and a bad direction is refused (COL-1210)', async () => {
  const { scope, id } = await setup('Blocks direction ops')
  const body = (await tree(id, scope))[0]
  const patch = (ops: unknown[]) =>
    H.blocks.PATCH(req(`pages/${id}/blocks?${scope}`, 'PATCH', { ops }), ctx(id))
  const inserted = await (
    await patch([
      {
        kind: 'insert',
        id: 'arabic-1',
        type: 'paragraph',
        text: [{ t: 'مرحبا hello' }],
        dir: 'rtl',
      },
      { kind: 'update', id: body.id, dir: 'ltr' },
    ])
  ).json()
  const byId = new Map(
    (inserted.blocks as { id: string; dir?: string }[]).map((b) => [b.id, b.dir]),
  )
  expect(byId.get('arabic-1')).toBe('rtl')
  expect(byId.get(body.id)).toBe('ltr')
  const reloaded = (await tree(id, scope)) as unknown as { id: string; dir?: string }[]
  expect(reloaded.find((b) => b.id === 'arabic-1')?.dir).toBe('rtl')
  expect((await patch([{ kind: 'update', id: body.id, dir: 'sideways' }])).status).toBe(400)
})

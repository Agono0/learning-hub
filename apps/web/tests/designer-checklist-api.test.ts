import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'checklist-api-')), 'db.sqlite')
// The path names the page under test: pageScope judges the page in the URL, so it must be real.
let pageId = 'unset'
const request = (scope: string, body?: unknown) =>
  new Request(`http://localhost/api/pages/${pageId}/blocks?workspaceId=${scope}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { ...ownerHeaders(), 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

it('scopes checklist writes and refuses locked pages and non-checklist items', async () => {
  const store = await import('@learning-hub/db')
  const { newBlockId } = await import('@learning-hub/core/blocks')
  const api = await import('@/server/handlers/pages/[id]/blocks/route')
  const workspace = store.createPageWorkspace('Checklists')
  const page = store.createStoredPage({ workspaceId: workspace.id, title: 'List' })
  const context = { params: Promise.resolve({ id: page.id }) }
  pageId = page.id
  const listId = newBlockId()
  const itemId = newBlockId()
  store.insertPageBlock({ id: listId, pageId: page.id, type: 'checklist' })
  const append = { op: 'checklist.append', checklistId: listId, id: itemId, text: 'Read' }
  expect((await api.POST(request(workspace.id, append), context)).status).toBe(200)
  expect((await api.POST(request('00000000000000000000000009', append), context)).status).toBe(403)
  expect(
    (await api.POST(request(workspace.id, { op: 'checklist.set', itemId, checked: true }), context))
      .status,
  ).toBe(200)
  const paragraphId = newBlockId()
  store.insertPageBlock({ id: paragraphId, pageId: page.id, type: 'paragraph' })
  expect(
    (
      await api.POST(
        request(workspace.id, { op: 'checklist.text', itemId: paragraphId, text: 'wrong' }),
        context,
      )
    ).status,
  ).toBe(404)
  store.updateStoredPage(page.id, workspace.id, { locked: true })
  expect(
    (
      await api.POST(
        request(workspace.id, { op: 'checklist.set', itemId, checked: false }),
        context,
      )
    ).status,
  ).toBe(409)
  const state = await (await api.GET(request(workspace.id), context)).json()
  expect(state.blocks.find((b: { id: string }) => b.id === itemId).props.checked).toBe(true)
})

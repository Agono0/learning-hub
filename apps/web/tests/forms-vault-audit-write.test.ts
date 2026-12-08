/**
 * The write and its audit row, for the two families whose records already carry a workspace:
 * forms and vault canvases.
 *
 * Each case drives the real route and then reads the trail, so a handler that writes without a row
 * fails here. The rule the rows are held to is the one the trail states: the row is written in the
 * same transaction as the change, it names the workspace the record belongs to, and it names the
 * actor who made the change.
 */
import { type Body, type RouteModules, routes } from './helpers/json'
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerActorId, ownerHeaders } from './helpers/principal'
import { seatWorkspace } from './helpers/workspace-fixture'

const Req = (u: string | URL, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-audit-write-')), 'audit.db')

const url = (p: string) => `http://localhost${p}`
const json = (method: string, body: unknown) => ({
  method,
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})
const readJson = async (res: Response) => (await res.json()) as Body

const WORKSPACE = 'ws-audit'

let H: RouteModules
beforeAll(async () => {
  seatWorkspace(WORKSPACE)
  H = routes({
    forms: await import('@/server/handlers/forms/route'),
    form: await import('@/server/handlers/forms/[id]/route'),
    fields: await import('@/server/handlers/forms/[id]/fields/route'),
    rotate: await import('@/server/handlers/forms/[id]/rotate-link/route'),
    canvases: await import('@/server/handlers/vault/canvases/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
  })
})

/** Every audit row this test's workspace holds. */
async function trailFor(workspaceId: string): Promise<
  { action: string; actor: string; target: string; oldValue: unknown; newValue: unknown }[]
> {
  const { getDb, workspaceAuditLog } = await import('@learning-hub/db')
  const { eq } = await import('drizzle-orm')
  return getDb()
    .select()
    .from(workspaceAuditLog)
    .where(eq(workspaceAuditLog.workspaceId, workspaceId))
    .all() as never
}

async function oneForm(): Promise<{ formId: string; fieldId: string }> {
  const form = await readJson(
    await H.forms.POST(
      Req(
        url('/api/forms'),
        json('POST', {
          databaseId: 'db-audit',
          workspaceId: WORKSPACE,
          ownerId: ownerActorId(),
          title: 'Registration',
          properties: [
            { id: 'p1', name: 'Name', type: 'text', config: {}, position: 'a', deletedAt: null },
          ],
        }),
      ),
    ),
  )
  const field = (await readJson(
    await H.fields.POST(
      Req(url(`/api/forms/${form.id}/fields`), json('POST', { propertyId: 'p1', propertyType: 'text', label: 'Name' })),
    ),
  )) as { id: string }
  return { formId: form.id as string, fieldId: field.id }
}

describe('a form write leaves a row that says who made it', () => {
  it('records an edit with the title before and after', async () => {
    const { formId } = await oneForm()
    const res = await H.form.PATCH(
      Req(url(`/api/forms/${formId}`), json('PATCH', { title: 'Registration 2027' })),
    )
    expect(res.status).toBe(200)

    const rows = (await trailFor(WORKSPACE)).filter((e) => e.action === 'form.updated' && e.target === formId)
    expect(rows).toHaveLength(1)
    expect(rows[0]!.actor).toBe(ownerActorId())
    expect((rows[0]!.oldValue as { title?: string }).title).toBe('Registration')
    expect((rows[0]!.newValue as { title?: string }).title).toBe('Registration 2027')
  })

  it('records a field deletion with the field it removed', async () => {
    const { formId, fieldId } = await oneForm()
    const res = await H.fields.DELETE(
      Req(url(`/api/forms/${formId}/fields?fieldId=${fieldId}`)),
    )
    expect(res.status).toBe(200)

    const rows = (await trailFor(WORKSPACE)).filter((e) => e.action === 'form.field.deleted' && e.target === fieldId)
    expect(rows).toHaveLength(1)
    expect(rows[0]!.actor).toBe(ownerActorId())
  })

  it('records a rotated link with the public id before and after', async () => {
    const { formId } = await oneForm()
    const res = await H.rotate.POST(Req(url(`/api/forms/${formId}/rotate-link`), json('POST', {})))
    expect(res.status).toBe(200)
    const { publicId } = (await readJson(res)) as { publicId: string }

    const rows = (await trailFor(WORKSPACE)).filter((e) => e.action === 'form.link_rotated' && e.target === formId)
    expect(rows).toHaveLength(1)
    expect((rows[0]!.newValue as { publicId?: string }).publicId).toBe(publicId)
  })
})

describe('a canvas write leaves a row that says who made it', () => {
  it('records the creation with the workspace it belongs to', async () => {
    // A canvas names a stored workspace, so this case makes one rather than seating a member in an
    // id that has no row behind it.
    const created = (await readJson(
      await H.workspaces.POST(Req(url('/api/workspaces'), json('POST', { action: 'create', name: 'Canvas audit' }))),
    )) as { workspace: { id: string } }
    const workspaceId = created.workspace.id

    const res = await H.canvases.POST(
      Req(url(`/api/vault/canvases?workspaceId=${workspaceId}`), json('POST', { title: 'Map' })),
    )
    expect(res.status).toBe(201)
    const { canvas } = (await readJson(res)) as { canvas: { id: string; title: string } }

    const rows = (await trailFor(workspaceId)).filter(
      (e) => e.action === 'canvas.created' && e.target === String(canvas.id),
    )
    expect(rows).toHaveLength(1)
    expect(rows[0]!.actor).toBe(ownerActorId())
    expect((rows[0]!.newValue as { title?: string }).title).toBe('Map')
  })
})

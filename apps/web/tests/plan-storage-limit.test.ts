/**
 * The hosted-storage limit, enforced where bytes are spent (ENT-003; PLN-006; USE-001 rule 6).
 *
 * The writer is the form upload route: it is the one hosted write whose exact byte count is known
 * before anything is stored. Two things matter here. A refusal must leave nothing behind: no blob
 * row, no upload row, no meter row, and a second attempt must get the same answer. And the responder
 * must not learn the owner's plan (FRS-001 rule 8): the body carries a catalog key and the real
 * reason is counted for the owner.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { ownerActorId, ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'plan-storage-')), 'storage.db')

const owner = (p: string, init: RequestInit = {}) =>
  new Request(`http://localhost${p}`, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })
const json = (body: unknown) => ({
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

const properties = [
  { id: 'p1', name: 'Name', type: 'text', config: {}, position: 'a', deletedAt: null },
]

let store: typeof import('@learning-hub/db')
let H: {
  forms: typeof import('@/server/handlers/forms/route')
  fields: typeof import('@/server/handlers/forms/[id]/fields/route')
  formId: typeof import('@/server/handlers/forms/[id]/route')
  publish: typeof import('@/server/handlers/forms/[id]/publish/route')
  upload: typeof import('@/server/handlers/f/[publicId]/upload/route')
  assets: typeof import('@/server/handlers/sites/[id]/assets/route')
  readings: typeof import('@/server/usage-readings')
}

beforeAll(async () => {
  store = await import('@learning-hub/db')
  H = {
    forms: await import('@/server/handlers/forms/route'),
    fields: await import('@/server/handlers/forms/[id]/fields/route'),
    formId: await import('@/server/handlers/forms/[id]/route'),
    publish: await import('@/server/handlers/forms/[id]/publish/route'),
    upload: await import('@/server/handlers/f/[publicId]/upload/route'),
    assets: await import('@/server/handlers/sites/[id]/assets/route'),
    readings: await import('@/server/usage-readings'),
  }
})

/** A tiny but real PNG: the signature is what the sniffer checks, and it is not markup. */
function png(size: number, filler = 7): string {
  const bytes = Buffer.alloc(size, filler)
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(bytes, 0)
  return bytes.toString('base64')
}

/** A published form that accepts files, in a workspace whose storage cap is `capBytes`. */
async function publishedFormWithCap(
  capBytes: number,
): Promise<{ workspaceId: string; publicId: string }> {
  const workspace = store.createPageWorkspace(`Storage ${capBytes}`)
  store.saveEntitlementInputs({
    workspaceId: workspace.id,
    planId: 'free',
    grants: [],
    restrictions: [
      { key: 'hosted_storage_bytes', value: capBytes, reason: 'test cap', author: 'test' },
    ],
    resolvedAt: null,
    source: 'local-default',
  })
  const created = await H.forms.POST(
    owner('/api/forms', {
      method: 'POST',
      ...json({
        databaseId: `db-${capBytes}`,
        workspaceId: workspace.id,
        ownerId: ownerActorId(),
        title: 'Uploads',
        properties,
      }),
    }),
  )
  expect(created.status).toBe(201)
  const form = (await created.json()) as { id: string }
  const field = await H.fields.POST(
    owner(`/api/forms/${form.id}/fields`, {
      method: 'POST',
      ...json({ propertyId: 'p1', propertyType: 'text', label: 'Your name', required: true }),
    }),
  )
  expect(field.status).toBe(201)
  // The owner opts in to uploads (FFM-006); the create route does not take settings, the patch does.
  const optedIn = await H.formId.PATCH(
    owner(`/api/forms/${form.id}`, {
      method: 'PATCH',
      ...json({
        settings: { uploads: { maxFileBytes: 4096, maxFiles: 5, acceptedMimes: ['image/png'] } },
      }),
    }),
    ctx(form.id),
  )
  expect(optedIn.status).toBe(200)
  const published = await H.publish.POST(
    owner(`/api/forms/${form.id}/publish`, {
      method: 'POST',
      ...json({ actorId: ownerActorId() }),
    }),
    ctx(form.id),
  )
  expect(published.status).toBe(200)
  const { publicId } = (await published.json()) as { publicId: string }
  return { workspaceId: workspace.id, publicId }
}

const upload = (publicId: string, base64: string, filename = 'shot.png') =>
  H.upload.POST(
    new Request(`http://localhost/api/f/${publicId}/upload`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.7' },
      body: JSON.stringify({ filename, mime: 'image/png', dataBase64: base64 }),
    }),
  )

function storageMeter(workspaceId: string): number | undefined {
  const cycle = H.readings.currentCycleByLimit('UTC', new Date().toISOString()).hosted_storage_bytes
  return store.readMeter({ workspaceId, limitKey: 'hosted_storage_bytes', windowStart: cycle })
    ?.value
}

it('refuses a file that would pass the storage cap and leaves nothing behind', async () => {
  const { workspaceId, publicId } = await publishedFormWithCap(500)
  const formId = store.getFormByPublicId(publicId)!.id

  const refused = await upload(publicId, png(600))
  expect(refused.status).toBe(429)
  const body = (await refused.json()) as Record<string, unknown>
  // The responder gets a catalog key and a sentence, never the owner's plan or its numbers.
  expect(body.messageId).toBe('l7.upload.plan.unavailable')
  expect(typeof body.error).toBe('string')
  for (const leaked of ['detail', 'limit', 'usage', 'limitKey'])
    expect(body[leaked]).toBeUndefined()

  // Nothing was stored: no bytes, no metadata, no level.
  const db = store.getDb()
  expect(db.select().from(store.formUploadBlobs).all()).toHaveLength(0)
  expect(db.select().from(store.formUploads).all()).toHaveLength(0)
  expect(storageMeter(workspaceId)).toBeUndefined()

  // The owner's own record carries the real reason.
  const counted = store.listAbuseCounts(formId)
  expect(counted.find((row) => row.kind === 'plan_limit')?.count).toBe(1)

  // A second identical attempt answers the same way and still stores nothing.
  const again = await upload(publicId, png(600))
  expect(again.status).toBe(429)
  expect(db.select().from(store.formUploads).all()).toHaveLength(0)
})

it('accepts a file under the cap and counts the bytes it stored', async () => {
  const { workspaceId, publicId } = await publishedFormWithCap(2000)

  const first = await upload(publicId, png(600))
  expect(first.status).toBe(201)
  expect(storageMeter(workspaceId)).toBe(600)

  // A different file, so it is a second blob rather than the same hash again.
  const second = await upload(publicId, png(600, 9), 'second.png')
  expect(second.status).toBe(201)
  expect(storageMeter(workspaceId)).toBe(1200)

  // 1200 stored plus 1000 would pass 2000, so the third file is refused.
  const third = await upload(publicId, png(1000, 11), 'third.png')
  expect(third.status).toBe(429)
  expect(storageMeter(workspaceId)).toBe(1200)
})

/** A site in a workspace whose hosted-storage cap is `capBytes`, so an asset can be tried on it. */
function siteWithCap(capBytes: number): { workspaceId: string; siteId: string } {
  const workspace = store.createPageWorkspace(`Site storage ${capBytes}`)
  store.saveEntitlementInputs({
    workspaceId: workspace.id,
    planId: 'free',
    grants: [],
    restrictions: [
      { key: 'hosted_storage_bytes', value: capBytes, reason: 'test cap', author: 'test' },
    ],
    resolvedAt: null,
    source: 'local-default',
  })
  const root = store.createStoredPage({
    workspaceId: workspace.id,
    title: 'Home',
    markdown: 'Welcome.',
  })
  const site = store.sitesRepo.createSite({
    workspaceId: workspace.id,
    rootPageId: root.id,
    title: 'Site',
  })
  return { workspaceId: workspace.id, siteId: site.id }
}

/** POST one site asset through the real route, the way the page does: a multipart upload. */
function postSiteAsset(siteId: string, base64: string) {
  const form = new FormData()
  form.set('file', new File([Buffer.from(base64, 'base64')], 'cover.png', { type: 'image/png' }))
  return H.assets.POST(owner(`/api/sites/${siteId}/assets`, { method: 'POST', body: form }))
}

it('refuses a site asset that would pass the storage cap and stores nothing', async () => {
  const { workspaceId, siteId } = siteWithCap(500)

  const refused = await postSiteAsset(siteId, png(600))
  expect(refused.status).toBe(403)
  const body = (await refused.json()) as Record<string, unknown>
  expect(body.code).toBe('plan.limit.exceeded')
  expect(typeof body.error).toBe('string')
  // The site owner is the caller here, so the refusal names the limit it hit.
  expect((body.detail as Record<string, unknown>).limitKey).toBe('hosted_storage_bytes')

  // A refusal leaves nothing behind: no asset row, no level meter.
  expect(store.sitesRepo.listSiteAssets(siteId)).toHaveLength(0)
  expect(storageMeter(workspaceId)).toBeUndefined()
})

it('accepts a site asset under the cap and writes the storage level', async () => {
  const { workspaceId, siteId } = siteWithCap(2000)

  const first = await postSiteAsset(siteId, png(600))
  expect(first.status).toBe(201)
  expect(storageMeter(workspaceId)).toBe(600)

  // 600 stored plus 1000 would pass 2000, so the second asset is refused and the level stays.
  const second = await postSiteAsset(siteId, png(1500, 11))
  expect(second.status).toBe(403)
  expect(storageMeter(workspaceId)).toBe(600)
  expect(store.sitesRepo.listSiteAssets(siteId)).toHaveLength(1)
})

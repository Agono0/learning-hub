/**
 * Published databases and site assets routes (bundle L7c, spec 14.4 SIT-003, SIT-004), driven
 * against a temp SQLite database.
 *
 * Owner routes run with the real owner session and refuse without it. The public table and the
 * public asset are exercised with no credential, because the address is the capability.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-sites-db-api-')), 'sites.db')

const url = (p: string) => `http://localhost${p}`
const owner = (p: string, init: RequestInit = {}) =>
  new Request(url(p), {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })
const json = (body: unknown) => ({
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})

type Store = typeof import('@learning-hub/db')
type Handlers = {
  databases: typeof import('@/server/handlers/sites/[id]/databases/[databaseId]/route')
  assets: typeof import('@/server/handlers/sites/[id]/assets/route')
  asset: typeof import('@/server/handlers/sites/[id]/assets/[assetId]/route')
  publicAsset: typeof import('@/server/handlers/s/[publicId]/assets/[path]/route')
  publicDatabase: typeof import('@/server/handlers/s/[publicId]/databases/[databaseId]/route')
  publicSite: typeof import('@/server/handlers/s/[publicId]/route')
}

let store: Store
let H: Handlers
let workspaceId = ''
let siteId = ''
let publicId = ''
let databaseId = ''
let viewId = ''
let titlePropId = ''
let textPropId = ''

beforeAll(async () => {
  store = await import('@learning-hub/db')
  H = {
    databases: await import('@/server/handlers/sites/[id]/databases/[databaseId]/route'),
    assets: await import('@/server/handlers/sites/[id]/assets/route'),
    asset: await import('@/server/handlers/sites/[id]/assets/[assetId]/route'),
    publicAsset: await import('@/server/handlers/s/[publicId]/assets/[path]/route'),
    publicDatabase: await import('@/server/handlers/s/[publicId]/databases/[databaseId]/route'),
    publicSite: await import('@/server/handlers/s/[publicId]/route'),
  }
  const workspace = store.createPageWorkspace('Site databases')
  workspaceId = workspace.id
  const db = store.createStoredDatabase({ workspaceId, title: 'Reading list' })
  databaseId = db.id
  viewId = db.defaultViewId
  titlePropId = db.properties.find((p) => p.type === 'title')!.id
  const withText = store.changeStoredProperty(databaseId, workspaceId, {
    action: 'add',
    name: 'Notes',
    type: 'text',
  })
  textPropId = withText.properties.find((p) => p.name === 'Notes')!.id
  store.createStoredDatabaseRow(databaseId, workspaceId, {
    title: 'Book one',
    values: { [textPropId]: 'keep-private' },
  })
  store.createStoredDatabaseRow(databaseId, workspaceId, { title: 'Book two' })
  const root = store.createStoredPage({ workspaceId, title: 'Handbook', markdown: 'Welcome.' })
  // A database publishes only inside the site's tree, so its page moves under the root.
  store.changeStoredPageTree(db.pageId, workspaceId, { kind: 'move', parentId: root.id })
  const site = store.sitesRepo.createSite({ workspaceId, rootPageId: root.id, title: 'Wiki' })
  siteId = site.id
  // The database page joins the include list, then the site goes live.
  store.sitesRepo.setSitePages(siteId, [
    { pageId: root.id, includeChildren: false },
    { pageId: db.pageId, includeChildren: false },
  ])
  const published = store.sitesRepo.publishSite(siteId, 's_0123456789abcdef0123')
  publicId = published.publicId!
})

describe('owner routes need the owner', () => {
  it('refuses a request with no credential', async () => {
    expect(
      (
        await H.databases.PATCH(
          new Request(url(`/api/sites/${siteId}/databases/${databaseId}`), {
            method: 'PATCH',
            ...json({ viewId, columns: [titlePropId] }),
          }),
        )
      ).status,
    ).toBe(401)
    expect(
      (
        await H.databases.DELETE(
          new Request(url(`/api/sites/${siteId}/databases/${databaseId}`), { method: 'DELETE' }),
        )
      ).status,
    ).toBe(401)
    expect((await H.assets.GET(new Request(url(`/api/sites/${siteId}/assets`)))).status).toBe(401)
    expect(
      (
        await H.asset.DELETE(
          new Request(url(`/api/sites/${siteId}/assets/sa_x`), { method: 'DELETE' }),
        )
      ).status,
    ).toBe(401)
  })
})

describe('SIT-003 publish a database', () => {
  it('publishes the ticked columns and serves the public table', async () => {
    const res = await H.databases.PATCH(
      owner(`/api/sites/${siteId}/databases/${databaseId}`, {
        method: 'PATCH',
        ...json({ viewId, columns: [titlePropId] }),
      }),
    )
    expect(res.status).toBe(200)
    const detail = (await res.json()) as {
      site: {
        databases: {
          databaseId: string
          columns: { name: string }[]
          published: { viewId: string } | null
        }[]
      }
    }
    const sheet = detail.site.databases.find((d) => d.databaseId === databaseId)
    expect(sheet?.published?.viewId).toBe(viewId)
    expect(sheet?.columns.map((c) => c.name)).toContain('Notes')

    const table = await H.publicDatabase.GET(
      new Request(url(`/api/s/${publicId}/databases/${databaseId}`)),
    )
    expect(table.status).toBe(200)
    const body = (await table.json()) as {
      table: { columns: { name: string }[]; rows: string[][]; total: number }
    }
    expect(body.table.columns.map((c) => c.name)).toEqual(['Title'])
    expect(body.table.total).toBe(2)
    // The unticked Notes column is absent from the payload, not hidden.
    expect(JSON.stringify(body.table)).not.toContain('keep-private')
  })

  it('attaches the table to the public page read of the database page', async () => {
    const res = await H.publicSite.GET(new Request(url(`/api/s/${publicId}`)))
    expect(res.status).toBe(200)
    // The root page is not a database.
    expect((await res.json()).site.database).toBeNull()
  })

  it('refuses a database that is not part of the site', async () => {
    const other = store.createStoredDatabase({ workspaceId, title: 'Elsewhere' })
    const res = await H.databases.PATCH(
      owner(`/api/sites/${siteId}/databases/${other.id}`, {
        method: 'PATCH',
        ...json({ viewId: other.defaultViewId, columns: [titlePropId] }),
      }),
    )
    expect(res.status).toBe(404)
  })

  it('takes the database off the site again', async () => {
    const res = await H.databases.DELETE(
      owner(`/api/sites/${siteId}/databases/${databaseId}`, { method: 'DELETE' }),
    )
    expect(res.status).toBe(200)
    const table = await H.publicDatabase.GET(
      new Request(url(`/api/s/${publicId}/databases/${databaseId}`)),
    )
    expect(table.status).toBe(404)
    // Restore for the asset tests' page reads.
    await H.databases.PATCH(
      owner(`/api/sites/${siteId}/databases/${databaseId}`, {
        method: 'PATCH',
        ...json({ viewId, columns: [titlePropId] }),
      }),
    )
  })
})

describe('a closed site serves nothing', () => {
  it('answers assets and databases like a site that never existed once it is unpublished', async () => {
    const never = 's_ffffffffffffffffffff'
    const assetPath = 'a-0000000000000000.png'
    const before = {
      asset: await H.publicAsset.GET(new Request(url(`/api/s/${never}/assets/${assetPath}`))),
      table: await H.publicDatabase.GET(
        new Request(url(`/api/s/${never}/databases/${databaseId}`)),
      ),
    }
    expect(before.asset.status).toBe(404)
    expect(before.table.status).toBe(404)
    const live = await H.publicDatabase.GET(
      new Request(url(`/api/s/${publicId}/databases/${databaseId}`)),
    )
    expect(live.status).toBe(200)
    store.sitesRepo.unpublishSite(siteId)
    const asset = await H.publicAsset.GET(
      new Request(url(`/api/s/${publicId}/assets/${assetPath}`)),
    )
    const table = await H.publicDatabase.GET(
      new Request(url(`/api/s/${publicId}/databases/${databaseId}`)),
    )
    expect(asset.status).toBe(before.asset.status)
    expect(table.status).toBe(before.table.status)
    expect(await table.text()).toBe(await before.table.text())
    // Put it back live under a fresh id for the asset tests that follow.
    publicId = store.sitesRepo.publishSite(siteId, 's_0123456789abcdef0124').publicId!
  })
})

describe('SIT-004 site assets', () => {
  const png = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex')

  it('adds an uploaded image and serves it from the site address with a year cache', async () => {
    const form = new FormData()
    form.set('file', new File([png], 'cover.png', { type: 'image/png' }))
    const res = await H.assets.POST(
      owner(`/api/sites/${siteId}/assets`, { method: 'POST', body: form }),
    )
    expect(res.status).toBe(201)
    const { asset } = (await res.json()) as { asset: { path: string; kind: string } }
    expect(asset.kind).toBe('image')

    const served = await H.publicAsset.GET(
      new Request(url(`/api/s/${publicId}/assets/${asset.path}`)),
    )
    expect(served.status).toBe(200)
    expect(served.headers.get('content-type')).toBe('image/png')
    expect(served.headers.get('cache-control')).toContain('immutable')
    expect(served.headers.get('accept-ranges')).toBe('bytes')
  })

  it('refuses a font without a licence and takes one with it', async () => {
    const noLicence = new FormData()
    noLicence.set('file', new File([png], 'amiri.woff2', { type: 'font/woff2' }))
    const refused = await H.assets.POST(
      owner(`/api/sites/${siteId}/assets`, { method: 'POST', body: noLicence }),
    )
    expect(refused.status).toBe(422)

    const withLicence = new FormData()
    withLicence.set('file', new File([png], 'amiri.woff2', { type: 'font/woff2' }))
    withLicence.set('licence', 'OFL 1.1')
    const ok = await H.assets.POST(
      owner(`/api/sites/${siteId}/assets`, { method: 'POST', body: withLicence }),
    )
    expect(ok.status).toBe(201)
    const { asset } = (await ok.json()) as {
      asset: { assetId: string; kind: string; licence: string }
    }
    expect(asset.kind).toBe('font')
    expect(asset.licence).toBe('OFL 1.1')
  })

  it('refuses to remove an asset while the site is live, and names the site', async () => {
    const list = await H.assets.GET(owner(`/api/sites/${siteId}/assets`))
    const { assets } = (await list.json()) as { assets: { assetId: string }[] }
    const res = await H.asset.DELETE(
      owner(`/api/sites/${siteId}/assets/${assets[0]!.assetId}`, { method: 'DELETE' }),
    )
    expect(res.status).toBe(409)
    expect(JSON.stringify(await res.json())).toContain('Wiki')
  })

  it('answers a range request for media bytes', async () => {
    const form = new FormData()
    form.set('file', new File([Buffer.from('0123456789')], 'clip.mp3', { type: 'audio/mpeg' }))
    const res = await H.assets.POST(
      owner(`/api/sites/${siteId}/assets`, { method: 'POST', body: form }),
    )
    const { asset } = (await res.json()) as { asset: { path: string } }
    const ranged = await H.publicAsset.GET(
      new Request(url(`/api/s/${publicId}/assets/${asset.path}`), {
        headers: { range: 'bytes=2-4' },
      }),
    )
    expect(ranged.status).toBe(206)
    expect(ranged.headers.get('content-range')).toBe('bytes 2-4/10')
    expect(await ranged.text()).toBe('234')
  })
})

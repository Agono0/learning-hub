/** DBS-306: Markdown files imported as rows through the import/markdown route. */
import { type Body, type RouteModules, routes } from './helpers/json'
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'md-api-')), 'db.sqlite')
let H: RouteModules
let dbm: typeof import('@learning-hub/db')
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
  dbm = await import('@learning-hub/db')
  H = routes({
    root: await import('@/server/handlers/databases/route'),
    md: await import('@/server/handlers/databases/[id]/import/markdown/route'),
    rollback: await import('@/server/handlers/databases/[id]/import/rollback/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
  })
})
async function setup() {
  const { workspace: w } = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name: 'MD' }))
  ).json()
  const scope = `workspaceId=${w.id}`
  const { database: d } = await (
    await H.root.POST(req(`databases?${scope}`, 'POST', { title: 'Vault' }))
  ).json()
  const post = async (body: unknown, status = 200) => {
    const res = await H.md.POST(
      req(`databases/${d.id}/import/markdown?${scope}`, 'POST', body),
      ctx(d.id),
    )
    expect(res.status).toBe(status)
    return res.json()
  }
  return { w, d, scope, post, state: () => dbm.getStoredDatabase(d.id, w.id) }
}
const FILES = [
  { name: 'vault/أ.md', text: '---\nmood: happy\n---\nSee [[ب]] for more.' },
  { name: 'vault/ب.md', text: '# Second\n\ntext' },
  { name: 'pic.png', text: 'x' },
]

it('previews without writing, then commits once with a single Frontmatter property', async () => {
  const { post, state } = await setup()
  const preview = await post({ files: FILES })
  expect(preview.committed).toBe(false)
  expect(preview.plan.rows).toHaveLength(2)
  expect(state().rows.filter((r) => r.deletedAt === null)).toHaveLength(0)
  const done = await post({ files: FILES, fingerprint: preview.plan.fingerprint })
  expect(done.committed).toBe(true)
  expect(done.runId).toBeTruthy()
  const s = state()
  expect(
    s.rows
      .filter((r) => r.deletedAt === null)
      .map((r) => r.title)
      .sort(),
  ).toEqual(['أ', 'ب'])
  expect(s.properties.filter((p) => p.name === 'Frontmatter')).toHaveLength(1)
  // A second import reuses the property rather than adding another.
  const again = await post({ files: FILES })
  await post({ files: FILES, fingerprint: again.plan.fingerprint })
  expect(state().properties.filter((p) => p.name === 'Frontmatter')).toHaveLength(1)
})

it('resolves wiki links between files imported together', async () => {
  const { post, w } = await setup()
  const p = await post({ files: FILES })
  await post({ files: FILES, fingerprint: p.plan.fingerprint })
  const { getDb, workspacePageLinks } = dbm as unknown as Body
  const links = getDb().select().from(workspacePageLinks).all()
  expect(links.some((l: Body) => l.rawTarget === 'ب' && l.targetPageId)).toBe(true)
  expect(w.id).toBeTruthy()
})

it('rejects a stale fingerprint and undoes the import through rollback', async () => {
  const { post, d, scope, state } = await setup()
  const p = await post({ files: FILES })
  const stale = await post({ files: FILES, fingerprint: 'a'.repeat(64) }, 400)
  expect(JSON.stringify(stale)).toContain('stale')
  const done = await post({ files: FILES, fingerprint: p.plan.fingerprint })
  const res = await H.rollback.POST(
    req(`databases/${d.id}/import/rollback?${scope}`, 'POST', {
      runId: done.runId,
      skipEdited: true,
    }),
    ctx(d.id),
  )
  expect(res.status).toBe(200)
  expect(state().rows.filter((r) => r.deletedAt === null)).toHaveLength(0)
})

it('imports converted Notion pages: ids stripped, a Notion link resolved to the other page', async () => {
  const { convertNotionFiles } = await import('@learning-hub/core/databases/import-notion')
  const A = 'a1b2c3d4e5f60718293a4b5c6d7e8f90'
  const B = '0123456789abcdef0123456789abcdef'
  const { post, state, w } = await setup()
  const files = convertNotionFiles(
    [
      { name: `Export/Plan ${B}.md`, text: `# Plan\n\nSee [x](Other%20${A}.md).\n` },
      { name: `Export/Other ${A}.md`, text: '# Other\n\nbody' },
    ],
    state(),
  )
  const preview = await post({ files })
  expect(preview.plan.rows.map((r: { title: string }) => r.title).sort()).toEqual(['Other', 'Plan'])
  await post({ files, fingerprint: preview.plan.fingerprint })
  const { getDb, workspacePageLinks, workspacePages } = dbm as unknown as Body
  const pages = getDb().select().from(workspacePages).all()
  const other = pages.find((p: Body) => p.title === 'Other' && p.workspaceId === w.id)
  const links = getDb().select().from(workspacePageLinks).all()
  expect(links.some((l: Body) => l.rawTarget === 'Other' && l.targetPageId === other.id)).toBe(true)
})

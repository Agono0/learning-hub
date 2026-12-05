/**
 * A public route's reason is a claim; this checks the claim against the database (#3476).
 *
 * `every-route-requires-a-principal.test.ts` skips every public route, and the only thing it asserts
 * about one is that its reason is longer than 40 characters. A reason that says "nothing here
 * writes" therefore passes whether or not the route writes.
 *
 * This runs a public GET against a fresh database holding one live fixture and compares a snapshot
 * of every table before and after. The snapshot is every row of every table, so an audit row, a
 * meter row or a counter all count. A canary (a public POST that is known to write) proves the
 * snapshot can see a write at all, so the test cannot pass because the snapshot is blind.
 *
 * Coverage is the ratchet in `fixtures/public-routes-unprobed-get.json`: public routes with a GET
 * that no probe here exercises yet. It can only shrink, and a new public GET fails the suite until it
 * has a probe or a line in that file, so a route cannot be public and unwatched by accident.
 */
import { mkdtempSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { beforeAll, describe, expect, it } from 'vitest'
import { PUBLIC_ROUTES } from '@learning-hub/core'
import { ownerHeaders } from './helpers/principal'
import unprobed from './fixtures/public-routes-unprobed-get.json'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'public-effects-')), 'effects.db')

const here = dirname(fileURLToPath(import.meta.url))
const APP = resolve(here, '../app')

type Handler = (req: Request, ctx?: unknown) => Promise<Response>

const owner = (p: string, init: RequestInit = {}) =>
  new Request(`http://localhost${p}`, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })
const json = (body: unknown) => ({
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})
const idCtx = (id: string) => ({ params: Promise.resolve({ id }) })
const tokenCtx = (token: string) => ({ params: Promise.resolve({ token }) })
const anon = (path: string, init: RequestInit = {}) =>
  new Request(`http://localhost${path}`, {
    ...init,
    headers: {
      host: 'localhost',
      'sec-fetch-site': 'same-origin',
      ...(init.headers as Record<string, string> | undefined),
    },
  })

let store: typeof import('@learning-hub/db')
let token = ''

/** Every row of every table, as one string per table, so a changed value counts and not only a count. */
function snapshot(): Record<string, string> {
  const raw = store.getDb().$client as {
    prepare: (sql: string) => { all: () => Record<string, unknown>[] }
  }
  const tables = raw
    .prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`)
    .all() as { name: string }[]
  const out: Record<string, string> = {}
  for (const { name } of tables) {
    out[name] = JSON.stringify(raw.prepare(`SELECT * FROM "${name}"`).all())
  }
  return out
}

function changedTables(before: Record<string, string>, after: Record<string, string>): string[] {
  return Object.keys(after)
    .filter((name) => before[name] !== after[name])
    .sort()
}

beforeAll(async () => {
  store = await import('@learning-hub/db')
  const pages = await import('@/server/handlers/pages/route')
  const linkAccess = await import('@/server/handlers/pages/[id]/link-access/route')
  const publish = await import('@/server/handlers/pages/[id]/publish/route')
  const workspace = store.createPageWorkspace('Public effects')
  const scope = `workspaceId=${workspace.id}`
  const doc = (
    await (
      await pages.POST(
        owner(`/api/pages?${scope}`, {
          method: 'POST',
          ...json({ title: 'Live', markdown: '# Live\n' }),
        }),
      )
    ).json()
  ).page
  await linkAccess.POST(
    owner(`/api/pages/${doc.id}/link-access?${scope}`, {
      method: 'POST',
      ...json({ state: 'anyone' }),
    }),
    idCtx(doc.id),
  )
  const res = await publish.POST(
    owner(`/api/pages/${doc.id}/publish?${scope}`, { method: 'POST', ...json({}) }),
    idCtx(doc.id),
  )
  expect(res.status).toBe(200)
  token = ((await res.json()) as { publish: { token: string | null } }).publish.token ?? ''
  expect(token).not.toBe('')
})

/** The public GETs this file exercises against a live fixture, keyed by their declared route. */
const PROBES: Record<string, () => Promise<Response>> = {
  'api/public/pages/[token]': async () => {
    const mod = await import('@/server/handlers/public/pages/[token]/route')
    return (mod.GET as Handler)(anon(`/api/public/pages/${token}`), tokenCtx(token))
  },
}

describe('public GET routes write nothing a live fixture can show', () => {
  for (const [path, run] of Object.entries(PROBES)) {
    it(`${path} answers a live fixture and changes no table`, async () => {
      const before = snapshot()
      const res = await run()
      expect(res.status, `${path} answers the live fixture, not a 404`).toBe(200)
      expect(
        changedTables(before, snapshot()),
        `${path} wrote while the reason says it reads`,
      ).toEqual([])
    })
  }

  it('the snapshot sees a write: a public report changes a table', async () => {
    const mod = await import('@/server/handlers/public/pages/[token]/report/route')
    const before = snapshot()
    const res = await (mod.POST as Handler)(
      anon(`/api/public/pages/${token}/report`, {
        method: 'POST',
        ...json({ reason: 'spam' }),
      }),
      tokenCtx(token),
    )
    expect(res.status, await res.clone().text()).toBeLessThan(300)
    expect(changedTables(before, snapshot()).length).toBeGreaterThan(0)
  })
})

function routeFiles(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) routeFiles(p, out)
    else if (name === 'route.ts') out.push(p)
  }
  return out
}

/** Declared public routes whose handler module exports a GET. */
function publicGets(): string[] {
  return Object.keys(PUBLIC_ROUTES)
    .filter((path) => {
      const shim = join(APP, path, 'route.ts')
      const source = readFileSync(shim, 'utf8')
      return /\bGET\b/.test(source)
    })
    .sort()
}

describe('every public GET is probed or listed', () => {
  it('lists exactly the public GET routes no probe covers', () => {
    const covered = new Set(Object.keys(PROBES))
    const expected = publicGets().filter((path) => !covered.has(path))
    expect(
      expected,
      'a public GET with no probe: add a probe above, or add it to fixtures/public-routes-unprobed-get.json',
    ).toEqual([...unprobed.routes].sort())
  })

  it('names only routes that still exist', () => {
    const tree = new Set(
      routeFiles(join(APP, 'api')).map((file) =>
        relative(APP, file)
          .split('\\')
          .join('/')
          .replace(/\/route\.ts$/, ''),
      ),
    )
    expect(unprobed.routes.filter((path) => !tree.has(path))).toEqual([])
  })
})

/**
 * POST /api/templates/installs/[id]/rollback is the owner's session and nothing else.
 *
 * The route asked for `content.edit`, which `page:write` carries, so a key minted for a page could
 * restore a snapshot over a template install: rewrite the copy, pin it back to the older version and
 * mark the update it undid as `rolled_back`, with nobody present to answer for it. The install is
 * content, so the capability is still the right one to name - what a key cannot have is the route.
 * `requireSessionOnly` keeps the `content.edit` check and answers a key 403 `session_required`.
 *
 * The key is minted for real (`mintRestrictedKey`) with `page:write`, the scope that used to reach
 * the route, so the refusal is the route refusing a credential the app issued. The owner's session
 * still rolls back, and that case is what proves the route works rather than refusing everyone: the
 * copy comes back from 2.0.0 to the 1.0.0 the snapshot holds.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { parseTemplateDocument, type TemplateDocument } from '@learning-hub/core/template-doc'
import { installFromRelease, snapshotInstall } from '@learning-hub/core/template-package'
import type { StoredInstall } from '@learning-hub/core/template-package/install-store'
import { saveSnapshot } from '@learning-hub/db/repos/template-updates'
import { listTemplateInstalls, saveTemplateInstall } from '@learning-hub/db/repos/template-builder'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-rollback-session-')), 'r.db')

const ORIGIN = 'http://localhost'
const INSTALL = 'install-rollback'
const NOW = 1_800_000_000_000
const R = 'r'.repeat(21)
const A = 'a'.repeat(21)

let ROUTE: typeof import('../src/server/handlers/templates/installs/[id]/rollback/route')
let owner: TestOwner
let key: RestrictedKey

function doc(version: string): TemplateDocument {
  const parsed = parseTemplateDocument({
    schema: 1,
    templateId: 't',
    title: 'T',
    pages: [{ id: 'p', title: 'P', root: R }],
    nodes: {
      [R]: { id: R, kind: 'stack', children: [A] },
      [A]: { id: A, kind: 'text', props: { text: version }, lock: 'open' },
    },
    breakpoints: [{ id: 'base', label: 'b', condition: { type: 'none' } }],
  })
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.issues))
  return parsed.doc
}

const versionOnDisk = () => listTemplateInstalls().find((row) => row.id === INSTALL)?.install.version

const rollback = (headers: Record<string, string>) =>
  ROUTE.POST(
    new Request(new URL(`/api/templates/installs/${INSTALL}/rollback`, ORIGIN), {
      method: 'POST',
      headers: { ...headers, 'content-type': 'application/json' },
      body: '{}',
    }),
    { params: Promise.resolve({ id: INSTALL }) },
  )

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  key = mintRestrictedKey(owner, { scopes: ['page:write'], origin: ORIGIN })
  ROUTE = await import('../src/server/handlers/templates/installs/[id]/rollback/route')

  // The copy as it was before an update, kept as the snapshot a rollback restores...
  const installV1 = installFromRelease(doc('1.0.0'), '1.0.0')
  const stored: StoredInstall = {
    id: INSTALL,
    installedAt: 1_000,
    install: { ...installV1, nodeState: { [A]: 'learner answer' } },
    updates: [],
  }
  saveSnapshot(snapshotInstall(stored, 'snap-1', NOW, 'pre-update'))
  // ...and the copy as it stands now, on the newer version the update brought.
  saveTemplateInstall(INSTALL, installFromRelease(doc('2.0.0'), '2.0.0'), NOW)
})

describe('a key on the rollback', () => {
  it('is refused with session_required, not a capability', async () => {
    const res = await rollback(key.headers)
    expect(res.status).toBe(403)
    const body = (await res.json()) as { code?: string; detail?: { code?: string } }
    expect(body.code ?? body.detail?.code).toBe('session_required')
  })

  it('leaves the copy where it was', () => {
    expect(versionOnDisk()).toBe('2.0.0')
  })
})

describe('the owner session', () => {
  it('still rolls the copy back to the version the snapshot holds', async () => {
    const res = await ROUTE.POST(owner.request(`/api/templates/installs/${INSTALL}/rollback`, {
      method: 'POST',
      json: {},
    }), { params: Promise.resolve({ id: INSTALL }) })
    expect(res.status).toBe(200)
    const body = (await res.json()) as { ok?: boolean; version?: string }
    expect(body.ok).toBe(true)
    expect(body.version).toBe('1.0.0')
    expect(versionOnDisk()).toBe('1.0.0')
  })
})

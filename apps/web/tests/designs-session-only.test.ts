/**
 * Both methods of /api/designs are a session and nothing else (#5427).
 *
 * A stored design is the install's own row: `listDesigns()` takes no argument and the designs table
 * has no owner and no workspace column, so no scope can name what a key's answer would be scoped to.
 * Asking for `content.read` on the read and `content.create` on the write bounded the key by the
 * workspace's content rather than by the row it was reaching, and `page:write` carries both, so a
 * key minted for a page could read, create, update, archive, restore and activate the design systems.
 *
 * The key is minted for real (`mintRestrictedKey`) with `page:write`, the scope that used to reach
 * both methods, so the refusal is the route refusing a credential the app issued rather than a stub
 * standing in for authentication. The owner's own session still reads and writes a design, which is
 * what keeps the fix from being a lockout, and each refused call is checked for the row it did not
 * write.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { BUILTIN_DESIGNS } from '@learning-hub/core/design-systems'
import { makeTestOwner, ownerHeaders, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-designs-session-')), 'd.db')

const URL_BASE = 'http://localhost:3000/api/designs'

let R: typeof import('../src/server/handlers/designs/route')
let repo: typeof import('@learning-hub/db/repos/designs')
let owner: TestOwner
let key: RestrictedKey

beforeAll(async () => {
  owner = await makeTestOwner()
  key = mintRestrictedKey(owner, { scopes: ['page:write'] })
  repo = await import('@learning-hub/db/repos/designs')
  R = await import('../src/server/handlers/designs/route')
})

const errorCode = async (res: Response): Promise<string | undefined> => {
  const body = (await res.json()) as { code?: string; error?: string; detail?: { code?: string } }
  return body.code ?? body.detail?.code ?? body.error
}

function createDesignRequest(headers: Record<string, string>, id: string): Request {
  return new Request(URL_BASE, {
    method: 'POST',
    headers: { ...headers, 'content-type': 'application/json' },
    body: JSON.stringify({
      action: 'create',
      doc: { ...BUILTIN_DESIGNS[1], id },
    }),
  })
}

describe('reading and writing a design', () => {
  it('refuses a page:write key on the read, and returns no designs', async () => {
    const res = await R.GET(new Request(URL_BASE, { headers: key.headers }))
    expect(res.status).toBe(403)
    // One read of the body: the refusal is also checked for the list it did not return.
    const body = (await res.json()) as { code?: string; detail?: { code?: string }; error?: string }
    expect(body.code ?? body.detail?.code ?? body.error).toBe('session_required')
    expect('designs' in body).toBe(false)
  })

  it('still lets the owner session read', async () => {
    const res = await R.GET(new Request(URL_BASE, { headers: ownerHeaders() }))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { designs?: unknown[]; builtins?: unknown[] }
    expect(Array.isArray(body.designs)).toBe(true)
    expect(Array.isArray(body.builtins)).toBe(true)
  })

  it('refuses a page:write key and writes no row', async () => {
    const before = repo.listDesigns().length
    const res = await R.POST(createDesignRequest(key.headers, 'session-only-refused'))
    expect(res.status).toBe(403)
    expect(await errorCode(res)).toBe('session_required')
    expect(repo.listDesigns().length).toBe(before)
    expect(repo.listDesigns().some((d) => d.id === 'session-only-refused')).toBe(false)
  })

  it('still lets the owner session create one', async () => {
    const before = repo.listDesigns().length
    const res = await R.POST(createDesignRequest(ownerHeaders(), 'session-only-created'))
    expect(res.status).toBe(201)
    expect(repo.listDesigns().length).toBe(before + 1)
    expect(repo.listDesigns().some((d) => d.id === 'session-only-created')).toBe(true)
  })
})

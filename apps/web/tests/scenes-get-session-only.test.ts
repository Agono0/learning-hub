/**
 * GET /api/scenes is a session and nothing else (#4853).
 *
 * The route asked for `content.read`, and `page:read` translates to that capability
 * (`packages/core/src/publicapi/scopes.ts`), so any key minted for a page scope read every
 * non-deleted scene and the ids of the hidden ones. The rows are the install's own: `listScenes()`
 * and `listHiddenSceneIds()` take no argument, and the scenes table has no owner and no workspace
 * column, so there is nothing to scope a key to. The refusal is explicit instead.
 *
 * The key is minted for real (`mintRestrictedKey`), so the refusal is the route refusing a
 * credential the app issued, not a stub standing in for authentication. The owner's own session
 * still reads the list, which is what keeps the fix from being a lockout.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-scenes-session-')), 's.db')

let R: typeof import('../src/server/handlers/scenes/route')
let owner: TestOwner
let key: RestrictedKey

beforeAll(async () => {
  owner = await makeTestOwner()
  key = mintRestrictedKey(owner, { scopes: ['page:read'] })
  R = await import('../src/server/handlers/scenes/route')
})

const errorCode = async (res: Response): Promise<string | undefined> => {
  const body = (await res.json()) as { code?: string; error?: string; detail?: { code?: string } }
  return body.code ?? body.detail?.code ?? body.error
}

describe('reading the installed scenes', () => {
  it('refuses a page:read key, the scope that used to read it', async () => {
    const res = await R.GET(
      new Request('http://localhost:3000/api/scenes', { headers: key.headers }),
    )
    expect(res.status).toBe(403)
    expect(await errorCode(res)).toBe('session_required')
  })

  it('still lets the owner session read the list', async () => {
    const res = await R.GET(owner.request('/api/scenes'))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { scenes?: unknown[]; hidden?: unknown[] }
    expect(Array.isArray(body.scenes)).toBe(true)
    expect(Array.isArray(body.hidden)).toBe(true)
  })
})

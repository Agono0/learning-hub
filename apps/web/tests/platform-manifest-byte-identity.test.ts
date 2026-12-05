/**
 * The public declaration for GET /api/platform/manifest, checked rather than asserted.
 *
 * `packages/core/src/permissions/guard.ts` lists the manifest route in PUBLIC_ROUTES, so it answers
 * without a principal. That is only safe while the document does not depend on who is asking: the
 * same request with a session and without one has to produce the same bytes.
 *
 * Both requests are made against the real handler - not against a fixture that builds the body,
 * which would prove nothing about what a caller receives - and the two responses are compared byte
 * for byte. A handler that ever starts varying on the caller fails here, which is the whole point:
 * the declaration becomes a checked claim instead of a comment next to a list.
 *
 * The second case exists so the first cannot pass for the wrong reason. If the session cookie were
 * rejected, the "signed-in" request would be an anonymous one and the byte comparison would be
 * comparing anonymous with anonymous - green, and proving nothing. So the session is shown to
 * resolve to the paired owner, and the anonymous request is shown to be refused a principal.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-manifest-bytes-')), 'test.db')

/** One URL for both requests, so the only difference between them is the session. */
const MANIFEST_URL = 'http://localhost:3000/api/platform/manifest'

let GET: (req: Request) => Promise<Response>
let requirePrincipal: typeof import('../src/lib/auth').requirePrincipal
let owner: TestOwner

beforeAll(async () => {
  GET = (await import('../src/server/handlers/platform/manifest/route')).GET
  requirePrincipal = (await import('../src/lib/auth')).requirePrincipal
  owner = await makeTestOwner({ origin: 'http://localhost:3000' })
})

const bytes = async (res: Response): Promise<Uint8Array> => new Uint8Array(await res.arrayBuffer())

describe('the manifest answers the same document whoever asks', () => {
  it('answers an anonymous caller and a signed-in caller with identical bytes, so the public declaration is checked', async () => {
    const anonymous = await GET(new Request(MANIFEST_URL))
    const signedIn = await GET(owner.request(MANIFEST_URL))

    expect(anonymous.status).toBe(200)
    expect(signedIn.status).toBe(200)
    expect(signedIn.headers.get('content-type')).toBe(anonymous.headers.get('content-type'))

    const anonymousBytes = await bytes(anonymous)
    const signedInBytes = await bytes(signedIn)

    // A body of nothing would compare equal to another body of nothing, so pin that there is one.
    expect(anonymousBytes.byteLength).toBeGreaterThan(0)
    expect(signedInBytes).toEqual(anonymousBytes)
  })

  it('is comparing a real session against a real anonymous caller, not anonymous against anonymous', async () => {
    // The signed-in request resolves to the paired owner through the real resolver.
    const principal = requirePrincipal(owner.request(MANIFEST_URL))
    expect(principal.actorId).toBe(owner.actorId)

    // And the same request without the cookie is refused a principal, which is what makes the
    // route's presence in PUBLIC_ROUTES a decision rather than a formality.
    expect(() => requirePrincipal(new Request(MANIFEST_URL))).toThrow()
  })
})

/**
 * POST /api/platform/capabilities caps the preview input at 64 KiB of bytes, not of UTF-16 units.
 *
 * The route measured `JSON.stringify(body).length`, which is the number of UTF-16 code units: a body
 * of non-ASCII text is one unit per character and two to four bytes per character in UTF-8, so a
 * preview input could be twice the stated size and still pass. The cap counts encoded bytes now, and
 * the two cases below are the same character count either side of it: the smaller body is accepted,
 * the larger one is refused with 413.
 */
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-preview-cap-')), 'p.db')

const ORIGIN = 'http://localhost:3000'
const CAP = 64 * 1024

let POST: typeof import('../src/server/handlers/platform/capabilities/route').POST

beforeAll(async () => {
  POST = (await import('../src/server/handlers/platform/capabilities/route')).POST
})

/** A preview body whose UTF-16 length is `chars` and whose UTF-8 length is about twice that. */
const bodyOf = (chars: number) =>
  new Request(new URL('/api/platform/capabilities', ORIGIN), {
    method: 'POST',
    headers: { ...ownerHeaders(ORIGIN), 'content-type': 'application/json' },
    body: JSON.stringify({ action: 'time', text: 'ع'.repeat(chars) }),
  })

describe('the preview input cap', () => {
  it('accepts a multi-byte body under the cap', async () => {
    // ~30k characters: 30k UTF-16 units and ~60k bytes, inside 64 KiB either way.
    const res = await POST(bodyOf(30_000))
    expect(res.status).toBe(200)
  })

  it('refuses a multi-byte body over the cap at the byte count, not the unit count', async () => {
    // ~40k characters: 40k UTF-16 units (under the cap as it used to be measured) and ~80k bytes.
    const body = bodyOf(40_000)
    const text = (await body.clone().text()).length
    expect(text).toBeLessThan(CAP)
    const res = await POST(body)
    expect(res.status).toBe(413)
    expect(await res.json()).toMatchObject({ ok: false })
  })
})

describe('the two vault policy headers', () => {
  // The header of a handler is the first thing a reader trusts, and both of these said the route was
  // declared PUBLIC_BY_DESIGN in the core table. Neither is in it, and both handlers ask for
  // `vault.read`, so the header is checked against what the file actually does.
  const here = dirname(fileURLToPath(import.meta.url))
  for (const name of ['log-policy', 'metadata-policy']) {
    it(`${name} says it is not public, and asks for vault.read`, () => {
      const source = readFileSync(
        join(here, '..', 'src', 'server', 'handlers', 'vault', name, 'route.ts'),
        'utf8',
      )
      expect(source).toContain('NOT public')
      expect(source).toContain("capability: 'vault.read'")
    })
  }
})

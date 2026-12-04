/**
 * CNV-001 and CNV-007 at the seam: `/api/capture/link` converts the page with the fidelity converter
 * and answers with the loss list beside the markdown, so a caller that saves the capture keeps what
 * the conversion dropped instead of throwing it away (spec 17.09).
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { setPinnedFetch } from '../src/server/bounded-fetch'
import { POST } from '../src/server/handlers/capture/link/route'
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-owner-')), 'api.db')

const paragraph = (n: number) =>
  `<p>Paragraph ${n} explains spaced repetition in enough words that the article region wins over the whole document, because the legacy converter needs two hundred characters before it trusts a region.</p>`

const PAGE = `<!doctype html><html><head><title>A guide</title></head><body>
<article><h1>A guide</h1>
${paragraph(1)}
<p>See <a href="/docs">the docs</a> for the schedule.</p>
<table><tr><th>Name</th><th>Age</th></tr><tr><td>Ann</td><td>31</td></tr></table>
<p><a href="javascript:void(0)">a script link</a> keeps only its text.</p>
${paragraph(2)}
</article></body></html>`

function post(extract: 'title' | 'article') {
  return POST(
    new Request('http://localhost/api/capture/link', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...ownerHeaders() },
      body: JSON.stringify({ url: 'https://example.com/a', extract }),
    }),
  )
}

beforeEach(() => {
  setPinnedFetch(async () => new Response(PAGE, { status: 200 }))
})
afterEach(() => setPinnedFetch(null))

describe('capture link conversion', () => {
  it('answers with the state, the per-kind losses and the two counts', async () => {
    const res = await post('article')
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      markdown: string | null
      conversion: {
        state: string
        losses: Record<string, number>
        sourceChars: number
        textChars: number
      }
    }
    expect(body.markdown).toContain('Name | Age')
    expect(body.conversion.state).not.toBe('clean')
    expect(body.conversion.losses.link).toBeGreaterThanOrEqual(1)
    expect(body.conversion.sourceChars).toBeGreaterThan(0)
    expect(body.conversion.textChars).toBe(body.markdown!.length)
  })

  it('carries the same loss list on a title lookup, where the body does not leave the server', async () => {
    const res = await post('title')
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      markdown: string | null
      conversion: { state: string; losses: Record<string, number> }
    }
    expect(body.markdown).toBeNull()
    expect(body.conversion.losses.link).toBeGreaterThanOrEqual(1)
  })
})

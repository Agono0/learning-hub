/**
 * The POST share target (CAP-9): multipart in, a handoff id out, an oversize share refused with the
 * 25 MB limit named, and the kept file read back for the sheet and cleared after it is used.
 */
import { describe, expect, it } from 'vitest'
import { DELETE, GET, POST } from '../app/capture/share-target/route'

const base = 'http://localhost/capture/share-target'

function post(form: FormData): Promise<Response> {
  return POST(new Request(base, { method: 'POST', body: form }))
}

function handoffOf(res: Response): string {
  const location = new URL(res.headers.get('location') ?? '', base)
  expect(location.pathname).toBe('/capture/share')
  return location.searchParams.get('handoff') ?? ''
}

describe('POST /capture/share-target', () => {
  it('keeps a shared PDF and redirects to the sheet with a handoff id', async () => {
    const form = new FormData()
    form.set('title', 'Sleep paper')
    form.set('file', new File([new Uint8Array(2048)], 'sleep.pdf', { type: 'application/pdf' }))
    const res = await post(form)
    expect(res.status).toBe(303)
    const id = handoffOf(res)
    expect(id).toMatch(/^[0-9a-f]{32}$/)

    const meta = await (await GET(new Request(`${base}?handoff=${id}`))).json()
    expect(meta).toMatchObject({
      id,
      title: 'Sleep paper',
      fileName: 'sleep.pdf',
      mimeType: 'application/pdf',
      byteSize: 2048,
    })
    const bytes = await GET(new Request(`${base}?handoff=${id}&file=1`))
    expect((await bytes.arrayBuffer()).byteLength).toBe(2048)

    await DELETE(new Request(`${base}?handoff=${id}`, { method: 'DELETE' }))
    expect((await GET(new Request(`${base}?handoff=${id}`))).status).toBe(404)
  })

  it('keeps a shared link with no file', async () => {
    const form = new FormData()
    form.set('url', 'https://example.com/a')
    const id = handoffOf(await post(form))
    const meta = await (await GET(new Request(`${base}?handoff=${id}`))).json()
    expect(meta.url).toBe('https://example.com/a')
    expect(meta.fileName).toBeNull()
  })

  it('refuses a file over 25 MB and names the limit', async () => {
    const form = new FormData()
    form.set(
      'file',
      new File([new Uint8Array(25 * 1024 * 1024 + 1)], 'big.pdf', { type: 'application/pdf' }),
    )
    const res = await post(form)
    expect(res.status).toBe(303)
    const location = new URL(res.headers.get('location') ?? '', base)
    expect(location.searchParams.get('refused')).toBe('too-large')
    expect(location.searchParams.get('handoff')).toBeNull()
  })

  it('refuses a file type the target does not take', async () => {
    const form = new FormData()
    form.set('file', new File([new Uint8Array(10)], 'clip.mp4', { type: 'video/mp4' }))
    const location = new URL((await post(form)).headers.get('location') ?? '', base)
    expect(location.searchParams.get('refused')).toBe('unsupported-mime')
  })

  it('refuses an empty share and an unknown handoff id', async () => {
    const location = new URL((await post(new FormData())).headers.get('location') ?? '', base)
    expect(location.searchParams.get('refused')).toBe('empty')
    expect((await GET(new Request(`${base}?handoff=../../etc/passwd`))).status).toBe(404)
  })
})

/**
 * The POST share target (CAP-9): multipart in, a handoff id out, an oversize share refused with the
 * 25 MB limit named, and the kept file read back for the sheet and cleared after it is used.
 *
 * The route reads no session, because an OS share cannot send a header, so the id is not the whole
 * capability: POST sets an owner cookie and GET and DELETE refuse an id presented without it. Half
 * of what is asserted here is that binding, in both directions.
 */
import { describe, expect, it } from 'vitest'
import { PUBLIC_ROUTES, isPublicRoute } from '@learning-hub/core'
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

/** The owner cookie a POST set, as a browser would send it back. */
function cookieOf(res: Response): string {
  const header = res.headers.get('set-cookie') ?? ''
  const [pair] = header.split(';')
  expect(pair.startsWith('lh_share_owner=')).toBe(true)
  return pair
}

function get(id: string, cookie?: string, query = ''): Promise<Response> {
  return GET(
    new Request(`${base}?handoff=${id}${query}`, {
      headers: cookie === undefined ? {} : { cookie },
    }),
  )
}

function del(id: string, cookie?: string): Promise<Response> {
  return DELETE(
    new Request(`${base}?handoff=${id}`, {
      method: 'DELETE',
      headers: cookie === undefined ? {} : { cookie },
    }),
  )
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
    const cookie = cookieOf(res)

    const meta = await (await get(id, cookie)).json()
    expect(meta).toMatchObject({
      id,
      title: 'Sleep paper',
      fileName: 'sleep.pdf',
      mimeType: 'application/pdf',
      byteSize: 2048,
    })
    // The owner is a capability, so it never comes back in the answer.
    expect(meta.owner).toBeUndefined()

    const bytes = await get(id, cookie, '&file=1')
    expect((await bytes.arrayBuffer()).byteLength).toBe(2048)

    expect((await del(id, cookie)).status).toBe(200)
    expect((await get(id, cookie)).status).toBe(404)
  })

  it('sets an owner cookie scoped to the capture lane', async () => {
    const form = new FormData()
    form.set('url', 'https://example.com/a')
    const header = (await post(form)).headers.get('set-cookie') ?? ''
    expect(header).toContain('Path=/capture')
    expect(header).toContain('HttpOnly')
    expect(header).toContain('SameSite=Lax')
  })

  it('keeps a shared link with no file', async () => {
    const form = new FormData()
    form.set('url', 'https://example.com/a')
    const res = await post(form)
    const meta = await (await get(handoffOf(res), cookieOf(res))).json()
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
    expect((await get('../../etc/passwd')).status).toBe(404)
  })

  it('cuts every stored field to its own limit', async () => {
    const form = new FormData()
    form.set('title', 't'.repeat(400))
    form.set('text', 'x'.repeat(5000))
    form.set('url', `https://example.com/${'a'.repeat(3000)}`)
    form.set('app', 'n'.repeat(300))
    const res = await post(form)
    const meta = await (await get(handoffOf(res), cookieOf(res))).json()
    expect(meta.title).toHaveLength(300)
    expect(meta.text).toHaveLength(4000)
    expect(meta.url).toHaveLength(2048)
    expect(meta.sourceApp).toHaveLength(100)
  })
})

describe('the handoff id is not the capability on its own', () => {
  it('refuses a GET of a kept entry when no owner cookie is presented', async () => {
    const form = new FormData()
    form.set('text', 'a private note')
    const id = handoffOf(await post(form))

    expect((await get(id)).status).toBe(403)
    expect((await get(id, undefined, '&file=1')).status).toBe(403)
  })

  it('refuses a GET under another handoff owner cookie', async () => {
    const first = new FormData()
    first.set('text', 'mine')
    const second = new FormData()
    second.set('text', 'theirs')
    const mine = handoffOf(await post(first))
    const theirs = cookieOf(await post(second))

    expect((await get(mine, theirs)).status).toBe(403)
  })

  it('refuses a DELETE without the owner cookie and keeps the entry', async () => {
    const form = new FormData()
    form.set('text', 'still here')
    const res = await post(form)
    const id = handoffOf(res)
    const cookie = cookieOf(res)

    expect((await del(id)).status).toBe(403)
    expect((await get(id, cookie)).status).toBe(200)
  })
})

describe('the route is a declared decision, not an undeclared hole', () => {
  it('appears in PUBLIC_ROUTES with its reason', () => {
    expect(isPublicRoute('capture/share-target')).toBe(true)
    expect(PUBLIC_ROUTES['capture/share-target']).toMatch(/^PUBLIC_BY_DESIGN: /)
  })
})

/**
 * Embedding a published form (EMB-001, EMB-002; spec 14.10), driven against a temp SQLite
 * database: the owner names the origins that may frame the form, the snippet appears once one is
 * listed and never carries a secret, the embed route sends the owner's list and no X-Frame-Options,
 * a file-upload form cannot be embedded, and every change is audited.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-embed-')), 'embed.db')

const url = (p: string) => `http://embed.test${p}`
const owner = (p: string, body?: unknown) =>
  new Request(url(p), {
    ...(body === undefined ? {} : { method: 'POST' }),
    headers: { ...ownerHeaders(), 'content-type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })
const patch = (p: string, body: unknown) =>
  new Request(url(p), {
    method: 'PATCH',
    headers: { ...ownerHeaders(), 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

type Store = typeof import('@learning-hub/db')
type H = {
  forms: typeof import('@/server/handlers/forms/route')
  form: typeof import('@/server/handlers/forms/[id]/route')
  fields: typeof import('@/server/handlers/forms/[id]/fields/route')
  publish: typeof import('@/server/handlers/forms/[id]/publish/route')
  embed: typeof import('@/server/handlers/forms/[id]/embed/route')
  publicEmbed: typeof import('@/server/handlers/f/[publicId]/embed/route')
}

interface EmbedState {
  mode: string
  origins: string[]
  embeddable: boolean
  refusal: string | null
  snippet: string | null
}

let store: Store
let h: H
let formId = ''
let publicId = ''

beforeAll(async () => {
  store = await import('@learning-hub/db')
  h = {
    forms: await import('@/server/handlers/forms/route'),
    form: await import('@/server/handlers/forms/[id]/route'),
    fields: await import('@/server/handlers/forms/[id]/fields/route'),
    publish: await import('@/server/handlers/forms/[id]/publish/route'),
    embed: await import('@/server/handlers/forms/[id]/embed/route'),
    publicEmbed: await import('@/server/handlers/f/[publicId]/embed/route'),
  }
  const created = await h.forms.POST(
    owner('/api/forms', {
      databaseId: 'db-emb',
      workspaceId: 'ws-emb',
      ownerId: 'u-emb',
      title: 'Survey',
      properties: [
        { id: 'p1', name: 'Name', type: 'text', config: {}, position: 'a', deletedAt: null },
      ],
    }),
  )
  formId = ((await created.json()) as { id: string }).id
  await h.fields.POST(
    owner(`/api/forms/${formId}/fields`, {
      propertyId: 'p1',
      propertyType: 'text',
      label: 'Your name',
      required: true,
    }),
  )
  const pub = await h.publish.POST(owner(`/api/forms/${formId}/publish`, { actorId: 'u-emb' }))
  publicId = ((await pub.json()) as { publicId: string }).publicId
})

const getEmbed = async (): Promise<EmbedState> => {
  const res = await h.embed.GET(owner(`/api/forms/${formId}/embed`))
  expect(res.status).toBe(200)
  return ((await res.json()) as { embed: EmbedState }).embed
}

describe('the default and the allow-list', () => {
  it('starts restricted with nobody allowed, and offers no snippet (rule 5)', async () => {
    const embed = await getEmbed()
    expect(embed.mode).toBe('restricted')
    expect(embed.origins).toEqual([])
    expect(embed.embeddable).toBe(false)
    expect(embed.refusal).toBe('empty_list')
    expect(embed.snippet).toBeNull()
  })

  it('refuses a stranger with no credential', async () => {
    const res = await h.embed.GET(new Request(url(`/api/forms/${formId}/embed`)))
    expect(res.status).toBe(401)
  })

  it('names the invalid origins instead of dropping them silently', async () => {
    const res = await h.embed.PATCH(
      patch(`/api/forms/${formId}/embed`, {
        mode: 'restricted',
        origins: ['https://a.example', 'https://b.example/path'],
      }),
    )
    expect(res.status).toBe(400)
  })

  it('saves the list, audits the change, and offers a snippet with no secret in it', async () => {
    const res = await h.embed.PATCH(
      patch(`/api/forms/${formId}/embed`, {
        mode: 'restricted',
        origins: ['https://a.example', 'https://b.example'],
      }),
    )
    expect(res.status).toBe(200)
    const embed = ((await res.json()) as { embed: EmbedState }).embed
    expect(embed.embeddable).toBe(true)
    expect(embed.origins).toEqual(['https://a.example', 'https://b.example'])
    expect(embed.snippet).toContain(`<iframe src="http://embed.test/api/f/${publicId}/embed"`)
    expect(embed.snippet).toContain('referrerpolicy="no-referrer"')
    expect(embed.snippet).toContain('<noscript>')
    // EMB-002 rule 4: no key, token or secret in the snippet.
    expect(embed.snippet).not.toMatch(/key=|token=|secret/i)
    // EMB-001 rule 10: the change is audited.
    const log = store.listFormLog(formId)
    expect(log.some((row) => row.action === 'embed.settings.changed')).toBe(true)
  })
})

describe('the embed route', () => {
  it("sends the owner's list as frame-ancestors, and no X-Frame-Options", async () => {
    const res = await h.publicEmbed.GET(new Request(url(`/api/f/${publicId}/embed`)))
    expect(res.status).toBe(200)
    const csp = res.headers.get('content-security-policy') ?? ''
    expect(csp).toContain("frame-ancestors 'self' https://a.example https://b.example")
    expect(csp).not.toContain('*')
    expect(res.headers.get('x-frame-options')).toBeNull()
    const html = await res.text()
    expect(html).toContain('Your name')
    // The post marks itself as framed, so the result page keeps the owner's
    // frame policy and posts the submitted notice (EMB-003).
    expect(html).toContain(`action="/api/f/${publicId}/submit-plain?embed=1"`)
    // The page loads the embed client from this origin and reads its config
    // from a non-executable JSON tag, so the CSP needs no inline exception.
    expect(csp).toContain("script-src 'self'")
    expect(html).toContain('<script id="lh-embed-config" type="application/json">')
    expect(html).toContain('<script src="/api/embed/client.js" defer></script>')
  })

  it('answers the explanatory page, framed by nobody, when the list goes empty (rules 5 and 6)', async () => {
    await h.embed.PATCH(patch(`/api/forms/${formId}/embed`, { mode: 'restricted', origins: [] }))
    const res = await h.publicEmbed.GET(new Request(url(`/api/f/${publicId}/embed`)))
    expect(res.headers.get('content-security-policy')).toContain("frame-ancestors 'none'")
    const html = await res.text()
    expect(html).toContain('This form cannot be embedded here.')
    expect(html).toContain('The owner has not allowed any site to embed this form yet.')
    // Restore the working list for the next suite.
    await h.embed.PATCH(
      patch(`/api/forms/${formId}/embed`, { mode: 'restricted', origins: ['https://a.example'] }),
    )
  })
})

describe('a form that collects files', () => {
  it('cannot be embedded, and the refusal says why (rule 7)', async () => {
    const created = await h.forms.POST(
      owner('/api/forms', {
        databaseId: 'db-emb',
        workspaceId: 'ws-emb',
        ownerId: 'u-emb',
        title: 'Files',
        properties: [
          { id: 'pf', name: 'CV', type: 'file', config: {}, position: 'a', deletedAt: null },
        ],
      }),
    )
    const fileFormId = ((await created.json()) as { id: string }).id
    // FFM-006: a form takes files when the owner turns uploads on in its settings.
    const patched = await h.form.PATCH(
      patch(`/api/forms/${fileFormId}`, {
        settings: {
          uploads: {
            maxFiles: 1,
            maxFileBytes: 1024,
            dailyBytes: 2048,
            acceptedMimes: ['application/pdf'],
          },
        },
      }),
    )
    expect(patched.status).toBe(200)
    const pub = await h.publish.POST(
      owner(`/api/forms/${fileFormId}/publish`, { actorId: 'u-emb' }),
    )
    const filePublicId = ((await pub.json()) as { publicId: string }).publicId
    const res = await h.embed.PATCH(
      patch(`/api/forms/${fileFormId}/embed`, { mode: 'anyone', origins: [] }),
    )
    expect(res.status).toBe(409)
    const page = await h.publicEmbed.GET(new Request(url(`/api/f/${filePublicId}/embed`)))
    const html = await page.text()
    expect(html).toContain('This form collects file uploads, so embedding is off.')
    expect(page.headers.get('content-security-policy')).toContain("frame-ancestors 'none'")
  })
})

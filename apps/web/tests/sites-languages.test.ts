/**
 * A site in more than one language (spec 14.121 MSL-001/MSL-002), driven against a temp SQLite
 * database: the owner declares the languages and links counterparts, the gap list moves as the
 * links land, and a visitor's switcher offers only what the page really has.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-sites-lang-')), 'lang.db')

const url = (p: string) => `http://localhost${p}`
const owner = (p: string, init: RequestInit = {}) =>
  new Request(url(p), {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })
const json = (body: unknown) => ({
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})

type Store = typeof import('@learning-hub/db')
type Handlers = {
  sites: typeof import('@/server/handlers/sites/route')
  pages: typeof import('@/server/handlers/sites/[id]/pages/route')
  publish: typeof import('@/server/handlers/sites/[id]/publish/route')
  languages: typeof import('@/server/handlers/sites/[id]/languages/route')
  publicSite: typeof import('@/server/handlers/s/[publicId]/route')
}

type Report = {
  languages: string[]
  primaryLanguage: string
  pages: { pageId: string; language: string; counterpartPageId: string | null }[]
  gaps: { language: string; pages: string[] }[]
  clear: boolean
}

let store: Store
let H: Handlers
let workspaceId = ''
let rootId = ''
let childId = ''
let siteId = ''
let publicId = ''
let childSlug = ''

beforeAll(async () => {
  store = await import('@learning-hub/db')
  H = {
    sites: await import('@/server/handlers/sites/route'),
    pages: await import('@/server/handlers/sites/[id]/pages/route'),
    publish: await import('@/server/handlers/sites/[id]/publish/route'),
    languages: await import('@/server/handlers/sites/[id]/languages/route'),
    publicSite: await import('@/server/handlers/s/[publicId]/route'),
  }
  workspaceId = store.createPageWorkspace('Languages').id
  rootId = store.createStoredPage({ workspaceId, title: 'Handbook', markdown: 'Welcome in.' }).id
  childId = store.createStoredPage({
    workspaceId,
    title: 'Setup',
    markdown: 'Install it.',
    parentId: rootId,
  }).id
  const created = await H.sites.POST(
    owner('/api/sites', {
      method: 'POST',
      ...json({ workspaceId, rootPageId: rootId, title: 'Docs' }),
    }),
  )
  siteId = ((await created.json()) as { site: { id: string } }).site.id
  await H.pages.POST(
    owner(`/api/sites/${siteId}/pages`, {
      method: 'POST',
      ...json({ pages: [{ pageId: childId, includeChildren: false }] }),
    }),
  )
  const published = await H.publish.POST(owner(`/api/sites/${siteId}/publish`, { method: 'POST' }))
  publicId = ((await published.json()) as { site: { publicId: string } }).site.publicId
  const root = await H.publicSite.GET(new Request(url(`/api/s/${publicId}`)))
  const body = (await root.json()) as {
    site: { nav: { pageId: string; slug: string; children: unknown[] }[] }
  }
  childSlug = slugOf(body.site.nav, childId)
})

/** A page's slug, wherever it sits in the published tree. */
const slugOf = (
  nav: { pageId: string; slug: string; children: unknown[] }[],
  pageId: string,
): string => {
  for (const item of nav) {
    if (item.pageId === pageId) return item.slug
    const found = slugOf(item.children as typeof nav, pageId)
    if (found !== '') return found
  }
  return ''
}

const readReport = async (): Promise<Report> => {
  const res = await H.languages.GET(owner(`/api/sites/${siteId}/languages`))
  expect(res.status).toBe(200)
  return ((await res.json()) as { languages: Report }).languages
}

const patch = async (body: unknown) =>
  H.languages.PATCH(owner(`/api/sites/${siteId}/languages`, { method: 'PATCH', ...json(body) }))

describe('a site in one language', () => {
  it('refuses a reader with no credential', async () => {
    const res = await H.languages.GET(new Request(url(`/api/sites/${siteId}/languages`)))
    expect(res.status).toBe(401)
  })

  it('reads as a single language and has no gap list to show', async () => {
    const report = await readReport()
    expect(report.languages).toEqual(['en'])
    expect(report.primaryLanguage).toBe('en')
    expect(report.gaps).toEqual([])
    expect(report.clear).toBe(true)
  })

  it('refuses a primary the site does not publish in', async () => {
    const res = await patch({ languages: ['en', 'ar'], primaryLanguage: 'fr' })
    expect(res.status).toBe(409)
  })
})

describe('declaring a second language', () => {
  it('keeps the primary first and declares both languages', async () => {
    const res = await patch({ languages: ['ar', 'en'], primaryLanguage: 'en' })
    expect(res.status).toBe(200)
    const report = ((await res.json()) as { languages: Report }).languages
    expect(report.languages).toEqual(['en', 'ar'])
    expect(report.primaryLanguage).toBe('en')
  })

  it('counts the untranslated page as a gap', async () => {
    await patch({ page: { pageId: rootId, language: 'en' } })
    await patch({ page: { pageId: childId, language: 'en' } })
    const report = await readReport()
    expect(report.gaps.map((gap) => gap.language)).toEqual(['ar'])
    expect(report.gaps[0].pages).toEqual([rootId, childId])
    expect(report.clear).toBe(false)
  })

  it('refuses a language the site never declared', async () => {
    const res = await patch({ page: { pageId: childId, language: 'fr' } })
    expect(res.status).toBe(409)
  })

  it('refuses a counterpart that answers in the same language', async () => {
    const res = await patch({ page: { pageId: childId, counterpartPageId: rootId } })
    expect(res.status).toBe(409)
  })
})

describe('a translated pair', () => {
  it('closes the gap once the counterpart exists in the other language', async () => {
    await patch({ page: { pageId: childId, language: 'ar' } })
    await patch({ page: { pageId: rootId, counterpartPageId: childId } })
    const report = await readReport()
    // The Arabic page is not a gap (it is not in the primary language), and the
    // English page now has its counterpart, so the list is clear.
    expect(report.gaps[0].pages).toEqual([])
    expect(report.clear).toBe(true)
  })

  it('leaves the list alone when the owner marks a page as needing no translation', async () => {
    const third = store.createStoredPage({
      workspaceId,
      title: 'Map',
      markdown: 'Where we are.',
      parentId: rootId,
    })
    // The tick list is the whole site, so a new page joins it without dropping the pair.
    await H.pages.POST(
      owner(`/api/sites/${siteId}/pages`, {
        method: 'POST',
        ...json({
          pages: [
            { pageId: childId, includeChildren: false },
            { pageId: third.id, includeChildren: false },
          ],
        }),
      }),
    )
    await patch({ page: { pageId: third.id, language: 'en' } })
    // The re-tick kept every counterpart link the owner already made.
    expect((await readReport()).pages.find((p) => p.pageId === rootId)?.counterpartPageId).toBe(
      childId,
    )
    expect((await readReport()).gaps[0].pages).toEqual([third.id])
    await patch({ page: { pageId: third.id, noTranslationNeeded: true } })
    expect((await readReport()).gaps[0].pages).toEqual([])
  })
})

describe("the visitor's switcher", () => {
  it('offers the page that exists in the other language, and no target for the rest', async () => {
    const res = await H.publicSite.GET(new Request(url(`/api/s/${publicId}`)))
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      site: {
        languages: { language: string; name: string; state: string; slug: string | null }[]
        languageFallback: boolean
        language: string
      }
    }
    expect(body.site.languages).toEqual([
      { language: 'en', name: 'English', state: 'current', slug: expect.any(String) },
      { language: 'ar', name: 'العربية', state: 'available', slug: childSlug },
    ])
    expect(body.site.languageFallback).toBe(false)
    expect(body.site.language).toBe('en')
  })

  it('serves the counterpart when the visitor asks for that language', async () => {
    const res = await H.publicSite.GET(new Request(url(`/api/s/${publicId}?lang=ar`)))
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      site: {
        page: { title: string }
        language: string
        languageFallback: boolean
        languages: { language: string; state: string; slug: string | null }[]
      }
    }
    expect(body.site.page.title).toBe('Setup')
    // An Arabic page reads right to left even when the theme says English.
    expect(body.site.language).toBe('ar')
    expect(body.site.languageFallback).toBe(false)
    expect(body.site.languages[1]).toEqual({
      language: 'ar',
      name: 'العربية',
      state: 'current',
      slug: childSlug,
    })
  })

  it('says it fell back rather than pretending, on a page with no counterpart', async () => {
    const third = store.listStoredPages(workspaceId, true).find((page) => page.title === 'Map')
    const nav = (
      (await (await H.publicSite.GET(new Request(url(`/api/s/${publicId}`)))).json()) as {
        site: { nav: { pageId: string; slug: string; children: unknown[] }[] }
      }
    ).site.nav
    const mapSlug = slugOf(nav, third!.id)
    expect(mapSlug).not.toBe('')
    const res = await H.publicSite.GET(
      new Request(url(`/api/s/${publicId}?path=${mapSlug}&lang=ar`)),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      site: { page: { title: string }; languageFallback: boolean }
    }
    // The map has no Arabic counterpart, so it is served as it is and says so.
    expect(body.site.page.title).toBe('Map')
    expect(body.site.languageFallback).toBe(true)
  })
})

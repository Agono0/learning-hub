/**
 * Public sites core rules (spec 14.4 SIT-001, 002, 005, 006, 008).
 *
 * These tests pin the decisions the handlers and the repo rely on: the include list is explicit,
 * navigation is tree order, an excluded link loses its link, play mode writes nothing, rotation
 * changes the address only, and a wiki page reads as unverified until an editor checks it.
 */
import { describe, expect, it } from 'vitest'
import {
  buildIncludeList,
  maskExcludedLinks,
  newPagesSincePublish,
  siteNavigation,
  siteSlug,
  siteTree,
  type SitePageLike,
} from '../src/sites/model'
import { SiteError } from '../src/sites/errors'
import {
  filterUrl,
  modeChangedEventData,
  switchingToViewWarns,
  visitorMay,
} from '../src/sites/modes'
import {
  canUnpublish,
  isStaleUnpublished,
  newPublicId,
  publicPaths,
  rotatePatch,
  unpublishPatch,
} from '../src/sites/lifecycle'
import { previewDescription, siteCsp, siteMeta, sitemapXml } from '../src/sites/meta'
import {
  pagesNeedingReview,
  resetOnEdit,
  reviewStateOf,
  verify,
  emptyMark,
} from '../src/sites/wiki'

const page = (
  id: string,
  parentId: string | null,
  title: string,
  position: string,
  createdAt = 1,
): SitePageLike => ({ id, parentId, title, position, kind: 'doc', deletedAt: null, createdAt })

const pages = [
  page('root', null, 'Handbook', 'a0'),
  page('b', 'root', 'Setup', 'a1'),
  page('a', 'root', 'Intro', 'a0'),
  page('b1', 'b', 'Install', 'a0'),
  page('c', 'root', 'Private', 'a2'),
]

describe('SIT-001 include list', () => {
  it('always includes the root and nothing else by default', () => {
    const list = buildIncludeList({ rootPageId: 'root', pages, ticks: [] })
    expect(list.map((p) => p.pageId)).toEqual(['root'])
  })

  it('orders navigation by tree position, not by tick order', () => {
    const list = buildIncludeList({
      rootPageId: 'root',
      pages,
      ticks: [
        { pageId: 'c', includeChildren: false },
        { pageId: 'b', includeChildren: false },
        { pageId: 'a', includeChildren: false },
      ],
    })
    expect(list.map((p) => p.pageId)).toEqual(['root', 'a', 'b', 'c'])
    expect(siteNavigation(list)[0]!.children.map((c) => c.pageId)).toEqual(['a', 'b', 'c'])
  })

  it('a subtree tick includes descendants and nothing else', () => {
    const list = buildIncludeList({
      rootPageId: 'root',
      pages,
      ticks: [{ pageId: 'b', includeChildren: true }],
    })
    expect(list.map((p) => p.pageId)).toEqual(['root', 'b', 'b1'])
  })

  it('refuses a tick that names a page outside the tree', () => {
    expect(() =>
      buildIncludeList({
        rootPageId: 'root',
        pages,
        ticks: [{ pageId: 'zz', includeChildren: false }],
      }),
    ).toThrow(SiteError)
  })

  it('gives every page a stable ascii slug that survives a move', () => {
    expect(siteSlug('Setup', 'b')).toBe(siteSlug('Setup', 'b'))
    expect(siteSlug('Setup', 'b')).toMatch(/^setup-[0-9a-f]{6}$/)
    // A non-Latin title still gets an address, and the address stays left to right.
    expect(siteSlug('مقدمة', 'a')).toMatch(/^page-[0-9a-f]{6}$/)
  })

  it('turns a link to an excluded page into its words', () => {
    const list = buildIncludeList({
      rootPageId: 'root',
      pages,
      ticks: [{ pageId: 'a', includeChildren: false }],
    })
    const included = new Map(list.map((p) => [p.pageId, p.slug]))
    const out = maskExcludedLinks('Read [Intro](/p?page=a) and [Private](/p?page=c).', {
      included,
      basePath: '/s/s_abc',
    })
    expect(out.markdown).toContain('Private')
    expect(out.markdown).not.toContain('/p?page=c')
    expect(out.maskedTitles).toEqual(['Private'])
  })

  it('rewrites a link to an included page to its site address', () => {
    const list = buildIncludeList({
      rootPageId: 'root',
      pages,
      ticks: [{ pageId: 'a', includeChildren: false }],
    })
    const included = new Map(list.map((p) => [p.pageId, p.slug]))
    const out = maskExcludedLinks('[Intro](/p?page=a)', { included, basePath: '/s/s_abc' })
    expect(out.markdown).toBe(`[Intro](/s/s_abc/${included.get('a')})`)
  })

  it('counts pages added after the last publish that are not ticked', () => {
    const later = [page('new1', 'root', 'Later', 'a9', 500), page('b', 'root', 'Setup', 'a1', 10)]
    expect(
      newPagesSincePublish({ pages: later, includedPageIds: ['root'], publishedAt: 100 }),
    ).toBe(1)
    expect(
      newPagesSincePublish({ pages: later, includedPageIds: ['root'], publishedAt: null }),
    ).toBe(0)
  })
})

describe('SIT-001 publish sheet tree', () => {
  it('offers every page in tree order with the include state on each row', () => {
    const tree = siteTree({
      rootPageId: 'root',
      pages,
      ticks: [{ pageId: 'b', includeChildren: false }],
    })
    expect(tree.map((r) => r.pageId)).toEqual(['root', 'a', 'b', 'b1', 'c'])
    expect(tree.map((r) => r.depth)).toEqual([0, 1, 1, 2, 1])
    expect(tree.map((r) => r.included)).toEqual([true, false, true, false, false])
  })

  it('marks a page its parent already publishes, so the sheet offers no redundant tick', () => {
    const tree = siteTree({
      rootPageId: 'root',
      pages,
      ticks: [{ pageId: 'b', includeChildren: true }],
    })
    const install = tree.find((r) => r.pageId === 'b1')!
    expect(install.included).toBe(true)
    expect(install.coveredByAncestor).toBe(true)
    expect(tree.find((r) => r.pageId === 'b')!.includeChildren).toBe(true)
    expect(tree.find((r) => r.pageId === 'c')!.coveredByAncestor).toBe(false)
  })

  it('returns nothing when the root page is gone, rather than a tree without a top', () => {
    const orphaned = pages.map((p) => (p.id === 'root' ? { ...p, deletedAt: 5 } : p))
    expect(siteTree({ rootPageId: 'root', pages: orphaned, ticks: [] })).toEqual([])
  })
})

describe('SIT-002 modes', () => {
  const visitor = { signedIn: true, editor: true }

  it('view mode refuses every interaction', () => {
    expect(visitorMay('view', visitor, 'interact')).toBe(false)
    expect(visitorMay('view', visitor, 'read')).toBe(true)
  })

  it('play mode interacts and filters but never saves', () => {
    expect(visitorMay('play', visitor, 'filter')).toBe(true)
    expect(visitorMay('play', visitor, 'save')).toBe(false)
    expect(visitorMay('play', visitor, 'comment')).toBe(false)
  })

  it('edit mode needs a named editor, not only a sign-in', () => {
    expect(visitorMay('edit', { signedIn: true, editor: false }, 'save')).toBe(false)
    expect(visitorMay('edit', visitor, 'save')).toBe(true)
  })

  it('keeps play filters in the URL and drops an empty one', () => {
    expect(filterUrl('/s/s_abc/page', { tag: 'math', q: '' })).toBe('/s/s_abc/page?tag=math')
  })

  it('warns only when leaving edit mode for view', () => {
    expect(switchingToViewWarns('edit', 'view')).toBe(true)
    expect(switchingToViewWarns('play', 'view')).toBe(false)
  })
})

describe('SIT-005 lifecycle', () => {
  const live = { publicId: 's_0123456789abcdef0123', publishedAt: 10, unpublishedAt: null }

  it('has nothing to unpublish before the first publish', () => {
    expect(canUnpublish({ publicId: null, publishedAt: null, unpublishedAt: null })).toBe(false)
    expect(canUnpublish(live)).toBe(true)
  })

  it('clears the address on unpublish and keeps the definition', () => {
    expect(unpublishPatch(50)).toEqual({ publicId: null, unpublishedAt: 50, updatedAt: 50 })
  })

  it('rotation changes only the address', () => {
    const patch = rotatePatch(new Uint8Array(10).fill(7), 60)
    expect(patch.publicId).toMatch(/^s_[0-9a-f]{20}$/)
    expect(Object.keys(patch).sort()).toEqual(['publicId', 'updatedAt'])
  })

  it('purges pages and the root path in one action', () => {
    expect(publicPaths('s_abc', ['a-1'])).toEqual(['/s/s_abc', '/s/s_abc/', '/s/s_abc/a-1'])
    expect(publicPaths(null, ['a-1'])).toEqual([])
  })

  it('flags a site unpublished for 90 days without deleting it', () => {
    const down = { publicId: null, publishedAt: 10, unpublishedAt: 0 }
    expect(isStaleUnpublished(down, 89 * 86_400_000)).toBe(false)
    expect(isStaleUnpublished(down, 90 * 86_400_000)).toBe(true)
  })

  it('builds a public id from ten random bytes', () => {
    expect(newPublicId(new Uint8Array(10).fill(0))).toBe('s_00000000000000000000')
  })
})

describe('SIT-006 head meta', () => {
  it('is noindex and no-referrer by default', () => {
    const meta = siteMeta({
      title: 'Handbook',
      description: 'Setup notes',
      indexable: false,
      canonicalUrl: 'https://hub.example/s/s_abc',
    })
    expect(meta.robots).toBe('noindex, nofollow')
    expect(meta.referrer).toBe('no-referrer')
  })

  it('caps the preview description and says it truncated', () => {
    const long = 'word '.repeat(80)
    const out = previewDescription(long)
    expect(out.truncated).toBe(true)
    expect(out.text.length).toBeLessThanOrEqual(160)
    expect(out.text.endsWith('…')).toBe(true)
  })

  it('feeds Open Graph and the Twitter card from one description', () => {
    const meta = siteMeta({
      title: 'Handbook',
      description: 'Setup notes',
      indexable: true,
      canonicalUrl: 'https://hub.example/s/s_abc',
      imageUrl: 'https://hub.example/cover.png',
    })
    const og = meta.tags.find((tag) => tag.property === 'og:description')!.content
    const tw = meta.tags.find((tag) => tag.property === 'twitter:description')!.content
    expect(og).toBe(tw)
  })

  it('has no sitemap without entries', () => {
    expect(sitemapXml([])).toBeNull()
    expect(sitemapXml([{ loc: 'https://x/s/1', lastmod: '2026-12-01' }])).toContain('<loc>')
  })
})

describe('SIT-004 published page policy', () => {
  it('blocks script from another origin by default and frames entirely', () => {
    const csp = siteCsp()
    expect(csp).toContain("script-src 'self'")
    expect(csp).toContain("frame-src 'none'")
    expect(csp).toContain("object-src 'none'")
    expect(csp).not.toContain('unsafe-eval')
    expect(csp).not.toContain('*')
  })

  it('names an opted-in embed origin instead of allowing every frame', () => {
    const csp = siteCsp(['https://player.example.com'])
    expect(csp).toContain('frame-src https://player.example.com')
    expect(csp).toContain("script-src 'self' https://player.example.com")
    // Anything that is not an https origin is dropped rather than trusted.
    expect(siteCsp(['javascript:alert(1)', '*', 'http://plain.example.com'])).toBe(siteCsp())
  })
})

describe('SIT-008 wiki markers', () => {
  const day = 86_400_000

  it('reads an unmarked page as unverified', () => {
    expect(reviewStateOf(emptyMark, 1_000)).toBe('unverified')
  })

  it('goes stale without an editor action once the interval passes', () => {
    const mark = verify(emptyMark, 'actor-1', 0)
    expect(reviewStateOf(mark, 179 * day)).toBe('verified')
    expect(reviewStateOf(mark, 180 * day)).toBe('stale')
  })

  it('resets a verified page to needs review on an edit', () => {
    const mark = verify(emptyMark, 'actor-1', 0)
    expect(resetOnEdit(mark).state).toBe('needs_review')
  })

  it('lists stale and unchecked pages, oldest first', () => {
    const listed = pagesNeedingReview(
      [
        { pageId: 'a', mark: verify(emptyMark, 'actor-1', 0) },
        { pageId: 'b', mark: emptyMark },
      ],
      200 * day,
    )
    expect(listed.map((p) => p.pageId)).toEqual(['a', 'b'])
  })
})

describe('the mode change event (SIT-002 rule 6)', () => {
  it('carries the site and the two modes, and nothing that names an editor', () => {
    const data = modeChangedEventData('site_1', 'edit', 'view')
    expect(data).toEqual({ siteId: 'site_1', previousMode: 'edit', mode: 'view' })
    expect(Object.keys(data).sort()).toEqual(['mode', 'previousMode', 'siteId'])
  })
})

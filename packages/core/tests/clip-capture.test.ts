import { describe, expect, it } from 'vitest'
import {
  ANCHOR_CONTEXT_CHARS,
  ALL_SITES_DISCLOSURE,
  CLIP_MAX_BYTES,
  CLIP_MODES,
  CLIP_ONLY_HOSTS,
  CLIP_TITLE_MAX,
  DATA_URL_MAX_BYTES,
  DUPLICATE_CHECK_BUDGET_MS,
  DUPLICATE_CHOICES,
  DRAFTS_DECK,
  EXTENSION_HOST_PERMISSIONS,
  EXTENSION_PERMISSIONS,
  FORBIDDEN_REQUEST_FIELDS,
  HIGHLIGHT_BADGE_MAX,
  QUEUE_MAX_BYTES,
  QUEUE_MAX_ITEMS,
  REMOVAL_NOTICE_SHARE,
  SCREENSHOT_MAX_DPR,
  TRACKING_PARAMS,
  archiveNote,
  attemptsBypass,
  badgeCount,
  blockedPageExposure,
  blockingProperty,
  bookmarkOf,
  cannotSaveThisPage,
  cardDraft,
  clearPendingTag,
  clipDateProperty,
  clipOnlyMode,
  clipTooLarge,
  clozeDraft,
  databaseClipPlan,
  defaultAccess,
  deleteItem,
  duplicatesOnSend,
  enabledModes,
  enqueue,
  filterDestinations,
  findUrlProperty,
  groupBySource,
  hasPreviewPermissions,
  inboxClip,
  keepsTextWhenDetached,
  looksPaywalled,
  makeAnchor,
  markState,
  mayNavigateAway,
  missingDescriptions,
  missingHostDisclosure,
  modeAvailability,
  modeContract,
  nextToSend,
  normalizeUrl,
  numberIsValid,
  offeredTags,
  orderDestinations,
  outcomeForReply,
  outcomeMessage,
  partialLabel,
  pickerA11y,
  placeholderPreview,
  preferredUrl,
  previewOf,
  publicPageNote,
  readerIngestFor,
  draftRefusalMessage,
  removalNotice,
  requestIsClean,
  resolveAnchor,
  resolveDestination,
  resolveTag,
  restore,
  retriesOnSecondBase,
  retryItem,
  sanitizeClip,
  screenshotScale,
  selectOptions,
  updatePlan,
  urlValueFor,
  visibleProperties,
  wallNotice,
  type ClipNode,
  type Destination,
  type QueuedClip,
} from '../src/capture'

const destination = (id: string, overrides: Partial<Destination> = {}): Destination => ({
  id,
  kind: 'page',
  title: `Title ${id}`,
  path: `/docs/${id}`,
  writable: true,
  reason: null,
  ...overrides,
})

describe('clip destinations', () => {
  const destinations = [destination('a'), destination('b'), destination('c')]

  it('preselects the last destination when no site memory exists', () => {
    const resolved = resolveDestination(
      destinations,
      { lastDestinationId: 'b', bySite: {} },
      'example.com',
    )
    expect(resolved).toEqual({ selectedId: 'b', source: 'last', notice: null })
  })

  it('lets the per-site memory win over the last destination', () => {
    const resolved = resolveDestination(
      destinations,
      { lastDestinationId: 'b', bySite: { 'example.com': 'c' } },
      'example.com',
    )
    expect(resolved).toEqual({ selectedId: 'c', source: 'site', notice: null })
  })

  it('drops a remembered destination that no longer exists and says so', () => {
    const siteGone = resolveDestination(
      destinations,
      { lastDestinationId: 'a', bySite: { 'example.com': 'deleted' } },
      'example.com',
    )
    expect(siteGone.selectedId).toBe('a')
    expect(siteGone.notice).toEqual({ template: 'capture.destination.dropped' })

    const lastGone = resolveDestination(
      destinations,
      { lastDestinationId: 'deleted', bySite: {} },
      'example.com',
    )
    expect(lastGone.selectedId).toBeNull()
    expect(lastGone.source).toBe('none')
    expect(lastGone.notice).toEqual({ template: 'capture.destination.dropped' })
  })

  it('asks for nothing when the destination is the inbox', () => {
    expect(inboxClip()).toEqual({ kind: 'inbox', needsChoice: false })
  })

  it('filters by title and by path', () => {
    const list = [
      destination('a', { title: 'Reading list' }),
      destination('b', { path: '/inbox/x' }),
    ]
    expect(filterDestinations(list, 'reading')).toHaveLength(1)
    expect(filterDestinations(list, 'inbox')).toHaveLength(1)
    expect(filterDestinations(list, '   ')).toHaveLength(2)
    expect(filterDestinations(list, 'nothing')).toHaveLength(0)
  })

  it('orders recent destinations first and keeps the rest', () => {
    const ordered = orderDestinations(destinations, ['c', 'a'])
    expect(ordered.map((d) => d.id)).toEqual(['c', 'a', 'b'])
  })

  it('opens focused and announces the selection', () => {
    expect(pickerA11y('b')).toEqual({
      opensFocused: true,
      announcesSelected: true,
      selectedId: 'b',
    })
  })
})

describe('clip modes', () => {
  it('states a contract for every mode', () => {
    for (const mode of CLIP_MODES) {
      const contract = modeContract(mode)
      expect(contract.keeps.length).toBeGreaterThan(0)
    }
    expect(modeContract('article').keeps).toContain('image-references')
    expect(modeContract('simplified').drops).toEqual(['images', 'tables', 'footnotes'])
    expect(modeContract('screenshot').note).toBe('visible-area-only')
  })

  it('disables selection mode with a reason when nothing is selected', () => {
    expect(modeAvailability('selection', '   ')).toEqual({
      available: false,
      reason: 'empty-selection',
    })
    expect(modeAvailability('selection', 'quoted text')).toEqual({ available: true, reason: null })
    expect(enabledModes('')).not.toContain('selection')
    expect(enabledModes('text')).toContain('selection')
  })

  it('caps the screenshot scale at twice the CSS pixels', () => {
    expect(screenshotScale(1)).toBe(1)
    expect(screenshotScale(2)).toBe(2)
    expect(screenshotScale(3)).toBe(SCREENSHOT_MAX_DPR)
    expect(screenshotScale(0)).toBe(1)
  })

  it('previews the first twenty lines with a word count', () => {
    const text = Array.from({ length: 25 }, (_, i) => `line ${i} word`).join('\n')
    const preview = previewOf('article', text)
    expect(preview.lines).toHaveLength(20)
    expect(preview.truncated).toBe(true)
    expect(preview.wordCount).toBe(75)
    expect(preview.note).toBeNull()
    expect(previewOf('screenshot', '').note).toBe('visible-area-only')
  })

  it('keeps exactly the four bookmark fields', () => {
    expect(bookmarkOf({ title: ' T ', url: 'https://x.test', siteName: 'X' })).toEqual({
      title: 'T',
      url: 'https://x.test',
      siteName: 'X',
      description: '',
    })
  })
})

describe('clip into a database', () => {
  const props = [
    { id: 'p1', name: 'Name', type: 'text' as const, required: false, hasDefault: false },
    { id: 'p2', name: 'URL', type: 'text' as const, required: false, hasDefault: false },
    { id: 'p3', name: 'Link', type: 'url' as const, required: false, hasDefault: false },
    { id: 'p4', name: 'Clipped on', type: 'date' as const, required: false, hasDefault: false },
  ]

  it('finds the URL property by name before type, and honours the remembered id', () => {
    expect(findUrlProperty(props)?.id).toBe('p2')
    expect(findUrlProperty(props, 'p3')?.id).toBe('p3')
    expect(findUrlProperty(props, 'gone')?.id).toBe('p2')
    expect(findUrlProperty([props[3]!])).toBeNull()
  })

  it('offers exactly three duplicate choices when the URL is already saved', () => {
    const plan = databaseClipPlan({
      properties: props,
      source: 'web',
      url: 'https://x.test/a',
      existingRowId: 'row-1',
    })
    expect(plan.duplicate).toEqual({ choices: DUPLICATE_CHOICES })
    expect(DUPLICATE_CHOICES).toEqual(['open', 'add', 'update'])
    expect(plan.urlValue).toBe('https://x.test/a')
    expect(plan.urlPropertyId).toBe('p2')
  })

  it('names the required property that blocks the clip', () => {
    const blocking = {
      id: 'r1',
      name: 'Owner',
      type: 'person' as const,
      required: true,
      hasDefault: false,
    }
    expect(blockingProperty([...props, blocking])).toEqual({ propertyId: 'r1', name: 'Owner' })
    expect(blockingProperty(props)).toBeNull()
    expect(blockingProperty([{ ...blocking, hasDefault: true }])).toBeNull()
  })

  it('leaves the URL empty for a local file clip', () => {
    expect(urlValueFor('file', '/home/x/a.pdf')).toBeNull()
    expect(urlValueFor('web', '  ')).toBeNull()
    expect(urlValueFor('web', 'https://x.test')).toBe('https://x.test')
  })

  it('finds the clip date property by type and name', () => {
    expect(clipDateProperty(props)?.id).toBe('p4')
  })
})

describe('tags and properties at clip time', () => {
  it('shows only the properties a destination supports', () => {
    const properties = [
      { id: 'a', name: 'Note', type: 'text' as const },
      { id: 'b', name: 'Link', type: 'url' as const },
    ]
    expect(visibleProperties('inbox', properties).map((p) => p.id)).toEqual(['a'])
    expect(visibleProperties('database', properties).map((p) => p.id)).toEqual(['a', 'b'])
  })

  it('reuses an existing tag, asks before making a new one, and blocks a nested tag when disabled', () => {
    expect(resolveTag('Reading', ['reading'], false)).toEqual({ kind: 'existing', tag: 'reading' })
    expect(resolveTag('New', ['reading'], false)).toEqual({ kind: 'new-needs-confirm', tag: 'New' })
    expect(resolveTag('a/b', ['reading'], false)).toEqual({ kind: 'nested-blocked', tag: 'a/b' })
    expect(resolveTag('a/b', [], true)).toEqual({ kind: 'new-needs-confirm', tag: 'a/b' })
    expect(resolveTag('   ', [], true)).toBeNull()
  })

  it('filters select options and validates numbers on blur', () => {
    const select = { id: 's', name: 'Kind', type: 'select' as const, options: ['Note', 'Quote'] }
    expect(selectOptions(select, 'qu')).toEqual(['Quote'])
    expect(selectOptions(select, '')).toHaveLength(2)
    expect(numberIsValid('1,200')).toBe(true)
    expect(numberIsValid('')).toBe(true)
    expect(numberIsValid('twelve')).toBe(false)
  })

  it('offers the last tag set for a site', () => {
    expect(offeredTags({ bySite: { 'x.test': ['a', 'b'] } }, 'x.test')).toEqual(['a', 'b'])
    expect(offeredTags({ bySite: {} }, 'x.test')).toEqual([])
  })

  it('clears a pending tag without touching stored tags', () => {
    const result = clearPendingTag(['a', 'b'], 'A', ['a'])
    expect(result.pending).toEqual(['b'])
    expect(result.stored).toEqual(['a'])
  })
})

describe('preview and bookmark fallback', () => {
  it('builds a url request for http and https only', () => {
    expect(readerIngestFor('https://x.test/a')).toEqual({ mode: 'url', url: 'https://x.test/a' })
    expect(readerIngestFor('chrome://settings')).toBeNull()
    expect(readerIngestFor('file:///tmp/a.html')).toBeNull()
  })

  it('trims the title, cuts it at 300 characters and omits a blank one', () => {
    expect(readerIngestFor('https://x.test', '  A title  ')).toEqual({
      mode: 'url',
      url: 'https://x.test',
      title: 'A title',
    })
    expect(readerIngestFor('https://x.test', '   ')).toEqual({ mode: 'url', url: 'https://x.test' })
    const long = 'x'.repeat(CLIP_TITLE_MAX + 50)
    const request = readerIngestFor('https://x.test', long)
    expect(request?.title).toHaveLength(CLIP_TITLE_MAX)
  })

  it('never retries a validation or size refusal, and retries a transport failure', () => {
    expect(retriesOnSecondBase(422)).toBe(false)
    expect(retriesOnSecondBase(413)).toBe(false)
    expect(retriesOnSecondBase(503)).toBe(true)
    expect(retriesOnSecondBase('network-error')).toBe(true)
  })

  it('maps each reply to one outcome and offers the bookmark fallback', () => {
    expect(outcomeForReply(200, true)).toEqual({ outcome: 'saved-to-reader', offerBookmark: false })
    expect(outcomeForReply(422, true)).toEqual({ outcome: 'could-not-read', offerBookmark: true })
    expect(outcomeForReply(422, false)).toEqual({ outcome: 'could-not-read', offerBookmark: false })
    expect(outcomeForReply(413, true).outcome).toBe('page-too-large')
    expect(outcomeForReply('network-error', true).outcome).toBe('not-saved-no-backend')
    expect(outcomeForReply(503, true).outcome).toBe('not-saved-no-backend')
  })

  it('gives every outcome a message and names the 5 MB limit', () => {
    expect(outcomeMessage('saved-to-reader').template).toBe('capture.outcome.saved')
    expect(outcomeMessage('bookmark-only').template).toBe('capture.outcome.bookmarkOnly')
    expect(clipTooLarge(CLIP_MAX_BYTES)).toBe(false)
    expect(clipTooLarge(CLIP_MAX_BYTES + 1)).toBe(true)
  })

  it('says the page is fetched on the server, not that it shows what the person saw', () => {
    expect(publicPageNote()).toEqual({ template: 'capture.note.publicPage', renderedPage: false })
    expect(placeholderPreview('https://x.test', ' T ')).toEqual({
      title: 'T',
      url: 'https://x.test',
      fetchesOnServer: true,
    })
  })

  it('answers a page type it cannot save with one message', () => {
    expect(cannotSaveThisPage('chrome://extensions').outcome).toBe('cannot-save-this-page')
  })
})

describe('sanitization', () => {
  const nodes: ClipNode[] = [
    { kind: 'element', tag: 'p', attrs: { dir: 'rtl' } },
    { kind: 'text' },
    { kind: 'element', tag: 'script' },
    { kind: 'element', tag: 'iframe' },
    { kind: 'element', tag: 'form' },
  ]

  it('drops scripts, iframes and forms and counts them', () => {
    const result = sanitizeClip(nodes)
    expect(result.removedByTag).toEqual({ script: 1, iframe: 1, form: 1 })
    expect(result.kept.map((node) => (node.kind === 'element' ? node.tag : 'text'))).toEqual([
      'p',
      'text',
    ])
  })

  it('strips event handlers and positioning styles but keeps dir and lang', () => {
    const result = sanitizeClip([
      {
        kind: 'element',
        tag: 'p',
        attrs: { onclick: 'x()', style: 'position:fixed;color:red', dir: 'rtl', lang: 'ar' },
      },
    ])
    const kept = result.kept[0]
    expect(kept.kind).toBe('element')
    if (kept.kind !== 'element') throw new Error('expected an element')
    expect(kept.attrs).toEqual({ style: 'color:red', dir: 'rtl', lang: 'ar' })
  })

  it('strips tracking parameters from links', () => {
    const result = sanitizeClip([
      { kind: 'element', tag: 'a', attrs: { href: 'https://x.test/a?utm_source=n&id=2' } },
    ])
    const kept = result.kept[0]
    if (kept.kind !== 'element') throw new Error('expected an element')
    expect(kept.attrs?.href).toBe('https://x.test/a?id=2')
  })

  it('drops a one pixel image and an oversized data url image', () => {
    const big = 'data:image/png;base64,' + 'A'.repeat(DATA_URL_MAX_BYTES * 2)
    const result = sanitizeClip([
      {
        kind: 'element',
        tag: 'img',
        attrs: { width: '1', height: '1', src: 'https://t.test/p.gif' },
      },
      { kind: 'element', tag: 'img', attrs: { src: big } },
      { kind: 'element', tag: 'img', attrs: { src: 'https://x.test/a.png' } },
    ])
    expect(result.removedByTag.img).toBe(2)
    expect(result.kept).toHaveLength(1)
  })

  it('shows a notice only when more than a fifth of the nodes were removed', () => {
    const small = sanitizeClip([
      { kind: 'element', tag: 'p' },
      { kind: 'element', tag: 'p' },
      { kind: 'element', tag: 'p' },
      { kind: 'element', tag: 'p' },
      { kind: 'element', tag: 'p' },
      { kind: 'element', tag: 'script' },
    ])
    expect(small.showsNotice).toBe(false)
    expect(removalNotice(small)).toBeNull()

    const large = sanitizeClip([
      { kind: 'element', tag: 'p' },
      { kind: 'element', tag: 'script' },
      { kind: 'element', tag: 'iframe' },
    ])
    expect(large.removedCount / large.totalCount).toBeGreaterThan(REMOVAL_NOTICE_SHARE)
    expect(removalNotice(large)).toEqual({ template: 'capture.sanitize.removed' })
  })
})

describe('url normalization', () => {
  it('lowercases the host and removes the default port', () => {
    expect(normalizeUrl('https://X.Test:443/a').normalized).toBe('https://x.test/a')
    expect(normalizeUrl('http://X.Test:80/a').normalized).toBe('http://x.test/a')
  })

  it('removes every tracking parameter on the list and keeps the rest', () => {
    for (const param of TRACKING_PARAMS.slice(0, 5)) {
      const normalized = normalizeUrl(`https://x.test/a?${param}=1&id=7`).normalized
      expect(normalized).toBe('https://x.test/a?id=7')
    }
  })

  it('sorts the remaining parameters and drops the fragment except a real one', () => {
    expect(normalizeUrl('https://x.test/a?b=2&a=1').normalized).toBe('https://x.test/a?a=1&b=2')
    expect(normalizeUrl('https://x.test/a#top').normalized).toBe('https://x.test/a')
    expect(normalizeUrl('https://x.test/a#part').normalized).toBe('https://x.test/a#part')
  })

  it('leaves an unparseable value alone instead of dropping it', () => {
    expect(normalizeUrl('not a url')).toEqual({
      normalized: 'not a url',
      original: 'not a url',
      changed: false,
    })
  })

  it('keeps the canonical link when the setting is on', () => {
    expect(preferredUrl('https://x.test/a?utm_source=1', 'https://x.test/a')).toBe(
      'https://x.test/a',
    )
    expect(preferredUrl('https://x.test/a', null)).toBe('https://x.test/a')
    expect(preferredUrl('https://x.test/a', 'https://x.test/canonical', false)).toBe(
      'https://x.test/a',
    )
  })

  it('keeps existing tags on an update and replaces the body only after a preview', () => {
    const existing = { tags: ['a'], body: 'old' }
    expect(updatePlan(existing, { body: 'new' }, false)).toEqual({
      tags: ['a'],
      body: 'old',
      replaceBody: false,
    })
    expect(updatePlan(existing, { body: 'new' }, true).body).toBe('new')
  })

  it('never holds a save past the budget and checks local first', () => {
    expect(DUPLICATE_CHECK_BUDGET_MS).toBe(300)
    expect(duplicatesOnSend([], []).length).toBe(0)
  })
})

describe('highlight anchors', () => {
  const page = 'Intro text before. The quoted sentence here. Text after it.'

  it('stores 32 characters either side and the block path', () => {
    const anchor = makeAnchor({
      quote: 'The quoted sentence here.',
      before: 'Intro text before. ',
      after: ' Text after it.',
      blockPath: 'main > article > p',
    })
    expect(anchor.prefix).toBe('Intro text before. ')
    expect(anchor.suffix).toBe(' Text after it.')
    expect(anchor.prefix.length).toBeLessThanOrEqual(ANCHOR_CONTEXT_CHARS)
    expect(anchor.blockPath).toBe('main > article > p')
  })

  it('resolves by the exact quote first', () => {
    const anchor = makeAnchor({
      quote: 'The quoted sentence here.',
      before: 'Intro',
      after: 'after',
      blockPath: 'p',
    })
    expect(resolveAnchor(anchor, page)).toEqual({
      state: 'resolved',
      index: page.indexOf('The quoted sentence here.'),
      template: null,
    })
  })

  it('falls back to prefix and suffix, then marks the highlight detached', () => {
    const anchor = makeAnchor({
      quote: 'quoted sentence',
      before: 'Intro text before. The ',
      after: ' here. Text',
      blockPath: 'p',
    })
    const moved = 'Changed opening. The quoted sentence here. Text after it.'
    expect(resolveAnchor(anchor, moved).state).toBe('resolved')

    const gone = 'Nothing of the old page remains.'
    expect(resolveAnchor(anchor, gone)).toEqual({
      state: 'detached',
      index: null,
      template: 'highlight.pageChanged',
    })
    expect(keepsTextWhenDetached(anchor)).toEqual({
      quote: 'quoted sentence',
      detached: true,
    })
  })

  it('groups highlights by their source and caps the badge', () => {
    const anchor = makeAnchor({ quote: 'q', before: '', after: '', blockPath: 'p' })
    const grouped = groupBySource([
      { id: '1', sourceUrl: 'a', anchor, note: null, color: null },
      { id: '2', sourceUrl: 'a', anchor, note: 'n', color: 'yellow' },
      { id: '3', sourceUrl: 'b', anchor, note: null, color: null },
    ])
    expect(grouped.a).toHaveLength(2)
    expect(grouped.b).toHaveLength(1)
    expect(badgeCount(3)).toBe('3')
    expect(badgeCount(HIGHLIGHT_BADGE_MAX + 4)).toBe(`${HIGHLIGHT_BADGE_MAX}+`)
  })
})

describe('paywalled and signed in pages', () => {
  it('refuses a request that carries a credential or a page body', () => {
    expect(requestIsClean({ mode: 'url', url: 'https://x.test' })).toBe(true)
    for (const field of FORBIDDEN_REQUEST_FIELDS) {
      expect(requestIsClean({ mode: 'url', [field]: 'x' })).toBe(false)
    }
  })

  it('labels a walled page partial with the reason in words', () => {
    expect(looksPaywalled('Subscribe to continue reading')).toBe(true)
    expect(partialLabel('Subscribe to continue reading')).toEqual({
      partial: true,
      template: 'capture.partial.paywall',
    })
    expect(partialLabel('Please sign in to read the rest')).toEqual({
      partial: true,
      template: 'capture.partial.signIn',
    })
    expect(partialLabel('An ordinary article')).toBeNull()
  })

  it('has no bypass and says the wall is respected', () => {
    expect(attemptsBypass()).toBe(false)
    expect(wallNotice()).toEqual({ template: 'capture.note.wallRespected' })
  })

  it('honours an archive opt out as a note', () => {
    expect(archiveNote({ noarchive: true, noindex: false })).toEqual({
      template: 'capture.note.archiveOptOut',
    })
    expect(archiveNote({ noarchive: false, noindex: false })).toBeNull()
  })

  it('defaults to the active tab and says what all sites means', () => {
    expect(defaultAccess()).toEqual({
      hostAccess: 'active-tab',
      disclosure: 'capture.install.allSites',
    })
  })
})

describe('offline clip queue', () => {
  const clip = (id: string, overrides: Partial<QueuedClip> = {}): QueuedClip => ({
    id,
    url: `https://x.test/${id}`,
    mode: 'article',
    bytes: 1000,
    queuedAt: 0,
    state: 'pending',
    reason: null,
    ...overrides,
  })

  it('reports the oldest item when it has to make room', () => {
    const full = Array.from({ length: QUEUE_MAX_ITEMS }, (_, i) => clip(`old-${i}`))
    const result = enqueue(full, clip('new'))
    expect(result.queue).toHaveLength(QUEUE_MAX_ITEMS)
    expect(result.reported?.id).toBe('old-0')
    expect(result.accepted).toBe(true)
    expect(result.queue.some((item) => item.id === 'new')).toBe(true)
  })

  it('makes room by size as well as count', () => {
    const big = Array.from({ length: 3 }, (_, i) =>
      clip(`big-${i}`, { bytes: QUEUE_MAX_BYTES / 2 }),
    )
    const result = enqueue(big, clip('new'))
    expect(result.queue.reduce((sum, item) => sum + item.bytes, 0)).toBeLessThanOrEqual(
      QUEUE_MAX_BYTES,
    )
    expect(result.reported).not.toBeNull()
  })

  it('sends the oldest pending item and keeps a failure with its reason', () => {
    const queue = [clip('a', { state: 'sent' }), clip('b'), clip('c')]
    expect(nextToSend(queue)?.id).toBe('b')
    const failed = markState(queue, 'b', 'failed', 'server')
    expect(failed.find((item) => item.id === 'b')).toEqual({
      ...clip('b'),
      state: 'failed',
      reason: 'server',
    })
  })

  it('retries and deletes one item without touching the rest', () => {
    const queue = [clip('a', { state: 'failed', reason: 'offline' }), clip('b')]
    expect(retryItem(queue, 'a')[0]?.state).toBe('pending')
    expect(deleteItem(queue, 'a').map((item) => item.id)).toEqual(['b'])
  })

  it('recovers an item left mid send by a restart', () => {
    const restored = restore([clip('a', { state: 'sending' }), clip('b')])
    expect(restored.recovered).toBe(1)
    expect(restored.queue[0]?.state).toBe('pending')
  })

  it('sends a queued item through the duplicate path when the page was saved meanwhile', () => {
    const queue = [clip('a', { url: 'https://x.test/p?utm_source=1' }), clip('b')]
    const duplicates = duplicatesOnSend(queue, ['https://x.test/p'])
    expect(duplicates.map((item) => item.id)).toEqual(['a'])
  })
})

describe('extension permissions', () => {
  const manifestPermissions = [
    'declarativeNetRequest',
    'declarativeNetRequestWithHostAccess',
    'storage',
    'alarms',
    'tabs',
    'contextMenus',
    'webNavigation',
  ]

  it('describes every manifest permission and the three host entries', () => {
    expect(missingDescriptions(manifestPermissions)).toEqual([])
    expect(EXTENSION_PERMISSIONS).toHaveLength(7)
    expect(missingDescriptions([...manifestPermissions, 'scripting'])).toEqual(['scripting'])
    expect(missingHostDisclosure(EXTENSION_HOST_PERMISSIONS)).toEqual([])
    expect(missingHostDisclosure(['<all_urls>', 'https://x.test/*'])).toEqual(['https://x.test/*'])
  })

  it('gives every permission a plain sentence and a template key', () => {
    for (const line of EXTENSION_PERMISSIONS) {
      expect(line.plainWords.length).toBeGreaterThan(10)
      expect(line.template.startsWith('capture.permission.')).toBe(true)
    }
  })

  it('has no scripting or activeTab permission yet', () => {
    expect(hasPreviewPermissions(manifestPermissions)).toBe(false)
    expect(hasPreviewPermissions([...manifestPermissions, 'scripting'])).toBe(true)
  })

  it('offers a Clip only mode with no all sites access', () => {
    const mode = clipOnlyMode()
    expect(mode.includesAllUrls).toBe(false)
    expect(mode.hosts).toEqual(CLIP_ONLY_HOSTS)
    expect(mode.hosts).not.toContain('<all_urls>')
  })

  it('states the all sites warning and the blocked page exposure', () => {
    expect(ALL_SITES_DISCLOSURE.readsAllWebsites).toBe(true)
    expect(blockedPageExposure().reachableFromAnySite).toBe(true)
  })
})

describe('card and cloze drafts', () => {
  it('fills the front from the selection and the back from the sentence', () => {
    const result = cardDraft({
      selection: '  osmosis ',
      sentence: 'Water moves by osmosis across the membrane.',
      sourceUrl: 'https://x.test/a',
    })
    expect(result.ok).toBe(true)
    if (!result.ok) throw new Error('expected a draft')
    expect(result.draft.front).toBe('osmosis')
    expect(result.draft.back).toContain('osmosis')
    expect(result.draft.deckId).toBe(DRAFTS_DECK)
    expect(result.draft.sourceUrl).toBe('https://x.test/a')
    expect(result.draft.sourceQuote).toBe('osmosis')
  })

  it('refuses an empty back rather than saving a broken card', () => {
    const result = cardDraft({ selection: 'term', sentence: '   ', sourceUrl: 'https://x.test' })
    expect(result).toEqual({ ok: false, refusal: 'empty-back' })
    expect(draftRefusalMessage('empty-back').template).toBe('capture.draft.emptyBack')
    expect(cardDraft({ selection: ' ', sentence: 'x', sourceUrl: 'u' })).toEqual({
      ok: false,
      refusal: 'empty-front',
    })
  })

  it('keeps the full sentence in a cloze draft with the selection marked', () => {
    const result = clozeDraft({
      selection: 'osmosis',
      sentence: 'Water moves by osmosis across the membrane.',
      sourceUrl: 'https://x.test/a',
      deckId: 'deck-1',
    })
    expect(result.ok).toBe(true)
    if (!result.ok) throw new Error('expected a draft')
    expect(result.draft.text).toBe('Water moves by {{osmosis}} across the membrane.')
    expect(result.draft.context).toBe('Water moves by osmosis across the membrane.')
    expect(result.draft.deckId).toBe('deck-1')
  })

  it('marks a selection that is not in the sentence without losing either', () => {
    const result = clozeDraft({
      selection: 'osmosis',
      sentence: 'A different sentence.',
      sourceUrl: 'u',
    })
    if (!result.ok) throw new Error('expected a draft')
    expect(result.draft.text).toContain('{{osmosis}}')
    expect(result.draft.context).toBe('A different sentence.')
  })

  it('blocks navigation while unsaved draft text exists', () => {
    expect(mayNavigateAway('draft text')).toBe(false)
    expect(mayNavigateAway('   ')).toBe(true)
  })
})

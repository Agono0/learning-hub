/** The clipper's server side: preview, page policy, sanitizing, properties, permissions. */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  CLIP_MAX_BYTES,
  cannotSaveThisPage,
  clipTooLarge,
  outcomeForReply,
  outcomeMessage,
  placeholderPreview,
  readerIngestFor,
  retriesOnSecondBase,
} from '../src/capture/preview'
import {
  archiveNote,
  attemptsBypass,
  defaultAccess,
  looksPaywalled,
  partialLabel,
  requestIsClean,
  wallNotice,
} from '../src/capture/page-policy'
import {
  isOversizedDataUrl,
  isTrackingPixel,
  removalNotice,
  sanitizeClip,
  type ClipNode,
} from '../src/capture/sanitize'
import {
  clearPendingTag,
  numberIsValid,
  offeredTags,
  resolveTag,
  selectOptions,
  visibleProperties,
  type ClipProperty,
} from '../src/capture/properties'
import {
  ALL_SITES_DISCLOSURE,
  EXTENSION_HOST_PERMISSIONS,
  EXTENSION_PERMISSIONS,
  blockedPageExposure,
  clipOnlyMode,
  hasPreviewPermissions,
  missingDescriptions,
  missingHostDisclosure,
} from '../src/capture/permissions'

describe('one outcome per clip (CLP-005)', () => {
  it('asks for a url clip only for http and https', () => {
    expect(readerIngestFor('ftp://example.com')).toBeNull()
    expect(readerIngestFor(' https://example.com/a ')).toEqual({
      mode: 'url',
      url: 'https://example.com/a',
    })
    expect(readerIngestFor('https://example.com', 'x'.repeat(400))?.title).toHaveLength(300)
  })

  it('maps a reply to exactly one outcome and offers the bookmark where it helps', () => {
    expect(outcomeForReply(413, true)).toEqual({ outcome: 'page-too-large', offerBookmark: false })
    expect(outcomeForReply(422, true)).toEqual({ outcome: 'could-not-read', offerBookmark: true })
    expect(outcomeForReply('network-error', false).outcome).toBe('not-saved-no-backend')
    expect(outcomeForReply(500, true).outcome).toBe('not-saved-no-backend')
    expect(outcomeForReply(201, true).outcome).toBe('saved-to-reader')
    expect(outcomeMessage('bookmark-only').template).toBe('capture.outcome.bookmarkOnly')
  })

  it('retries a transport failure and a 5xx, never a refusal', () => {
    expect(retriesOnSecondBase('network-error')).toBe(true)
    expect(retriesOnSecondBase(503)).toBe(true)
    expect(retriesOnSecondBase(422)).toBe(false)
    expect(retriesOnSecondBase(413)).toBe(false)
  })

  it('names the 5 MB cap, not the scanner cap', () => {
    expect(clipTooLarge(CLIP_MAX_BYTES)).toBe(false)
    expect(clipTooLarge(CLIP_MAX_BYTES + 1)).toBe(true)
  })

  it('refuses a target it cannot save, and says the preview is the pair', () => {
    expect(cannotSaveThisPage('ftp://x').outcome).toBe('cannot-save-this-page')
    expect(placeholderPreview('https://a', null)).toEqual({
      title: null,
      url: 'https://a',
      fetchesOnServer: true,
    })
  })
})

describe('walls are respected, not worked around (CLP-009)', () => {
  it('refuses a request that carries a credential or a page body', () => {
    expect(requestIsClean({ mode: 'url', url: 'https://a' })).toBe(true)
    expect(requestIsClean({ url: 'https://a', cookie: 'x' })).toBe(false)
    expect(requestIsClean({ url: 'https://a', HTML: '<p>x</p>' })).toBe(false)
  })

  it('labels a walled page partial and never claims a bypass', () => {
    expect(looksPaywalled('Subscribe to continue reading')).toBe(true)
    expect(partialLabel('Subscribe to continue reading')?.template).toBe('capture.partial.paywall')
    expect(partialLabel('Sign in to read the rest')?.template).toBe('capture.partial.signIn')
    expect(partialLabel('a normal article')).toBeNull()
    expect(attemptsBypass()).toBe(false)
    expect(wallNotice().template).toBe('capture.note.wallRespected')
  })

  it('honours an archive opt-out as a note', () => {
    expect(archiveNote({ noarchive: false, noindex: false })).toBeNull()
    expect(archiveNote({ noarchive: true, noindex: false })?.template).toBe(
      'capture.note.archiveOptOut',
    )
    expect(defaultAccess().hostAccess).toBe('active-tab')
  })
})

describe('what may reach storage (CLP-006)', () => {
  const nodes: ClipNode[] = [
    { kind: 'element', tag: 'p' },
    { kind: 'text' },
    { kind: 'element', tag: 'script' },
    { kind: 'element', tag: 'img', attrs: { width: '1', height: '1' } },
    { kind: 'element', tag: 'a', attrs: { href: 'https://example.com/a?utm_source=x&b=2' } },
  ]

  it('drops scripts, tracking pixels and tracking parameters', () => {
    const result = sanitizeClip(nodes)
    expect(result.kept.some((node) => node.kind === 'element' && node.tag === 'script')).toBe(false)
    expect(result.removedByTag.script).toBe(1)
    expect(result.removedByTag.img).toBe(1)
    const anchor = result.kept.find((node) => node.kind === 'element' && node.tag === 'a')
    expect(anchor?.kind === 'element' ? anchor.attrs?.href : '').not.toContain('utm_source')
  })

  it('says so when more than a fifth of the nodes were removed', () => {
    const result = sanitizeClip(nodes)
    expect(result.showsNotice).toBe(true)
    expect(removalNotice(result)?.template).toBe('capture.sanitize.removed')
    expect(removalNotice(sanitizeClip([{ kind: 'element', tag: 'p' }]))).toBeNull()
  })

  it('recognises a tracking pixel and an oversized data url', () => {
    expect(isTrackingPixel({ width: '1', height: '1' })).toBe(true)
    expect(isTrackingPixel({ width: '640', height: '480' })).toBe(false)
    const big = `data:image/png;base64,${'A'.repeat(800 * 1024)}`
    expect(isOversizedDataUrl({ src: big })).toBe(true)
    expect(isOversizedDataUrl({ src: 'https://example.com/a.png' })).toBe(false)
  })
})

describe('tags and properties at clip time (CLP-004)', () => {
  const properties: ClipProperty[] = [
    { id: '1', name: 'Author', type: 'text' },
    { id: '2', name: 'Link', type: 'url' },
    { id: '3', name: 'Pages', type: 'number' },
    { id: '4', name: 'Topic', type: 'select', options: ['Biology', 'History'] },
  ]

  it('shows only what the destination can hold', () => {
    expect(visibleProperties('inbox', properties).map((p) => p.name)).toEqual(['Author', 'Topic'])
    expect(visibleProperties('page', properties)).toHaveLength(4)
  })

  it('reuses an existing tag and blocks a nested one when nesting is off', () => {
    expect(resolveTag('reading', ['reading'], false)).toEqual({ kind: 'existing', tag: 'reading' })
    expect(resolveTag('READING', ['reading'], false)?.kind).toBe('existing')
    expect(resolveTag('bio/cell', [], false)).toEqual({ kind: 'nested-blocked', tag: 'bio/cell' })
    expect(resolveTag('new', [], false)?.kind).toBe('new-needs-confirm')
    expect(resolveTag('   ', [], false)).toBeNull()
  })

  it('filters select options, validates a number on blur, and keeps stored tags', () => {
    expect(selectOptions(properties[3]!, 'bio')).toEqual(['Biology'])
    expect(numberIsValid('')).toBe(true)
    expect(numberIsValid('1,234')).toBe(true)
    expect(numberIsValid('twelve')).toBe(false)
    const cleared = clearPendingTag(['reading', 'exam'], 'reading', ['reading'])
    expect(cleared.pending).toEqual(['exam'])
    expect(cleared.stored).toEqual(['reading'])
    expect(offeredTags({ bySite: { 'example.com': ['reading'] } }, 'example.com')).toEqual([
      'reading',
    ])
  })
})

describe('the extension disclosure matches the manifest (CLP-011)', () => {
  const manifest = JSON.parse(
    readFileSync(
      join(__dirname, '..', '..', '..', 'apps', 'extension', 'src', 'manifest.json'),
      'utf8',
    ),
  ) as { permissions: string[]; host_permissions: string[] }

  it('describes every host permission the manifest declares', () => {
    expect(missingHostDisclosure(manifest.host_permissions)).toEqual([])
    expect(EXTENSION_HOST_PERMISSIONS).toContain('<all_urls>')
    expect(ALL_SITES_DISCLOSURE.readsAllWebsites).toBe(true)
  })

  it('finds the one manifest permission the table does not describe yet', () => {
    // A finding, not a pass: the manifest declares `scripting` and the disclosure table has no line
    // for it, so rule 8 of CLP-011 is unmet on main. The test states the gap so it cannot drift.
    expect(missingDescriptions(manifest.permissions)).toEqual(['scripting'])
    expect(hasPreviewPermissions(manifest.permissions)).toBe(true)
    expect(hasPreviewPermissions(EXTENSION_PERMISSIONS.map((line) => line.name))).toBe(false)
  })

  it('offers a clip only mode with no all-sites access', () => {
    const mode = clipOnlyMode()
    expect(mode.includesAllUrls).toBe(false)
    expect(mode.hosts).not.toContain('<all_urls>')
    expect(blockedPageExposure().reachableFromAnySite).toBe(true)
  })
})

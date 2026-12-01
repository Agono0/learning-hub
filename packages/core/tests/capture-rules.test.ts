import { describe, expect, it } from 'vitest'
import {
  DUPLICATE_LOOKUP_BUDGET_MS,
  MAX_DATA_URL_BYTES,
  chooseUrl,
  cleanLink,
  duplicateOutcome,
  keepDataUrlImage,
  normalizeUrl,
  sameClip,
  sanitizeReport,
} from '../src/capture-rules/url-normalize'
import {
  BURST_PER_MINUTE,
  DAILY_LIMIT,
  HANDOFF_MAX_BYTES,
  HANDOFF_MAX_ITEMS,
  addToHandoff,
  captureGate,
  drainOnLaunch,
  failedPayloadExpired,
  keepNewer,
  manualRetryAllowed,
  nextRetry,
  restoreDraft,
  shouldWriteDraft,
} from '../src/capture-rules/limits'
import {
  FRONT_LIMIT,
  MAX_FILE_BYTES,
  UNSUPPORTED_LOG_MAX,
  cardFront,
  checkText,
  cutCodePoints,
  detectType,
  logUnsupported,
  unsupportedMessage,
  usableAddress,
} from '../src/capture-rules/payload'
import {
  MAX_FORWARD_DEPTH,
  ROTATION_GRACE_MS,
  forwardDepth,
  maskAddress,
  renderTemplate,
  routeMail,
  senderStorage,
  stripTrackingPixels,
} from '../src/capture-rules/template-email'

const MB = 1024 * 1024
const DAY = 24 * 60 * 60 * 1000

describe('url normalization (CLP-007)', () => {
  it('lowercases the host, drops the default port and tracking parameters and sorts the rest', () => {
    expect(normalizeUrl('HTTPS://Example.COM:443/a?utm_source=x&b=2&a=1&fbclid=z')).toBe(
      'https://example.com/a?a=1&b=2',
    )
    expect(normalizeUrl('http://example.com:80/')).toBe('http://example.com/')
    expect(normalizeUrl('https://example.com:8443/x')).toBe('https://example.com:8443/x')
  })

  it('keeps a real fragment and drops #top', () => {
    expect(normalizeUrl('https://a.test/p#sec')).toBe('https://a.test/p#sec')
    expect(normalizeUrl('https://a.test/p#top')).toBe('https://a.test/p')
    expect(normalizeUrl('https://a.test/p#')).toBe('https://a.test/p')
  })

  it('refuses other schemes and nonsense', () => {
    expect(normalizeUrl('ftp://a.test/x')).toBeNull()
    expect(normalizeUrl('not a url')).toBeNull()
  })

  it('treats differently normalized urls as the same page', () => {
    expect(sameClip('https://A.test/x?utm_medium=y', 'https://a.test/x')).toBe(true)
    expect(sameClip('https://a.test/x', 'https://a.test/y')).toBe(false)
    expect(sameClip('bad', 'bad')).toBe(false)
  })

  it('prefers a usable canonical link when the setting is on', () => {
    expect(chooseUrl('https://a.test/x?utm_source=1', 'https://a.test/canonical', true)).toBe(
      'https://a.test/canonical',
    )
    expect(chooseUrl('https://a.test/x', 'javascript:void', true)).toBe('https://a.test/x')
    expect(chooseUrl('https://a.test/x', 'https://a.test/c', false)).toBe('https://a.test/x')
  })

  it('reports the duplicate source and never waits past the budget', () => {
    expect(duplicateOutcome({ localHit: true, serverHit: true, serverElapsedMs: 900 })).toEqual({
      state: 'duplicate',
      source: 'local',
    })
    expect(duplicateOutcome({ localHit: false, serverHit: true, serverElapsedMs: 10 })).toEqual({
      state: 'duplicate',
      source: 'server',
    })
    expect(duplicateOutcome({ localHit: false, serverHit: false, serverElapsedMs: 10 })).toEqual({
      state: 'none',
    })
    expect(duplicateOutcome({ localHit: false, serverHit: null, serverElapsedMs: 1 })).toEqual({
      state: 'pending-suggest-later',
    })
    expect(
      duplicateOutcome({
        localHit: false,
        serverHit: true,
        serverElapsedMs: DUPLICATE_LOOKUP_BUDGET_MS + 1,
      }),
    ).toEqual({
      state: 'pending-suggest-later',
    })
  })
})

describe('sanitizer report (CLP-006)', () => {
  it('notices a loss over 20 percent', () => {
    expect(sanitizeReport(2, 10).notice).toBe(false)
    expect(sanitizeReport(3, 10).notice).toBe(true)
    expect(sanitizeReport(0, 0)).toEqual({ removed: 0, total: 0, notice: false })
  })

  it('keeps data url images under 512 KB only', () => {
    expect(keepDataUrlImage(MAX_DATA_URL_BYTES - 1)).toBe(true)
    expect(keepDataUrlImage(MAX_DATA_URL_BYTES)).toBe(false)
    expect(keepDataUrlImage(-1)).toBe(false)
  })

  it('cleans a link with the same normalizer and leaves a bad one alone', () => {
    expect(cleanLink('https://a.test/p?utm_source=x')).toBe('https://a.test/p')
    expect(cleanLink('mailto:a@b.test')).toBe('mailto:a@b.test')
  })
})

describe('capture limits (QCP-010)', () => {
  it('blocks the 31st item in a minute and the item past the daily limit, keeping text', () => {
    expect(
      captureGate({ lastMinuteCount: BURST_PER_MINUTE, todayCount: 0, freeBytes: 1e9 }),
    ).toEqual({
      ok: false,
      reason: 'burst',
      keepText: true,
    })
    expect(captureGate({ lastMinuteCount: 0, todayCount: DAILY_LIMIT, freeBytes: 1e9 })).toEqual({
      ok: false,
      reason: 'daily',
      keepText: true,
    })
  })

  it('warns at 80 percent and allows text only under 200 MB', () => {
    expect(captureGate({ lastMinuteCount: 0, todayCount: 1599, freeBytes: 1e9 })).toEqual({
      ok: true,
      warn: true,
      textOnly: false,
    })
    expect(
      captureGate({ lastMinuteCount: 0, todayCount: 1598, freeBytes: 1e9 }).ok &&
        captureGate({ lastMinuteCount: 0, todayCount: 1598, freeBytes: 1e9 }),
    ).toMatchObject({ warn: false })
    expect(captureGate({ lastMinuteCount: 0, todayCount: 0, freeBytes: 100 * MB })).toMatchObject({
      ok: true,
      textOnly: true,
    })
  })
})

describe('drafts (QCP-004)', () => {
  it('writes at most every 500 ms', () => {
    expect(shouldWriteDraft(null, 0)).toBe(true)
    expect(shouldWriteDraft(1000, 1499)).toBe(false)
    expect(shouldWriteDraft(1000, 1500)).toBe(true)
  })

  it('offers a restore and drops one older than 7 days without notice', () => {
    expect(restoreDraft({ text: 'hi', savedAt: 0 }, 1000)).toEqual({
      offer: { text: 'hi', savedAt: 0 },
      dropped: false,
    })
    expect(restoreDraft({ text: 'hi', savedAt: 0 }, 8 * DAY)).toEqual({
      offer: null,
      dropped: true,
    })
    expect(restoreDraft(null, 0)).toEqual({ offer: null, dropped: false })
    expect(restoreDraft({ text: '', savedAt: 0 }, 1)).toEqual({ offer: null, dropped: false })
  })

  it('keeps the newer of two drafts', () => {
    const a = { text: 'old', savedAt: 1 }
    const b = { text: 'new', savedAt: 2 }
    expect(keepNewer(a, b)).toBe(b)
    expect(keepNewer(b, a)).toBe(b)
    expect(keepNewer(null, a)).toBe(a)
    expect(keepNewer(a, null)).toBe(a)
  })
})

describe('share handoff and retries (SHR-003, SHR-010)', () => {
  const item = (id: string, bytes: number, addedAt: number) => ({ id, bytes, addedAt })

  it('drops older items beyond ten and counts them', () => {
    let items: ReturnType<typeof item>[] = []
    let dropped = 0
    for (let i = 0; i < 13; i += 1) {
      const r = addToHandoff(items, item(`i${i}`, 10, i))
      items = r.items
      dropped += r.dropped
    }
    expect(items).toHaveLength(HANDOFF_MAX_ITEMS)
    expect(dropped).toBe(3)
    expect(items[0]!.id).toBe('i3')
  })

  it('holds an oversized payload by reference', () => {
    const r = addToHandoff([], item('big', HANDOFF_MAX_BYTES + 1, 0))
    expect(r.items[0]).toEqual({ id: 'big', bytes: 0, addedAt: 0, byReference: true })
    expect(r.dropped).toBe(0)
  })

  it('drains in order and keeps a failed payload for one more launch', () => {
    const items = [item('a', 1, 0), item('b', 1, 1)]
    expect(drainOnLaunch(items, new Set(['a']), new Set())).toEqual({
      process: ['a', 'b'],
      keep: ['a'],
      discard: [],
    })
    expect(drainOnLaunch(items, new Set(['a']), new Set(['a']))).toEqual({
      process: ['a', 'b'],
      keep: [],
      discard: ['a'],
    })
  })

  it('retries three times with the stated delays, then fails, and never retries a size failure', () => {
    expect(nextRetry(0, 'network', 'x')).toEqual({ action: 'retry', delayMs: 2000 })
    expect(nextRetry(1, 'network', 'x')).toEqual({ action: 'retry', delayMs: 8000 })
    expect(nextRetry(2, 'network', 'x')).toEqual({ action: 'retry', delayMs: 30000 })
    expect(nextRetry(3, 'network', 'offline')).toEqual({ action: 'mark-failed', reason: 'offline' })
    expect(nextRetry(0, 'too-large', 'x')).toEqual({ action: 'explain-only', reason: 'too-large' })
  })

  it('expires a failed payload after 7 days and refuses a duplicate manual retry', () => {
    expect(failedPayloadExpired(0, 7 * DAY)).toBe(true)
    expect(failedPayloadExpired(0, 7 * DAY - 1)).toBe(false)
    expect(manualRetryAllowed(true)).toBe(false)
    expect(manualRetryAllowed(false)).toBe(true)
  })
})

describe('payload checks (SHR-004, QCP-002)', () => {
  it('cuts on code points, never inside a surrogate pair', () => {
    const emoji = '😀'
    expect(cutCodePoints(emoji.repeat(3), 2)).toBe(emoji.repeat(2))
    expect(cutCodePoints('abc', 5)).toBe('abc')
    expect(cardFront('   \n\t ')).toBeNull()
    expect(cardFront(undefined)).toBeNull()
    expect(cardFront('  a  b  ')).toBe('a b')
    expect(cardFront('a'.repeat(1001))).toHaveLength(FRONT_LIMIT)
  })

  it('refuses an empty or whitespace only payload', () => {
    expect(checkText('   ')).toEqual({ ok: false, reason: 'empty' })
    expect(checkText(' hi ')).toEqual({ ok: true, text: 'hi' })
    expect(checkText(undefined)).toEqual({ ok: false, reason: 'empty' })
  })

  it('accepts only http and https addresses', () => {
    expect(usableAddress('HTTPS://a.test')).toBe('https://a.test/')
    expect(usableAddress('ftp://a.test')).toBeNull()
    expect(usableAddress('')).toBeNull()
    expect(usableAddress('nope')).toBeNull()
  })

  it('names the received kind and offers save as text only when text exists', () => {
    expect(unsupportedMessage('contact', undefined)).toEqual({
      receivedKind: 'contact',
      supported: ['text', 'a web address', 'a note'],
      saveAsText: false,
    })
    expect(unsupportedMessage('unknown', '  ').saveAsText).toBe(false)
    expect(unsupportedMessage('unknown', 'x').saveAsText).toBe(true)
  })

  it('keeps at most 50 unsupported log entries and never the payload', () => {
    let log: { kind: 'unknown'; appId: string; at: number }[] = []
    for (let i = 0; i < UNSUPPORTED_LOG_MAX + 5; i += 1)
      log = logUnsupported(log, { kind: 'unknown', appId: `a${i}`, at: i })
    expect(log).toHaveLength(UNSUPPORTED_LOG_MAX)
    expect(log[0]!.appId).toBe('a5')
    expect(Object.keys(log[0]!)).toEqual(['kind', 'appId', 'at'])
  })

  it('detects types locally', () => {
    expect(detectType({ voiceRequested: true })).toEqual({ type: 'voice' })
    expect(detectType({ fileBytes: MAX_FILE_BYTES })).toEqual({ type: 'file' })
    expect(detectType({ fileBytes: MAX_FILE_BYTES + 1 })).toEqual({
      refused: 'file-too-large',
      limitBytes: MAX_FILE_BYTES,
    })
    expect(detectType({ clipboardImage: true })).toEqual({ type: 'image' })
    expect(detectType({ text: 'https://a.test/x' })).toEqual({ type: 'link' })
    expect(detectType({ text: 'see https://a.test/x' })).toEqual({ type: 'text' })
    expect(detectType({ text: '   ' })).toEqual({ type: 'text' })
  })
})

describe('template variables (TPL-002)', () => {
  it('renders known variables and reports an unknown one with its position', () => {
    const r = renderTemplate('Hi {{title}} {{nope}}', { title: 'T' })
    expect(r.text).toBe('Hi T {{nope}}')
    expect(r.unknown).toEqual([{ name: 'nope', position: 13 }])
    expect(r.missing).toEqual([])
  })

  it('renders a missing known variable empty and marks the item', () => {
    const r = renderTemplate('{{title}}/{{url}}', { title: 'T' })
    expect(r.text).toBe('T/')
    expect(r.missing).toEqual(['url'])
  })

  it('is case sensitive', () => {
    expect(renderTemplate('{{Title}}', { title: 'T' }).unknown).toEqual([
      { name: 'Title', position: 0 },
    ])
  })
})

describe('private capture address (EML-001, EML-003)', () => {
  const addr = { token: 'abc', issuedAt: 0 }

  it('accepts, holds and bounces by sender lists', () => {
    expect(routeMail({ address: addr, nowMs: 0, sender: 'a@b.test', allow: [], block: [] })).toBe(
      'accept',
    )
    expect(
      routeMail({ address: addr, nowMs: 0, sender: 'A@B.test', allow: [], block: ['a@b.test'] }),
    ).toBe('bounce')
    expect(
      routeMail({ address: addr, nowMs: 0, sender: 'x@y.test', allow: ['a@b.test'], block: [] }),
    ).toBe('hold')
    expect(
      routeMail({ address: addr, nowMs: 0, sender: 'a@b.test', allow: ['a@b.test'], block: [] }),
    ).toBe('accept')
  })

  it('bounces a rotated address after 24 hours and keeps it during the grace period', () => {
    const retired = { ...addr, retiredAt: 0 }
    expect(
      routeMail({
        address: retired,
        nowMs: ROTATION_GRACE_MS - 1,
        sender: 'a@b.test',
        allow: [],
        block: [],
      }),
    ).toBe('accept')
    expect(
      routeMail({
        address: retired,
        nowMs: ROTATION_GRACE_MS,
        sender: 'a@b.test',
        allow: [],
        block: [],
      }),
    ).toBe('bounce')
    expect(routeMail({ address: null, nowMs: 0, sender: 'a@b.test', allow: [], block: [] })).toBe(
      'bounce',
    )
  })

  it('masks the address', () => {
    expect(maskAddress('abcdefgh@in.test')).toBe('ab••••gh@in.test')
    expect(maskAddress('abcd@in.test')).toBe('••••@in.test')
  })

  it('flattens a chain deeper than 5 levels', () => {
    expect(forwardDepth(MAX_FORWARD_DEPTH)).toEqual({
      flatten: false,
      note: false,
      keepLevels: MAX_FORWARD_DEPTH,
    })
    expect(forwardDepth(MAX_FORWARD_DEPTH + 1)).toEqual({
      flatten: true,
      note: true,
      keepLevels: MAX_FORWARD_DEPTH,
    })
  })

  it('strips tracking pixels and keeps other images', () => {
    expect(
      stripTrackingPixels('<p>a</p><img src="t.gif" width="1" height="1"><img src="big.png">'),
    ).toBe('<p>a</p><img src="big.png">')
  })

  it('stores the original sender as text unless the person confirms', () => {
    expect(senderStorage(false)).toBe('text')
    expect(senderStorage(true)).toBe('contact-link')
  })
})

import { describe, expect, it } from 'vitest'
import {
  DROP_MAX_FILES,
  DROP_QUEUE_MAX,
  DROP_QUEUE_TTL_MS,
  EMPTY_HANDOFF,
  HANDOFF_MAX_BYTES,
  HANDOFF_MAX_ITEMS,
  SHEET_INTERACTIVE_MS,
  SHARE_FAILED_KEEP_DAYS,
  SHARE_MAX_ATTEMPTS,
  SHARE_MAX_TITLE,
  SHARE_MIME_TYPES,
  SHARE_RETRY_DELAYS_MS,
  SHARE_TEXT_CUT,
  SLOW_OPEN_MS,
  acceptsSharedMime,
  afterFailure,
  blocksOnMainApp,
  cardFront,
  chipTap,
  cutSafely,
  destinationChips,
  destinationEffect,
  drainDrops,
  drainHandoff,
  duringUpdate,
  failedNotification,
  handoffAfterFailure,
  initialisation,
  isLoneUrl,
  isShareableUrl,
  keepPayload,
  keepsMarks,
  languageSource,
  lockScreenThumbnail,
  mixesDirection,
  movedReference,
  nextRetry,
  normaliseSharedText,
  notificationTap,
  previewLine,
  privacySettingApplies,
  pushHandoff,
  queueDrop,
  rememberChoice,
  rememberedChip,
  requestTitle,
  routeDrop,
  sameSharedText,
  saveButtonPosition,
  shareManualRetry,
  shareSummaryLine,
  shareToItem,
  sheetAction,
  sizeRefusalRetried,
  slowOpen,
  splitsSurrogate,
  storeByReference,
  tooLarge,
  trailingUrlStays,
  trayClipboard,
  trimThenRefuse,
  waitingNotification,
  withinTarget,
  type HandoffEntry,
  type ShareItem,
} from '../src/capture'

const DAY = 24 * 60 * 60 * 1000
const T0 = 1_700_000_000_000

const entry = (id: string, byteSize = 100): HandoffEntry => ({
  id,
  byteSize,
  byReference: false,
  tempFileRef: null,
  savedAt: T0,
})

describe('share payload intake', () => {
  it('saves a link with its title and without one', () => {
    const withTitle = shareToItem({ url: 'https://x.test/a', title: 'A page', sourceApp: 'Safari' })
    expect(withTitle).toMatchObject({
      kind: 'save',
      item: { kind: 'link', body: 'https://x.test/a', title: 'A page', sourceApp: 'Safari' },
    })
    const bare = shareToItem({ url: 'https://x.test/a' })
    expect(bare.kind === 'save' && bare.item.title).toBeNull()
  })

  it('cuts a long title and keeps a file name as the body', () => {
    const long = shareToItem({ url: 'https://x.test/a', title: 'x'.repeat(SHARE_MAX_TITLE + 50) })
    expect(long.kind === 'save' && long.item.title?.length).toBe(SHARE_MAX_TITLE)
    const file = shareToItem({ fileName: 'notes.pdf', mimeType: 'application/pdf', byteSize: 900 })
    expect(file).toMatchObject({
      kind: 'save',
      item: { kind: 'file', body: 'notes.pdf', fileName: 'notes.pdf', byteSize: 900 },
    })
  })

  it('treats an image as an image with a thumbnail and a file without one', () => {
    const image = shareToItem({
      fileName: 'shot.png',
      mimeType: 'image/png',
      thumbnailRef: 'thumb-1',
    })
    expect(image).toMatchObject({ kind: 'save', item: { kind: 'image', thumbnailRef: 'thumb-1' } })
    const file = shareToItem({
      fileName: 'a.bin',
      mimeType: 'application/octet-stream',
      thumbnailRef: 'thumb-1',
    })
    expect(file.kind === 'save' && file.item.thumbnailRef).toBeNull()
  })

  it('makes a lone url a link and keeps text with a url inside it as text', () => {
    expect(isLoneUrl('https://x.test/a')).toBe(true)
    expect(isLoneUrl('see https://x.test/a')).toBe(false)
    const text = shareToItem({ text: 'see https://x.test/a', sourceApp: 'Mail' })
    expect(text).toMatchObject({ kind: 'save', item: { kind: 'text', sourceApp: 'Mail' } })
    expect(shareToItem({ text: 'https://x.test/a' })).toMatchObject({
      kind: 'save',
      item: { kind: 'link' },
    })
  })

  it('refuses an empty payload and an unsupported type', () => {
    expect(shareToItem({})).toEqual({ kind: 'refuse', reason: 'no-payload' })
    expect(shareToItem({ text: '   ' })).toEqual({ kind: 'refuse', reason: 'no-payload' })
    expect(shareToItem({ fileName: 'a.bin', mimeType: 'video/mp4' })).toEqual({
      kind: 'refuse',
      reason: 'unsupported-mime',
    })
  })

  it('declares a minimal mime list', () => {
    expect(SHARE_MIME_TYPES).toHaveLength(4)
    expect(acceptsSharedMime('text/plain; charset=utf-8')).toBe(true)
    expect(acceptsSharedMime('IMAGE/PNG')).toBe(true)
    expect(acceptsSharedMime('video/mp4')).toBe(false)
    expect(acceptsSharedMime(null)).toBe(false)
  })

  it('summarises what will be saved in one line', () => {
    const item = shareToItem({ url: 'https://Example.test/a/b' })
    if (item.kind !== 'save') throw new Error('expected a saved item')
    expect(shareSummaryLine(item.item)).toEqual({
      template: 'capture.share.summary',
      kind: 'link',
      detail: 'example.test',
    })
  })
})

describe('share sheet', () => {
  it('saves and dismisses, or keeps the payload for the picker', () => {
    expect(sheetAction('save')).toEqual({
      kind: 'save-to-inbox',
      keepsPayload: false,
      dismisses: true,
    })
    expect(sheetAction('choose-destination')).toEqual({
      kind: 'open-picker',
      keepsPayload: true,
      dismisses: false,
    })
    expect(sheetAction('dismiss').dismisses).toBe(true)
  })

  it('offers a remembered destination without applying it', () => {
    expect(rememberedChip('deck-1', null)).toEqual({
      offered: true,
      applied: false,
      value: 'deck-1',
    })
    expect(rememberedChip('deck-1', 'deck-2').offered).toBe(false)
    expect(rememberedChip(null, null).offered).toBe(false)
    expect(rememberedChip('   ', null).offered).toBe(false)
  })

  it('raises the save button above the keyboard', () => {
    expect(saveButtonPosition(800, 700, 0)).toEqual({ covered: false, raisedBy: 0 })
    const raised = saveButtonPosition(800, 700, 300)
    expect(raised.covered).toBe(true)
    expect(raised.raisedBy).toBe(212)
  })

  it('previews a link without its scheme', () => {
    const item: ShareItem = {
      kind: 'link',
      body: 'https://x.test/a',
      title: null,
      mimeType: null,
      fileName: null,
      byteSize: null,
      thumbnailRef: null,
      sourceApp: null,
    }
    expect(previewLine(item)).toEqual({ kind: 'link', detail: 'x.test/a' })
  })
})

describe('handoff container', () => {
  it('caps at ten items and reports what it dropped', () => {
    let queue = EMPTY_HANDOFF
    for (let i = 0; i < HANDOFF_MAX_ITEMS + 3; i += 1) queue = pushHandoff(queue, entry(`e-${i}`))
    expect(queue.entries).toHaveLength(HANDOFF_MAX_ITEMS)
    expect(queue.dropped).toBe(3)
    expect(queue.entries[0].id).toBe('e-3')
  })

  it('caps the bytes it holds', () => {
    const big = Math.floor(HANDOFF_MAX_BYTES / 3) + 1
    let queue = EMPTY_HANDOFF
    for (let i = 0; i < 4; i += 1) queue = pushHandoff(queue, entry(`b-${i}`, big))
    expect(queue.entries).toHaveLength(2)
    expect(queue.dropped).toBe(2)
  })

  it('reads in order and clears in one step', () => {
    const queue = pushHandoff(pushHandoff(EMPTY_HANDOFF, entry('a')), entry('b'))
    const drained = drainHandoff(queue)
    expect(drained.deliver.map((e) => e.id)).toEqual(['a', 'b'])
    expect(drained.cleared).toBe(true)
  })

  it('keeps an oversize payload by reference and moves it on launch', () => {
    expect(storeByReference(HANDOFF_MAX_BYTES + 1)).toBe(true)
    expect(storeByReference(HANDOFF_MAX_BYTES)).toBe(false)
    const ref: HandoffEntry = {
      id: 'r',
      byteSize: HANDOFF_MAX_BYTES + 1,
      byReference: true,
      tempFileRef: '/tmp/xyz/clip.mp4',
      savedAt: T0,
    }
    expect(movedReference(ref, '/data/app')).toBe('/data/app/shared/clip.mp4')
    expect(movedReference(entry('plain'), '/data/app')).toBeNull()
    expect(pushHandoff(EMPTY_HANDOFF, ref).entries).toHaveLength(1)
  })

  it('never blocks on the main app and keeps a failed payload one more launch', () => {
    expect(blocksOnMainApp()).toBe(false)
    const queue = pushHandoff(EMPTY_HANDOFF, entry('a'))
    expect(handoffAfterFailure(queue).entries.map((e) => e.id)).toEqual(['a'])
  })
})

describe('the one shared refusal check', () => {
  it('trims and refuses an empty payload with a reason', () => {
    expect(trimThenRefuse('  hello  ')).toEqual({
      kind: 'accept',
      text: 'hello',
      reason: null,
      template: null,
    })
    expect(trimThenRefuse('   \n\t ')).toEqual({
      kind: 'refuse',
      text: '',
      reason: 'empty',
      template: 'capture.share.empty',
    })
    expect(trimThenRefuse(null).kind).toBe('refuse')
  })

  it('never cuts an emoji in half', () => {
    const text = 'a'.repeat(SHARE_TEXT_CUT - 1) + '🙂🙂'
    expect(splitsSurrogate(text, SHARE_TEXT_CUT)).toBe(true)
    const cut = cutSafely(text, SHARE_TEXT_CUT)
    expect(cut.truncated).toBe(true)
    expect(cut.text.length).toBe(SHARE_TEXT_CUT - 1)
    expect(cut.text.endsWith('a')).toBe(true)
    expect(text.slice(0, SHARE_TEXT_CUT).endsWith('\ud83d')).toBe(true)
  })

  it('collapses white space before the front cut', () => {
    const front = cardFront('a   b\n\nc')
    expect(front.text).toBe('a b c')
    expect(front.truncated).toBe(false)
    expect(cardFront('', 10)).toEqual({ text: '', truncated: false })
    expect(cutSafely('abcdef', 0)).toEqual({ text: '', truncated: true })
  })

  it('accepts upper case https and refuses a scheme the app cannot open', () => {
    expect(isShareableUrl('HTTPS://a.com')).toBe(true)
    expect(isShareableUrl('http://a.com')).toBe(true)
    expect(isShareableUrl('ftp://a.com')).toBe(false)
    expect(isShareableUrl('chrome://settings')).toBe(false)
    expect(isShareableUrl('javascript:alert(1)')).toBe(false)
    expect(isShareableUrl('file:///etc/passwd')).toBe(false)
    expect(isShareableUrl('')).toBe(false)
  })

  it('omits a blank title and cuts a long one safely', () => {
    expect(requestTitle('   ')).toBeNull()
    expect(requestTitle(null)).toBeNull()
    expect(requestTitle('  A page ')).toBe('A page')
    expect(requestTitle('x'.repeat(400))?.length).toBe(300)
  })

  it('treats a payload over the limit as final', () => {
    expect(tooLarge(11, 10)).toBe(true)
    expect(tooLarge(10, 10)).toBe(false)
    expect(sizeRefusalRetried()).toBe(false)
  })
})

describe('desktop drop and tray capture', () => {
  it('routes a url, text and files', () => {
    expect(routeDrop({ kind: 'url', url: 'https://x.test/a' })).toEqual({
      kind: 'item',
      itemKind: 'link',
      body: 'https://x.test/a',
    })
    expect(routeDrop({ kind: 'text', text: 'a thought' })).toMatchObject({ itemKind: 'text' })
    expect(routeDrop({ kind: 'text', text: 'https://x.test/a' })).toMatchObject({
      itemKind: 'link',
    })
    expect(routeDrop({ kind: 'files', files: ['a.pdf', 'b.pdf'] })).toEqual({
      kind: 'item',
      itemKind: 'file',
      body: 'a.pdf\nb.pdf',
    })
  })

  it('refuses an empty drop and more than twenty files', () => {
    expect(routeDrop({ kind: 'text', text: '  ' })).toEqual({ kind: 'refuse', reason: 'empty' })
    const many = Array.from({ length: DROP_MAX_FILES + 1 }, (_, i) => `f-${i}.pdf`)
    expect(routeDrop({ kind: 'files', files: many })).toEqual({
      kind: 'refuse',
      reason: 'too-many-files',
    })
    expect(routeDrop({ kind: 'files', files: ['  '] })).toEqual({ kind: 'refuse', reason: 'empty' })
  })

  it('holds at most twenty payloads before the page is ready', () => {
    let queue: ReturnType<typeof queueDrop>['queue'] = []
    let dropped = 0
    for (let i = 0; i < DROP_QUEUE_MAX + 2; i += 1) {
      const result = queueDrop(queue, { kind: 'text', text: `t-${i}` }, T0 + i)
      queue = result.queue
      dropped += result.dropped
    }
    expect(queue).toHaveLength(DROP_QUEUE_MAX)
    expect(dropped).toBe(2)
  })

  it('drops a payload older than a minute when the page finally says ready', () => {
    const fresh = queueDrop([], { kind: 'text', text: 'new' }, T0 + DROP_QUEUE_TTL_MS)
    const result = drainDrops(fresh.queue, T0 + DROP_QUEUE_TTL_MS + 1000)
    expect(result.send).toHaveLength(1)
    const stale = queueDrop([], { kind: 'text', text: 'old' }, T0)
    expect(drainDrops(stale.queue, T0 + DROP_QUEUE_TTL_MS + 1)).toEqual({ send: [], dropped: 1 })
  })

  it('takes the clipboard from the tray, text before files', () => {
    expect(trayClipboard('a thought', ['a.pdf'])).toMatchObject({ itemKind: 'text' })
    expect(trayClipboard('', ['a.pdf'])).toMatchObject({ itemKind: 'file', body: 'a.pdf' })
    expect(trayClipboard('', [])).toEqual({ kind: 'refuse', reason: 'empty' })
  })
})

describe('shared text kept as it arrived', () => {
  it('converts line endings and nothing else', () => {
    expect(normaliseSharedText('a\r\nb\rc')).toBe('a\nb\nc')
    expect(normaliseSharedText('  a  ')).toBe('  a  ')
  })

  it('keeps diacritics and tatweel', () => {
    const arabic = 'مُحَمَّد ـــ'
    expect(keepsMarks(arabic)).toBe(true)
    expect(normaliseSharedText(arabic)).toBe(arabic)
    expect(keepsMarks('محمد')).toBe(false)
  })

  it('leaves a trailing url inside the text', () => {
    const result = trailingUrlStays('read this https://x.test/a')
    expect(result.text).toBe('read this https://x.test/a')
    expect(result.extractedUrl).toBeNull()
  })

  it('recognises mixed direction and compares byte for byte', () => {
    expect(mixesDirection('مرحبا hello')).toBe(true)
    expect(mixesDirection('مرحبا')).toBe(false)
    expect(sameSharedText('a\u0640b', 'a\u0640b')).toBe(true)
    expect(sameSharedText('a', 'a ')).toBe(false)
  })
})

describe('share destinations', () => {
  it('takes the last three decks and the last three courses', () => {
    const decks = ['d1', 'd2', 'd3', 'd4'].map((id) => ({ id, name: id, writable: true }))
    const courses = ['c1', 'c2'].map((id) => ({ id, name: id, writable: true }))
    const chips = destinationChips(decks, courses)
    expect(chips.filter((c) => c.kind === 'deck').map((c) => c.id)).toEqual(['d1', 'd2', 'd3'])
    expect(chips.filter((c) => c.kind === 'course').map((c) => c.id)).toEqual(['c1', 'c2'])
  })

  it('shows a read-only deck disabled with the reason', () => {
    const chips = destinationChips([{ id: 'd1', name: 'Shared', writable: false }], [])
    expect(chips[0].writable).toBe(false)
    expect(chips[0].disabledReason).toBe('capture.share.destination.readOnly')
    expect(chipTap(chips[0])).toEqual({
      opens: false,
      template: 'capture.share.destination.readOnly',
    })
  })

  it('creates a note by default and a card only on request', () => {
    expect(destinationEffect('deck', false)).toEqual({ creates: 'note', attached: true })
    expect(destinationEffect('deck', true)).toEqual({ creates: 'card', attached: true })
    expect(destinationEffect('course', false)).toEqual({ creates: 'resource', attached: true })
    expect(destinationEffect('inbox', false)).toEqual({ creates: 'inbox-item', attached: false })
  })

  it('remembers a target only after the same pick twice', () => {
    expect(rememberChoice([], 'Safari', 'd1')).toEqual({ remembered: false, targetId: null })
    expect(rememberChoice([{ sourceApp: 'Safari', targetId: 'd1' }], 'Safari', 'd1')).toEqual({
      remembered: true,
      targetId: 'd1',
    })
    expect(rememberChoice([{ sourceApp: 'Mail', targetId: 'd1' }], 'Safari', 'd1').remembered).toBe(
      false,
    )
  })
})

describe('sheet performance', () => {
  it('holds the 800 ms target', () => {
    expect(withinTarget(SHEET_INTERACTIVE_MS)).toBe(true)
    expect(withinTarget(SHEET_INTERACTIVE_MS + 1)).toBe(false)
    expect(withinTarget(-1)).toBe(false)
  })

  it('initialises no database, no sync and tokens only', () => {
    expect(initialisation()).toEqual({ database: false, sync: false, theme: 'tokens' })
  })

  it('leaves a trace id only past 1.5 seconds', () => {
    expect(slowOpen(SLOW_OPEN_MS)).toEqual({ log: false, template: null })
    expect(slowOpen(SLOW_OPEN_MS + 1)).toEqual({ log: true, template: 'capture.share.slowOpen' })
  })

  it('uses the device language until the account settings load', () => {
    expect(languageSource((k) => k.split('.').pop() ?? k, false, 'ar-EG')).toBe('ar-EG')
    expect(languageSource((k) => k.split('.').pop() ?? k, true, 'ar-EG')).toBe('account')
  })

  it('delivers a payload that arrived during an update', () => {
    expect(duringUpdate('2.0.0', '1.9.0')).toEqual({
      handledBy: '1.9.0',
      deliveredAfterUpdate: true,
    })
    expect(duringUpdate('1.9.0', '1.9.0').deliveredAfterUpdate).toBe(false)
  })
})

describe('share privacy', () => {
  it('counts waiting items without naming them', () => {
    expect(waitingNotification(3)).toEqual({
      template: 'capture.share.waiting',
      count: 3,
      includesTitle: false,
      includesText: false,
    })
    expect(waitingNotification(-2).count).toBe(0)
    expect(waitingNotification(Number.NaN).count).toBe(0)
  })

  it('names only the reason on a failure', () => {
    expect(failedNotification('no-connection')).toEqual({
      template: 'capture.share.failed',
      reason: 'no-connection',
      includesTitle: false,
    })
  })

  it('shows no thumbnail on the lock screen and opens the item on tap', () => {
    expect(lockScreenThumbnail()).toBeNull()
    expect(notificationTap('item-1')).toEqual({ opens: 'inbox', selectedItemId: 'item-1' })
  })

  it('applies the lock screen privacy setting to share notifications', () => {
    expect(privacySettingApplies('share')).toBe(true)
    expect(privacySettingApplies('capture')).toBe(true)
  })
})

describe('share retry budget', () => {
  it('retries at two, eight and thirty seconds then stops', () => {
    expect(nextRetry(0)).toEqual({ kind: 'retry', delayMs: 2000 })
    expect(nextRetry(1)).toEqual({ kind: 'retry', delayMs: 8000 })
    expect(nextRetry(2)).toEqual({ kind: 'retry', delayMs: 30000 })
    expect(nextRetry(SHARE_MAX_ATTEMPTS)).toEqual({ kind: 'stop' })
    expect(SHARE_RETRY_DELAYS_MS).toHaveLength(3)
  })

  it('shows a failed item with its reason after the budget', () => {
    expect(afterFailure(1, 'offline')).toEqual({ state: 'pending', reason: null, attempts: 1 })
    expect(afterFailure(SHARE_MAX_ATTEMPTS, 'offline')).toEqual({
      state: 'failed',
      reason: 'offline',
      attempts: SHARE_MAX_ATTEMPTS,
    })
  })

  it('keeps a failed payload for seven days then notices once', () => {
    expect(keepPayload(T0, T0 + SHARE_FAILED_KEEP_DAYS * DAY)).toEqual({
      keep: true,
      notice: false,
    })
    expect(keepPayload(T0, T0 + SHARE_FAILED_KEEP_DAYS * DAY + 1)).toEqual({
      keep: false,
      notice: true,
    })
  })

  it('allows a manual retry only when nothing was saved', () => {
    expect(shareManualRetry(false)).toEqual({ allowed: true, reason: null })
    expect(shareManualRetry(true)).toEqual({
      allowed: false,
      reason: 'capture.share.retry.alreadySaved',
    })
  })
})

/** The share sheet and everything it decides (spec 17.03 SHR-002..SHR-010). */
import { describe, expect, it } from 'vitest'
import {
  previewLine,
  rememberedChip,
  saveButtonPosition,
  sheetAction,
} from '../src/capture/share-sheet'
import {
  keepsMarks,
  mixesDirection,
  normaliseSharedText,
  sameSharedText,
  trailingUrlStays,
} from '../src/capture/share-text'
import {
  UNSUPPORTED_LOG_MAX,
  cardFront,
  cutSafely,
  isShareableUrl,
  logUnsupported,
  requestTitle,
  splitsSurrogate,
  tooLarge,
  trimThenRefuse,
  unsupportedMessage,
  type UnsupportedLogEntry,
} from '../src/capture/share-refusal'
import {
  chipTap,
  destinationChips,
  destinationEffect,
  rememberChoice,
} from '../src/capture/share-destination'
import {
  EMPTY_HANDOFF,
  HANDOFF_MAX_ITEMS,
  blocksOnMainApp,
  drainHandoff,
  movedReference,
  pushHandoff,
  storeByReference,
  type HandoffEntry,
} from '../src/capture/share-handoff'
import {
  failedNotification,
  lockScreenThumbnail,
  notificationTap,
  privacySettingApplies,
  waitingNotification,
} from '../src/capture/share-privacy'
import {
  SHARE_MAX_ATTEMPTS,
  afterFailure,
  keepPayload,
  nextRetry,
  shareManualRetry,
  sizeRefusalRetried,
} from '../src/capture/share-retry'
import {
  SLOW_OPEN_MS,
  duringUpdate,
  initialisation,
  languageSource,
  slowOpen,
  withinTarget,
} from '../src/capture/share-performance'
import type { ShareItem } from '../src/capture/share-payload'

const link: ShareItem = {
  kind: 'link',
  body: 'https://example.com/a?b=1',
  title: 'A page',
  mimeType: null,
  fileName: null,
  byteSize: null,
  thumbnailRef: null,
  sourceApp: 'Safari',
}

function entry(id: string, byteSize: number): HandoffEntry {
  return { id, byteSize, byReference: false, tempFileRef: null, savedAt: 1 }
}

describe('the sheet itself (SHR-002)', () => {
  it('saves and dismisses on save, keeps the payload while a destination is chosen', () => {
    expect(sheetAction('save')).toEqual({
      kind: 'save-to-inbox',
      keepsPayload: false,
      dismisses: true,
    })
    const picker = sheetAction('choose-destination')
    expect(picker.kind).toBe('open-picker')
    expect(picker.keepsPayload).toBe(true)
    expect(picker.dismisses).toBe(false)
    expect(sheetAction('dismiss').kind).toBe('dismiss')
  })

  it('offers a remembered destination but never applies it on its own', () => {
    expect(rememberedChip(null, null).offered).toBe(false)
    const offered = rememberedChip('deck:7', null)
    expect(offered.offered).toBe(true)
    expect(offered.applied).toBe(false)
    expect(rememberedChip('deck:7', 'deck:7').offered).toBe(false)
  })

  it('raises the save button by exactly the covered amount', () => {
    expect(saveButtonPosition(600, 500, 0)).toEqual({ covered: false, raisedBy: 0 })
    expect(saveButtonPosition(600, 620, 200)).toEqual({ covered: true, raisedBy: 232 })
  })

  it('describes the item in one line without the scheme', () => {
    expect(previewLine(link)).toEqual({ kind: 'link', detail: 'example.com/a?b=1' })
  })
})

describe('shared text is kept as it arrived (SHR-006)', () => {
  it('normalises line endings and nothing else', () => {
    expect(normaliseSharedText('a\r\nb\rc')).toBe('a\nb\nc')
    expect(normaliseSharedText('  two  spaces  ')).toBe('  two  spaces  ')
  })

  it('keeps diacritics and tatweel, and notices mixed direction', () => {
    expect(keepsMarks('مَرْحَبًا')).toBe(true)
    expect(keepsMarks('hello')).toBe(false)
    expect(mixesDirection('مرحبا hello')).toBe(true)
    expect(mixesDirection('hello')).toBe(false)
  })

  it('leaves a trailing url inside the text', () => {
    const kept = trailingUrlStays('read this https://example.com/a')
    expect(kept.extractedUrl).toBeNull()
    expect(kept.text).toBe('read this https://example.com/a')
  })

  it('compares byte for byte', () => {
    expect(sameSharedText('a\u0640b', 'a\u0640b')).toBe(true)
    expect(sameSharedText('a', 'a ')).toBe(false)
  })
})

describe('one refusal path for every capture (SHR-004)', () => {
  it('refuses white space with a reason instead of staying silent', () => {
    const empty = trimThenRefuse('   ')
    expect(empty.kind).toBe('refuse')
    expect(empty.reason).toBe('empty')
    expect(empty.template).toBe('capture.share.empty')
    expect(trimThenRefuse(' hello ').kind).toBe('accept')
  })

  it('never cuts a surrogate pair in half', () => {
    const emoji = 'a\u{1F600}b'
    expect(splitsSurrogate(emoji, 2)).toBe(true)
    expect(cutSafely(emoji, 2)).toEqual({ text: 'a', truncated: true })
    expect(cutSafely('abc', 5)).toEqual({ text: 'abc', truncated: false })
  })

  it('collapses white space for a card front and caps it', () => {
    expect(cardFront('a\n\n b   c')).toEqual({ text: 'a b c', truncated: false })
    expect(cardFront('x'.repeat(1200)).truncated).toBe(true)
  })

  it('accepts http and https only', () => {
    expect(isShareableUrl('HTTPS://example.com')).toBe(true)
    expect(isShareableUrl('ftp://example.com')).toBe(false)
    expect(isShareableUrl('javascript:alert(1)')).toBe(false)
    expect(isShareableUrl('')).toBe(false)
  })

  it('names the size limit and treats it as final', () => {
    expect(tooLarge(26 * 1024 * 1024, 25 * 1024 * 1024)).toBe(true)
    expect(sizeRefusalRetried()).toBe(false)
    expect(requestTitle('   ')).toBeNull()
    expect(requestTitle('x'.repeat(400))?.length).toBe(300)
  })
})

describe('a share the app cannot take still says what it takes (SHR-004)', () => {
  it('names the kind and offers the text when there is some', () => {
    const image = unsupportedMessage('image', 'a caption')
    expect(image.receivedKind).toBe('image')
    expect(image.supported).toEqual(['text', 'a web address', 'a note'])
    expect(image.saveAsText).toBe(true)
    expect(unsupportedMessage('image', '   ').saveAsText).toBe(false)
    expect(unsupportedMessage('contact', undefined).saveAsText).toBe(false)
  })

  it('logs the kind, the app and a time, never the payload, and at most 50', () => {
    let log: UnsupportedLogEntry[] = []
    for (let at = 0; at < 60; at += 1) {
      log = logUnsupported(log, { kind: 'file', appId: 'app.x', at })
    }
    expect(log).toHaveLength(UNSUPPORTED_LOG_MAX)
    expect(log[0]).toEqual({ kind: 'file', appId: 'app.x', at: 10 })
    expect(Object.keys(log[0]!)).toEqual(['kind', 'appId', 'at'])
  })
})

describe('where a share can go (SHR-007)', () => {
  const decks = [1, 2, 3, 4].map((n) => ({ id: `d${n}`, name: `Deck ${n}`, writable: n !== 2 }))
  const courses = [{ id: 'c1', name: 'Biology', writable: true }]

  it('offers the last three decks and the last three courses', () => {
    const chips = destinationChips(decks, courses)
    expect(chips.filter((chip) => chip.kind === 'deck')).toHaveLength(3)
    expect(chips.filter((chip) => chip.kind === 'course')).toHaveLength(1)
  })

  it('shows a read-only deck disabled with its reason', () => {
    const readOnly = destinationChips(decks, []).find((chip) => chip.id === 'd2')
    expect(readOnly?.writable).toBe(false)
    expect(readOnly?.disabledReason).toBe('capture.share.destination.readOnly')
    expect(chipTap(readOnly!).opens).toBe(false)
    expect(chipTap(readOnly!).template).toBe('capture.share.destination.readOnly')
  })

  it('creates a note in a deck unless a card was asked for', () => {
    expect(destinationEffect('deck', false)).toEqual({ creates: 'note', attached: true })
    expect(destinationEffect('deck', true)).toEqual({ creates: 'card', attached: true })
    expect(destinationEffect('course', false).creates).toBe('resource')
    expect(destinationEffect('inbox', false).creates).toBe('inbox-item')
  })

  it('remembers a target only after it has been picked before', () => {
    expect(rememberChoice([], 'Safari', 'd1').remembered).toBe(false)
    expect(
      rememberChoice([{ sourceApp: 'Safari', targetId: 'd1' }], 'Safari', 'd1').remembered,
    ).toBe(true)
    expect(
      rememberChoice([{ sourceApp: 'Chrome', targetId: 'd1' }], 'Safari', 'd1').remembered,
    ).toBe(false)
  })
})

describe('a share that arrives while the app is closed (SHR-003)', () => {
  it('keeps ten entries and counts what it dropped', () => {
    let queue = EMPTY_HANDOFF
    for (let i = 0; i < HANDOFF_MAX_ITEMS + 2; i += 1) queue = pushHandoff(queue, entry(`e${i}`, 1))
    expect(queue.entries).toHaveLength(HANDOFF_MAX_ITEMS)
    expect(queue.dropped).toBe(2)
    expect(queue.entries[0]?.id).toBe('e2')
  })

  it('drops the oldest until the byte cap holds', () => {
    const big = 12 * 1024 * 1024
    let queue = pushHandoff(EMPTY_HANDOFF, entry('a', big))
    queue = pushHandoff(queue, entry('b', big))
    expect(queue.entries.map((item) => item.id)).toEqual(['b'])
    expect(queue.dropped).toBe(1)
  })

  it('drains in one step and never waits for the main app', () => {
    const queue = pushHandoff(EMPTY_HANDOFF, entry('a', 1))
    const drained = drainHandoff(queue)
    expect(drained.deliver).toHaveLength(1)
    expect(drained.cleared).toBe(true)
    expect(blocksOnMainApp()).toBe(false)
  })

  it('saves a payload larger than the container by reference and moves it on launch', () => {
    expect(storeByReference(21 * 1024 * 1024)).toBe(true)
    expect(storeByReference(1024)).toBe(false)
    const byRef: HandoffEntry = {
      id: 'x',
      byteSize: 21 * 1024 * 1024,
      byReference: true,
      tempFileRef: '/tmp/shared/photo.png',
      savedAt: 1,
    }
    expect(movedReference(byRef, 'app-storage/')).toBe('app-storage/shared/photo.png')
    expect(movedReference({ ...byRef, byReference: false }, 'app-storage')).toBeNull()
  })
})

describe('what a notification may say (SHR-009)', () => {
  it('carries a count and no content', () => {
    const waiting = waitingNotification(3)
    expect(waiting.count).toBe(3)
    expect(waiting.includesTitle).toBe(false)
    expect(waiting.includesText).toBe(false)
    expect(waitingNotification(-4).count).toBe(0)
  })

  it('names the reason of a failure and shows no thumbnail', () => {
    expect(failedNotification('offline').includesTitle).toBe(false)
    expect(lockScreenThumbnail()).toBeNull()
    expect(notificationTap('abc')).toEqual({ opens: 'inbox', selectedItemId: 'abc' })
    expect(privacySettingApplies('share')).toBe(true)
  })
})

describe('share recovery (SHR-010)', () => {
  it('retries at 2, 8 and 30 seconds and then stops', () => {
    expect(nextRetry(0)).toEqual({ kind: 'retry', delayMs: 2000 })
    expect(nextRetry(2)).toEqual({ kind: 'retry', delayMs: 30000 })
    expect(nextRetry(SHARE_MAX_ATTEMPTS)).toEqual({ kind: 'stop' })
    expect(afterFailure(3, 'offline')).toMatchObject({ state: 'failed', reason: 'offline' })
    expect(afterFailure(1, 'offline').state).toBe('pending')
  })

  it('keeps the payload for seven days and then says so once', () => {
    const day = 24 * 60 * 60 * 1000
    expect(keepPayload(0, 6 * day)).toEqual({ keep: true, notice: false })
    expect(keepPayload(0, 8 * day)).toEqual({ keep: false, notice: true })
  })

  it('never retries an item that already saved', () => {
    expect(shareManualRetry(true)).toEqual({
      allowed: false,
      reason: 'capture.share.retry.alreadySaved',
    })
    expect(shareManualRetry(false).allowed).toBe(true)
  })
})

describe('the sheet is measured (SHR-008)', () => {
  it('holds the 800 ms target and leaves a trace past 1.5 s', () => {
    expect(withinTarget(800)).toBe(true)
    expect(withinTarget(801)).toBe(false)
    expect(slowOpen(SLOW_OPEN_MS).log).toBe(false)
    expect(slowOpen(SLOW_OPEN_MS + 1).log).toBe(true)
  })

  it('starts no database and no sync engine, and takes the language from the device', () => {
    expect(initialisation()).toEqual({ database: false, sync: false, theme: 'tokens' })
    expect(languageSource((k) => k.split('.').pop() ?? k, false, 'ar')).toBe('ar')
    expect(languageSource((k) => k.split('.').pop() ?? k, true, 'ar')).toBe('account')
  })

  it('delivers a share that arrived during an update after the update', () => {
    expect(duringUpdate('2', '1')).toEqual({ handledBy: '1', deliveredAfterUpdate: true })
    expect(duringUpdate('1', '1').deliveredAfterUpdate).toBe(false)
  })
})

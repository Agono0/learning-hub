import { describe, expect, it } from 'vitest'
import {
  CAPTURE_POLICY,
  DEDUPE_WINDOW_MS,
  DIAGNOSTIC_HISTORY,
  FAILED_KEEP_MS,
  QUEUE_MAX_BYTES,
  QUEUE_MAX_ITEMS,
  QUEUE_POISON_ATTEMPTS,
  SELF_TEST_DESTINATION,
  STATE_KEYS,
  TEMP_CLEANUP_MS,
  acceptsSurface,
  afterDenial,
  blockedSender,
  burst,
  capsSource,
  clipboardRead,
  confirmWrite,
  consentPrompt,
  contentHash,
  decodeQr,
  dedupe,
  diagnosticRow,
  exportMetadata,
  failedItem,
  failureLine,
  forgetPairing,
  guestDestinations,
  guestDraft,
  imageHash,
  keptTime,
  kioskFeatures,
  mailProvenance,
  maskToken,
  mergedSurfaces,
  nextItem,
  normalizeLink,
  normalizeText,
  opensAutomatically,
  pickerTypes,
  policyFor,
  privacyPage,
  provenanceWritableAt,
  queueAccept,
  queueCounts,
  queueStorage,
  recentAttempts,
  recordDurableFailure,
  recordingAllowed,
  rejectionMessage,
  reportAbuse,
  reportText,
  revokedOnUse,
  runPipeline,
  safeFileName,
  scanProvenance,
  seenInput,
  shownIn,
  selfTestPlan,
  sessionCapture,
  shareAuth,
  sharedDeviceNotice,
  sourceApp,
  storedKeys,
  tempFilesToDelete,
  timingLog,
  typeAccepted,
  unblock,
  unpreviewableQr,
  type CaptureInput,
  type QueueItem,
} from '../src/capture'

const T0 = 1_700_000_000_000

const input: CaptureInput = {
  id: 'in-1',
  kind: 'text',
  payload: 'hello',
  source: 'quick',
  destination: null,
  capturedAt: T0,
}

describe('the shared pipeline', () => {
  it('runs the stages in order and reports timings', () => {
    const result = runPipeline(input, [
      { name: 'normalize', run: () => ({ ok: true, itemId: 'i1' }), ms: 3 },
      { name: 'store', run: () => ({ ok: true, itemId: 'i1' }), ms: 7 },
    ])
    expect(result.kind).toBe('stored')
    expect(result.timings.map((t) => t.stage)).toEqual(['normalize', 'store'])
  })

  it('stops at a failing stage and leaves no partial item', () => {
    const result = runPipeline(input, [
      { name: 'normalize', run: () => ({ ok: true, itemId: 'i1' }), ms: 1 },
      { name: 'store', run: () => ({ ok: false, code: 'storage-full' }), ms: 2 },
    ])
    expect(result).toMatchObject({ kind: 'failed', stage: 'store', code: 'storage-full' })
    expect(result.kind === 'failed' && result.partialItem).toBeNull()
  })

  it('is idempotent for a repeated input id', () => {
    const first = seenInput([], 'in-1')
    expect(first.repeat).toBe(false)
    expect(seenInput(first.seen, 'in-1').repeat).toBe(true)
  })

  it('accepts only known surfaces and logs no content', () => {
    expect(acceptsSurface('clipper')).toBe(true)
    expect(acceptsSurface('somewhere-else')).toBe(false)
    expect(timingLog([{ stage: 'store', ms: 4 }])).toEqual({ line: 'store=4ms', content: null })
  })
})

describe('payload normalization', () => {
  it('trims the end and converts line endings only', () => {
    expect(normalizeText('a\r\nb  \n')).toBe('a\nb')
    expect(normalizeText('  a  ')).toBe('  a')
  })

  it('keeps a fragment unless it is #top or an app root', () => {
    expect(normalizeLink('https://x.test/a#part', false)).toBe('https://x.test/a#part')
    expect(normalizeLink('https://x.test/a#top', false)).toBe('https://x.test/a')
    expect(normalizeLink('https://x.test/a#part', true)).toBe('https://x.test/a')
  })

  it('hashes the same bytes to the same image id', () => {
    expect(imageHash([1, 2, 3])).toBe(imageHash([1, 2, 3]))
    expect(imageHash([1, 2, 3])).not.toBe(imageHash([3, 2, 1]))
  })

  it('hashes the same normalized text to the same key and different text to a different one', () => {
    expect(contentHash('the same words')).toBe(contentHash('the same words'))
    expect(contentHash('the same words')).not.toBe(contentHash('other words'))
    // A text hash and an image hash can never be mistaken for each other.
    expect(contentHash('a').startsWith('txt-')).toBe(true)
    expect(imageHash([97]).startsWith('img-')).toBe(true)
  })

  it('keeps an extension and drops path characters', () => {
    expect(safeFileName('a/b:c.PDF')).toEqual({ name: 'a_b_c.PDF', extension: '.pdf' })
    expect(safeFileName('notes')).toEqual({ name: 'notes', extension: '' })
  })
})

describe('dedupe', () => {
  const record = (over: Partial<{ id: string; edited: boolean; createdAt: number }> = {}) => ({
    id: over.id ?? 'i1',
    hash: 'h1',
    kind: 'link',
    surfaces: ['clipper'],
    tags: ['a'],
    createdAt: over.createdAt ?? T0,
    edited: over.edited ?? false,
  })

  it('merges a duplicate inside the window', () => {
    const decision = dedupe(
      { hash: 'h1', kind: 'link', surface: 'share', tags: ['b'], createdAt: T0 + 1000 },
      [record()],
    )
    expect(decision).toEqual({
      kind: 'merge',
      intoId: 'i1',
      surfaces: ['clipper', 'share'],
      tags: ['a', 'b'],
    })
  })

  it('asks after the window and never merges an edited item', () => {
    expect(
      dedupe(
        {
          hash: 'h1',
          kind: 'link',
          surface: 'share',
          tags: [],
          createdAt: T0 + DEDUPE_WINDOW_MS + 1,
        },
        [record()],
      ).kind,
    ).toBe('ask')
    expect(
      dedupe({ hash: 'h1', kind: 'link', surface: 'share', tags: [], createdAt: T0 + 1 }, [
        record({ edited: true }),
      ]).kind,
    ).toBe('ask')
  })

  it('is new when nothing matches and lists both surfaces when merged', () => {
    expect(
      dedupe({ hash: 'h2', kind: 'link', surface: 'share', tags: [], createdAt: T0 }, [record()])
        .kind,
    ).toBe('new')
    expect(mergedSurfaces(record()).count).toBe(1)
  })
})

describe('queue durability', () => {
  const item = (id: string, over: Partial<QueueItem> = {}): QueueItem => ({
    id,
    capturedAt: T0,
    needsNetwork: true,
    attempts: 0,
    state: 'pending',
    reason: null,
    ...over,
  })

  it('keeps the queue in the database and prefers the item that needs no network', () => {
    expect(queueStorage()).toEqual({ durable: true, inMemory: false })
    const items = [
      item('net', { capturedAt: T0 }),
      item('local', { capturedAt: T0 + 1, needsNetwork: false }),
    ]
    expect(nextItem(items)?.id).toBe('local')
    expect(nextItem([])).toBeNull()
  })

  it('parks a poison item at five attempts and keeps the queue moving', () => {
    let current = item('a')
    for (let i = 0; i < QUEUE_POISON_ATTEMPTS - 1; i += 1) {
      current = recordDurableFailure(current, 'offline').item
    }
    const final = recordDurableFailure(current, 'offline')
    expect(final.parked).toBe(true)
    expect(final.item.state).toBe('parked')
    expect(final.item.reason).toBe('offline')
  })

  it('keeps the capture time and counts by state', () => {
    expect(keptTime(item('a'))).toEqual({ capturedAt: T0, processingTime: null })
    expect(queueCounts([item('a'), item('b', { state: 'parked' })])).toEqual({
      pending: 1,
      sending: 0,
      parked: 1,
      done: 0,
    })
  })
})

describe('provenance', () => {
  it('is written once and read after', () => {
    expect(provenanceWritableAt(false)).toBe(true)
    expect(provenanceWritableAt(true)).toBe(false)
  })

  it('names the app or says unknown', () => {
    expect(sourceApp('Safari')).toEqual({ sourceApp: 'Safari', known: true })
    expect(sourceApp(null).known).toBe(false)
  })

  it('keeps the sender and never the raw headers', () => {
    expect(mailProvenance('a@x', { from: 'a@x', subject: 'hi' })).toEqual({
      senderAddress: 'a@x',
      rawHeaders: null,
      headerCount: 2,
    })
  })

  it('stays out of the body and into the export metadata', () => {
    const provenance = { surface: 'mail', sourceApp: 'Mail', senderAddress: 'a@x', capturedAt: T0 }
    expect(shownIn('hello', provenance).body).toBe('hello')
    expect(shownIn('hello', provenance).properties.surface).toBe('mail')
  })

  it('writes provenance into the export metadata', () => {
    const provenance = { surface: 'mail', sourceApp: 'Mail', senderAddress: 'a@x', capturedAt: T0 }
    expect(exportMetadata(provenance).metadata.sender).toBe('a@x')
  })
})

describe('privacy at rest', () => {
  it('stores three keys and no capture text', () => {
    expect(storedKeys()).toEqual(['pairingToken', 'loopbackPort', 'lastKnownLock'])
    expect(STATE_KEYS).not.toContain('captureText')
  })

  it('refuses a queue item past either cap', () => {
    expect(queueAccept([], 10).accept).toBe(true)
    const full = Array.from({ length: QUEUE_MAX_ITEMS }, () => ({ byteSize: 1 }))
    expect(queueAccept(full, 1)).toEqual({ accept: false, reason: 'queue-full' })
    expect(queueAccept([{ byteSize: QUEUE_MAX_BYTES }], 1).accept).toBe(false)
  })

  it('deletes the body in the confirming write and keeps a failure for a day', () => {
    expect(confirmWrite()).toEqual({ deletesBody: true, sameWrite: true })
    expect(failedItem(T0, T0 + FAILED_KEEP_MS).keep).toBe(true)
    expect(failedItem(T0, T0 + FAILED_KEEP_MS + 1)).toEqual({
      keep: false,
      note: 'capture.privacy.notSaved',
    })
  })

  it('cleans temp files older than a minute and masks the token', () => {
    expect(
      tempFilesToDelete(
        [
          { path: 'old', writtenAt: T0 },
          { path: 'new', writtenAt: T0 + TEMP_CLEANUP_MS },
        ],
        T0 + TEMP_CLEANUP_MS + 1,
      ),
    ).toEqual(['old'])
    expect(maskToken('abcdefgh').full).toBe(false)
    expect(maskToken('abcdefgh').shown).not.toContain('defgh')
  })

  it('lists what stays, what leaves and the two actions', () => {
    const page = privacyPage()
    expect(page.actions).toEqual(['forget-pairing', 'clear-queue'])
    expect(page.keptOnDevice.length).toBeGreaterThan(0)
    expect(forgetPairing().removed).toEqual(['pairingToken'])
  })
})

describe('shared device', () => {
  it('marks guest items and removes them on sign out', () => {
    expect(sessionCapture('guest')).toMatchObject({
      allowed: true,
      marked: 'guest',
      removedOnSignOut: true,
    })
    expect(sessionCapture('account').marked).toBeNull()
    expect(sessionCapture('kiosk').allowed).toBe(false)
  })

  it('turns off the clipper and the address in kiosk and hides outside destinations for a guest', () => {
    expect(kioskFeatures()).toEqual({ clipperInstall: false, captureAddress: false })
    const destinations = guestDestinations([
      { id: 'session', inSession: true },
      { id: 'library', inSession: false },
    ])
    expect(destinations.offered).toEqual(['session'])
    expect(destinations.hidden).toEqual(['library'])
  })

  it('keeps no guest draft and states the rules on sign in', () => {
    expect(guestDraft('guest').keepsDraft).toBe(false)
    expect(guestDraft('account').keepsDraft).toBe(true)
    expect(sharedDeviceNotice().lines).toHaveLength(2)
  })
})

describe('consent', () => {
  it('names the feature and what it records', () => {
    expect(consentPrompt('microphone').records).toContain('voice note')
    expect(consentPrompt('camera').template).toBe('capture.consent.camera')
  })

  it('disables one kind after a denial', () => {
    const result = afterDenial('camera', ['microphone', 'camera'])
    expect(result.disabled).toEqual(['camera'])
    expect(result.enabled).toEqual(['microphone'])
  })

  it('reads the clipboard only on paste and records only after a press', () => {
    expect(clipboardRead(false)).toEqual({ read: false, background: false })
    expect(clipboardRead(true).read).toBe(true)
    expect(recordingAllowed(false)).toBe(false)
    expect(recordingAllowed(true)).toBe(true)
  })

  it('notices a revoked permission on the next use', () => {
    expect(revokedOnUse(false, true)).toEqual({ revoked: true, updateState: true })
    expect(revokedOnUse(true, true)).toEqual({ revoked: false, updateState: false })
  })
})

describe('abuse', () => {
  it('bounces a blocked sender and refuses an unauthenticated share', () => {
    expect(blockedSender('a@x', ['a@x'])).toEqual({ kind: 'bounce', stored: false })
    expect(shareAuth(false)).toEqual({ kind: 'unauthorized', status: 401, detail: null })
    expect(shareAuth(true).kind).toBe('accept')
  })

  it('returns a retry time on a burst', () => {
    expect(burst(5, 5)).toEqual({ kind: 'retry', retryAfterMs: 60000 })
    expect(burst(4, 5).kind).toBe('accept')
  })

  it('reports repeated abuse and lets a block entry go', () => {
    const events = [
      { at: T0, kind: 'burst' as const },
      { at: T0, kind: 'burst' as const },
      { at: T0, kind: 'blocked-sender' as const },
    ]
    expect(reportAbuse(events)).toMatchObject({ reported: true, count: 3 })
    expect(unblock('a@x', ['a@x', 'b@x'])).toEqual({ block: ['b@x'], removed: true })
  })
})

describe('diagnostics', () => {
  const attempt = (id: string, code: string | null = null) => ({
    id,
    kind: 'text',
    byteSize: 12,
    timings: [{ stage: 'store', ms: 4 }],
    code,
  })

  it('shows no content, only kind, size, timing and code', () => {
    expect(diagnosticRow(attempt('a'))).toEqual({
      kind: 'text',
      byteSize: 12,
      ms: 4,
      code: null,
      content: null,
    })
  })

  it('keeps the newest twenty attempts', () => {
    const many = Array.from({ length: DIAGNOSTIC_HISTORY + 5 }, (_, i) => attempt(`a-${i}`))
    expect(recentAttempts(many)).toHaveLength(DIAGNOSTIC_HISTORY)
  })

  it('writes the self test into a hidden destination and cleans up', () => {
    expect(selfTestPlan(['text'])).toEqual({
      destination: SELF_TEST_DESTINATION,
      creates: ['text'],
      cleanup: true,
      hidden: true,
    })
  })

  it('names the stage and the code and uploads nothing', () => {
    expect(failureLine('store', 'E42', 'stack')).toEqual({ line: 'store:E42', stack: null })
    expect(reportText([attempt('a', 'E42')])).toEqual({ text: 'text 12B 4ms E42', uploaded: false })
  })
})

describe('qr and printed pages', () => {
  it('shows the decoded url before saving and opens nothing', () => {
    expect(decodeQr('https://x.test/a')).toEqual({
      payload: { kind: 'url', url: 'https://x.test/a' },
      previewShown: true,
      opensAutomatically: false,
    })
    expect(opensAutomatically()).toBe(false)
  })

  it('saves a non url payload as text with its type', () => {
    expect(decodeQr('hello@x.test').payload).toEqual({
      kind: 'text',
      text: 'hello@x.test',
      payloadType: 'email',
    })
    expect(decodeQr('+20 111 222').payload).toMatchObject({ payloadType: 'phone' })
  })

  it('marks a scan as a printed page and saves only the link for an unpreviewable file', () => {
    expect(scanProvenance()).toEqual({ surface: 'scan', fromBrowser: false, fromPrintedPage: true })
    expect(unpreviewableQr('https://x.test/a.pdf', false)).toEqual({
      savesLink: true,
      savesFile: false,
    })
  })
})

describe('the policy table', () => {
  it('has a row per kind with a cap and a preview flag', () => {
    expect(CAPTURE_POLICY).toHaveLength(6)
    expect(policyFor('image')?.perItemBytes).toBeGreaterThan(0)
    expect(policyFor('nope')).toBeNull()
  })

  it('lists only the types the table allows', () => {
    expect(pickerTypes('image')).toContain('image/png')
    expect(pickerTypes('image')).not.toContain('video/mp4')
    expect(typeAccepted('voice', 'audio/ogg')).toBe(true)
    expect(typeAccepted('text', 'image/png')).toBe(false)
  })

  it('builds the rejection message from the table', () => {
    const row = policyFor('image')
    expect(rejectionMessage('image', (row?.perItemBytes ?? 0) + 1)).toEqual({
      template: 'capture.policy.tooLarge',
      capBytes: row?.perItemBytes,
      over: true,
    })
    expect(rejectionMessage('nope', 1)).toBeNull()
  })

  it('is the only place the caps live', () => {
    expect(capsSource().otherModulesHoldCaps).toBe(false)
  })
})

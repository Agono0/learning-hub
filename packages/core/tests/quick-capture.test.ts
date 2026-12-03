import { describe, expect, it } from 'vitest'
import {
  ARCHIVE_REVERSIBLE_DAYS,
  BATCH_MAX_ITEMS,
  BURST_LIMIT_PER_MINUTE,
  CAPTURE_FILE_MAX_BYTES,
  DAILY_LIMIT_PER_ACCOUNT,
  DAILY_WARNING_AT,
  DRAFT_MAX_AGE_MS,
  DRAFT_WRITE_INTERVAL_MS,
  ENRICH_MAX_RETRIES,
  LOW_STORAGE_FREE_BYTES,
  INBOX_MERGE_UNDO_MS,
  OLDER_THAN_DAYS,
  OPEN_BUDGET_MS,
  SELECTION_MAX_CHARS,
  TOAST_MS,
  TOAST_UNDO_MS,
  TRIAGE_KEYS,
  VOICE_MAX_MS,
  accountDailyCount,
  afterEnrichmentFailure,
  afterLocalWrite,
  applyEnrichment,
  archiveUndoable,
  autoDeletes,
  batchAction,
  captureFromOmnibox,
  captureLimit,
  captureMode,
  captureSelection,
  cloudDefault,
  detectCaptureType,
  digestSentence,
  discardsText,
  emptyBox,
  fieldDirection,
  fileRefusalMessage,
  firstStrongDirection,
  inboxDigest,
  inboxList,
  isolateUrls,
  lockScreenRefusal,
  newerDraft,
  nextEnrichment,
  opensWithinBudget,
  overrideKind,
  overriddenDirection,
  pendingLine,
  quickAction,
  recordingStarts,
  removesEditedBlocks,
  recordingState,
  rendersInboxWhileLocked,
  replaceNeedsConfirm,
  restoreDecision,
  restoredLine,
  runsOf,
  shortcutAccepted,
  shouldWriteDraft,
  showsSpinner,
  storedText,
  taskConversion,
  toastLine,
  toastUndo,
  transcriptLabel,
  transcriptionFailure,
  triageAction,
  trimMessage,
  undoPlan,
  voicePlan,
  waitMessage,
  zeroState,
  type CaptureUndoAction,
  type InboxItem,
} from '../src/capture'

const DAY = 24 * 60 * 60 * 1000
const T0 = 1_700_000_000_000

const item = (id: string, overrides: Partial<InboxItem> = {}): InboxItem => ({
  id,
  kind: 'text',
  state: 'new',
  createdAt: T0,
  ...overrides,
})

describe('quick capture box', () => {
  it('opens inside the platform budget', () => {
    expect(opensWithinBudget('desktop', OPEN_BUDGET_MS.desktop)).toBe(true)
    expect(opensWithinBudget('desktop', OPEN_BUDGET_MS.desktop + 1)).toBe(false)
    expect(opensWithinBudget('phone', OPEN_BUDGET_MS.phone)).toBe(true)
    expect(OPEN_BUDGET_MS.desktop).toBeLessThan(OPEN_BUDGET_MS.phone)
  })

  it('saves locally first and never blocks on the network', () => {
    const box = { ...emptyBox, text: 'a thought' }
    expect(quickAction(box, 'save')).toEqual({ kind: 'save-local-first', text: 'a thought' })
    expect(showsSpinner('editing')).toBe(false)
    expect(showsSpinner('saved')).toBe(false)
  })

  it('keeps the text as a draft on escape and saves nothing for an empty box', () => {
    expect(quickAction({ ...emptyBox, text: 'keep me' }, 'escape')).toEqual({
      kind: 'close-and-keep-draft',
      draft: 'keep me',
    })
    expect(quickAction({ ...emptyBox, text: '   ' }, 'escape')).toBeNull()
    expect(quickAction(emptyBox, 'save')).toBeNull()
  })

  it('keeps the text and the reason when the local write fails', () => {
    const failed = afterLocalWrite({ ...emptyBox, text: 'x' }, false, 'storage-full')
    expect(failed.state).toBe('failed')
    expect(failed.reason).toBe('storage-full')
    expect(failed.text).toBe('x')
    expect(quickAction(failed, 'save')).toEqual({ kind: 'refuse', reason: 'storage-full' })
    expect(afterLocalWrite({ ...emptyBox, text: 'x' }, true)).toMatchObject({
      state: 'saved',
      draft: null,
    })
  })

  it('reports a shortcut conflict instead of taking the key', () => {
    expect(shortcutAccepted(['Ctrl+K'], 'Ctrl+Shift+L')).toEqual({
      accepted: true,
      conflict: null,
    })
    expect(shortcutAccepted(['ctrl+k'], 'Ctrl+K')).toEqual({ accepted: false, conflict: 'ctrl+k' })
  })
})

describe('type detection', () => {
  it('makes a pasted url a link and keeps a url inside text as text', () => {
    expect(
      detectCaptureType({
        text: 'https://x.test/a',
        hasImage: false,
        fileBytes: null,
        recordingStarted: false,
      }).kind,
    ).toBe('link')
    expect(
      detectCaptureType({
        text: 'see https://x.test/a for more',
        hasImage: false,
        fileBytes: null,
        recordingStarted: false,
      }).kind,
    ).toBe('text')
  })

  it('detects an image, a file and a recording', () => {
    expect(
      detectCaptureType({ text: '', hasImage: true, fileBytes: null, recordingStarted: false })
        .kind,
    ).toBe('image')
    expect(
      detectCaptureType({ text: '', hasImage: false, fileBytes: 10, recordingStarted: false }).kind,
    ).toBe('file')
    expect(
      detectCaptureType({ text: '', hasImage: false, fileBytes: null, recordingStarted: true })
        .kind,
    ).toBe('voice')
  })

  it('refuses a file over the limit and names the limit', () => {
    const detection = detectCaptureType({
      text: '',
      hasImage: false,
      fileBytes: CAPTURE_FILE_MAX_BYTES + 1,
      recordingStarted: false,
    })
    expect(detection.refusal).toEqual({ limitBytes: CAPTURE_FILE_MAX_BYTES })
    expect(fileRefusalMessage(CAPTURE_FILE_MAX_BYTES)).toEqual({
      template: 'capture.detect.fileTooLarge',
      limitBytes: CAPTURE_FILE_MAX_BYTES,
    })
  })

  it('makes no network call and lets the person override the type', () => {
    const detection = detectCaptureType({
      text: 'plain',
      hasImage: false,
      fileBytes: null,
      recordingStarted: false,
    })
    expect(detection.usedNetwork).toBe(false)
    expect(overrideKind(detection, 'link')).toEqual({ kind: 'link', overridden: true })
    expect(overrideKind(detection, 'text')).toEqual({ kind: 'text', overridden: false })
  })

  it('never starts a recording by itself', () => {
    expect(recordingStarts(false)).toBe(false)
    expect(recordingStarts(true)).toBe(true)
  })
})

describe('inbox triage', () => {
  it('maps each key to one action and keeps undo on destructive ones', () => {
    expect(triageAction('J')).toEqual({ kind: 'move', delta: 1 })
    expect(triageAction(TRIAGE_KEYS.previous)).toEqual({ kind: 'move', delta: -1 })
    expect(triageAction('Enter')).toEqual({ kind: 'open' })
    expect(triageAction('e')).toEqual({ kind: 'archive', undo: true })
    expect(triageAction('Delete')).toEqual({ kind: 'delete', undo: true })
    expect(triageAction('x')).toEqual({ kind: 'none' })
  })

  it('lists untriaged items newest first with a kind filter', () => {
    const items = [
      item('a', { createdAt: T0 }),
      item('b', { createdAt: T0 + 10 }),
      item('c', { kind: 'link', createdAt: T0 + 20 }),
      item('d', { state: 'archived', createdAt: T0 + 30 }),
    ]
    expect(inboxList(items, null).map((i) => i.id)).toEqual(['c', 'b', 'a'])
    expect(inboxList(items, 'text').map((i) => i.id)).toEqual(['b', 'a'])
  })

  it('asks for a due date only when wanted', () => {
    expect(taskConversion(item('a'), false).dueDateAsked).toBe(false)
    expect(taskConversion(item('a'), true).dueDateAsked).toBe(true)
  })

  it('bounds a batch at 100 and reports the rest', () => {
    const ids = Array.from({ length: BATCH_MAX_ITEMS + 5 }, (_, i) => `i-${i}`)
    const result = batchAction(ids)
    expect(result.ids).toHaveLength(BATCH_MAX_ITEMS)
    expect(result.refused).toBe(5)
    expect(result.undo).toBe(true)
  })

  it('makes archive reversible for thirty days only', () => {
    expect(archiveUndoable(T0, T0 + ARCHIVE_REVERSIBLE_DAYS * DAY)).toBe(true)
    expect(archiveUndoable(T0, T0 + ARCHIVE_REVERSIBLE_DAYS * DAY + 1)).toBe(false)
  })
})

describe('draft safety', () => {
  it('writes at most every 500 ms', () => {
    expect(shouldWriteDraft(T0, T0 + DRAFT_WRITE_INTERVAL_MS)).toEqual({ write: true, waitMs: 0 })
    expect(shouldWriteDraft(T0, T0 + 100)).toEqual({
      write: false,
      waitMs: DRAFT_WRITE_INTERVAL_MS - 100,
    })
  })

  it('offers a fresh draft and drops an expired one', () => {
    expect(restoreDecision({ text: 'a', savedAt: T0 }, T0 + 1000)).toEqual({
      kind: 'offer',
      text: 'a',
    })
    expect(restoreDecision({ text: 'a', savedAt: T0 }, T0 + DRAFT_MAX_AGE_MS + 1)).toEqual({
      kind: 'drop',
      reason: 'expired',
    })
    expect(restoreDecision(null, T0)).toEqual({ kind: 'skip', waitMs: 0 })
  })

  it('never auto saves a restored draft and asks before replacing one', () => {
    expect(restoredLine()).toEqual({ template: 'capture.draft.restored', autoSaved: false })
    expect(replaceNeedsConfirm(null)).toBe(false)
    expect(replaceNeedsConfirm({ text: '   ', savedAt: T0 })).toBe(false)
    expect(replaceNeedsConfirm({ text: 'old', savedAt: T0 })).toBe(true)
  })

  it('keeps the newer text when two restores collide', () => {
    expect(newerDraft({ text: 'old', savedAt: T0 }, { text: 'new', savedAt: T0 + 1 }).text).toBe(
      'new',
    )
    expect(newerDraft({ text: 'new', savedAt: T0 + 1 }, { text: 'old', savedAt: T0 }).text).toBe(
      'new',
    )
  })
})

describe('voice notes', () => {
  it('prefers on-device transcription and keeps audio on the device', () => {
    expect(
      voicePlan({ onDeviceAvailable: true, cloudEnabled: true, providerName: 'Acme' }),
    ).toEqual({
      transcription: 'device',
      leavesDevice: false,
      providerName: null,
      offersTranscription: false,
    })
  })

  it('uses cloud only when it was turned on, and says the audio leaves', () => {
    expect(
      voicePlan({ onDeviceAvailable: false, cloudEnabled: true, providerName: 'Acme' }),
    ).toEqual({
      transcription: 'cloud',
      leavesDevice: true,
      providerName: 'Acme',
      offersTranscription: false,
    })
    expect(
      voicePlan({ onDeviceAvailable: false, cloudEnabled: false, providerName: 'Acme' }),
    ).toEqual({
      transcription: 'none',
      leavesDevice: false,
      providerName: null,
      offersTranscription: true,
    })
    expect(cloudDefault()).toEqual({ enabled: false })
  })

  it('stops at ten minutes', () => {
    expect(recordingState(VOICE_MAX_MS - 1).atLimit).toBe(false)
    expect(recordingState(VOICE_MAX_MS).atLimit).toBe(true)
    expect(recordingState(-5).elapsedMs).toBe(0)
  })

  it('marks a transcript machine made and keeps the audio on failure', () => {
    expect(transcriptLabel('device')).toEqual({
      machineMade: true,
      template: 'capture.voice.machineMade',
    })
    expect(transcriptLabel('none')).toEqual({ machineMade: false, template: null })
    expect(transcriptionFailure('audio-1')).toEqual({
      audioRef: 'audio-1',
      retry: true,
      droppedAudio: false,
    })
  })
})

describe('mixed direction input', () => {
  it('takes the direction from the first strong character', () => {
    expect(firstStrongDirection('مرحبا')).toBe('rtl')
    expect(firstStrongDirection('hello')).toBe('ltr')
    expect(firstStrongDirection('123 !?')).toBeNull()
    expect(fieldDirection('123', 'rtl')).toBe('rtl')
    expect(fieldDirection('مرحبا', 'ltr')).toBe('rtl')
  })

  it('isolates a url inside arabic text', () => {
    const isolated = isolateUrls('انظر https://x.test/a هنا')
    expect(isolated).toContain('\u2066https://x.test/a\u2069')
  })

  it('keeps each run of a mixed paste', () => {
    const runs = runsOf('abc مرحبا def')
    expect(runs.length).toBeGreaterThanOrEqual(3)
    expect(runs.map((run) => run.direction)).toContain('rtl')
  })

  it('stores the logical order unchanged and allows an override', () => {
    const text = 'مرحبا hello'
    expect(storedText(text)).toBe(text)
    expect(overriddenDirection('rtl', 'ltr')).toEqual({ direction: 'ltr', overridden: true })
    expect(overriddenDirection('rtl', null)).toEqual({ direction: 'rtl', overridden: false })
  })
})

describe('lock screen and widget capture', () => {
  it('limits the lock screen sheet to text and returns to the lock screen', () => {
    const mode = captureMode('lock-screen', true)
    expect(mode.allowedKinds).toEqual(['text'])
    expect(mode.showsExistingContent).toBe(false)
    expect(mode.returnsToLock).toBe(true)
    expect(mode.visible).toBe(true)
  })

  it('gives the widget text and voice', () => {
    expect(captureMode('widget', true).allowedKinds).toEqual(['text', 'voice'])
  })

  it('hides the entry point on a device without support', () => {
    expect(captureMode('lock-screen', false).visible).toBe(false)
    expect(captureMode('app', false).visible).toBe(true)
  })

  it('refuses anything but text on the lock screen and shows no inbox', () => {
    expect(lockScreenRefusal('text')).toEqual({ allowed: true, template: null })
    expect(lockScreenRefusal('image')).toEqual({
      allowed: false,
      template: 'capture.lock.textOnly',
    })
    expect(rendersInboxWhileLocked()).toBe(false)
  })
})

describe('selection and address bar capture', () => {
  it('saves a selection with its source and quote', () => {
    const capture = captureSelection('the quote', 'https://x.test/a')
    expect(capture).toEqual({
      kind: 'text',
      text: 'the quote',
      sourceUrl: 'https://x.test/a',
      sourceQuote: 'the quote',
      trimmed: null,
    })
  })

  it('trims a long selection and states the limit', () => {
    const long = 'x'.repeat(SELECTION_MAX_CHARS + 10)
    const capture = captureSelection(long, 'https://x.test/a')
    expect(capture.text).toHaveLength(SELECTION_MAX_CHARS)
    expect(capture.trimmed).toEqual({ limitChars: SELECTION_MAX_CHARS, fullTextOffered: true })
    expect(trimMessage(SELECTION_MAX_CHARS).template).toBe('capture.selection.trimmed')
  })

  it('parses the address bar keyword for text and for a link', () => {
    expect(captureFromOmnibox('lh a thought')).toEqual({ kind: 'text', text: 'a thought' })
    expect(captureFromOmnibox('lh https://x.test/a')).toEqual({
      kind: 'link',
      text: 'https://x.test/a',
    })
    expect(captureFromOmnibox('lh   ')).toEqual({ kind: 'none', text: '' })
    expect(captureFromOmnibox('not the keyword')).toEqual({ kind: 'none', text: '' })
  })

  it('undoes from the toast within five seconds', () => {
    expect(toastUndo('item-1', true)).toEqual({
      itemId: 'item-1',
      removesItem: true,
      windowMs: TOAST_UNDO_MS,
    })
    expect(TOAST_UNDO_MS).toBe(5000)
  })
})

describe('later enrichment', () => {
  const pending = {
    id: 'i-1',
    kind: 'link' as const,
    body: 'https://x.test/a',
    rawValue: 'https://x.test/a',
    enrichment: 'pending' as const,
    attempts: 0,
    editedAt: null,
  }

  it('runs once for a pending item and stops when it is done', () => {
    expect(nextEnrichment(pending)).toEqual({ kind: 'run', attempt: 1 })
    expect(nextEnrichment({ ...pending, enrichment: 'done' })).toEqual({
      kind: 'skip',
      reason: 'not-pending',
    })
  })

  it('stops after two retries', () => {
    expect(nextEnrichment({ ...pending, attempts: ENRICH_MAX_RETRIES + 1 })).toEqual({
      kind: 'skip',
      reason: 'exhausted',
    })
    const failed = afterEnrichmentFailure({ ...pending, attempts: ENRICH_MAX_RETRIES })
    expect(failed.enrichment).toBe('failed')
    expect(failed.attempts).toBe(ENRICH_MAX_RETRIES + 1)
  })

  it('updates in place without changing the id or the body', () => {
    const done = applyEnrichment(
      pending,
      { title: 'A page', summary: null, thumbnailRef: null },
      T0,
    )
    expect(done.id).toBe('i-1')
    expect(done.body).toBe('https://x.test/a')
    expect(done.rawValue).toBe('A page')
    expect(done.enrichment).toBe('done')
  })

  it('lets a person edit win over the fetched value', () => {
    const edited = { ...pending, rawValue: 'my own title', editedAt: T0 - 1 }
    const done = applyEnrichment(edited, { title: 'A page', summary: null, thumbnailRef: null }, T0)
    expect(done.rawValue).toBe('my own title')
  })

  it('shows the raw value while pending', () => {
    expect(pendingLine(pending)).toEqual({
      template: 'capture.enrich.pending',
      rawValue: 'https://x.test/a',
    })
  })
})

describe('capture limits', () => {
  it('waits at the burst limit and keeps the text', () => {
    const decision = captureLimit(
      { lastMinute: BURST_LIMIT_PER_MINUTE, today: 0, freeBytes: 10 * 1024 * 1024 * 1024 },
      'text',
    )
    expect(decision).toEqual({ kind: 'wait', retryAfterMs: 60_000, keepsText: true })
    expect(waitMessage(60_000).seconds).toBe(60)
    expect(discardsText()).toBe(false)
  })

  it('allows text only under the storage floor', () => {
    const counters = { lastMinute: 0, today: 0, freeBytes: LOW_STORAGE_FREE_BYTES - 1 }
    expect(captureLimit(counters, 'image')).toEqual({
      kind: 'allowed',
      textOnly: true,
      reason: 'low-storage',
    })
    expect(captureLimit(counters, 'text')).toEqual({ kind: 'allowed', textOnly: false })
  })

  it('warns at eighty percent of the daily limit and still allows', () => {
    const decision = captureLimit(
      { lastMinute: 0, today: DAILY_WARNING_AT, freeBytes: 10 * 1024 * 1024 * 1024 },
      'text',
    )
    expect(decision).toMatchObject({ kind: 'warn', stillAllowed: true })
    expect(DAILY_WARNING_AT).toBeLessThan(DAILY_LIMIT_PER_ACCOUNT)
  })

  it('counts the daily limit per account across devices', () => {
    expect(accountDailyCount([10, 20, 30])).toBe(60)
  })
})

describe('inbox digest', () => {
  it('counts by kind and reports the oldest age', () => {
    const digest = inboxDigest(
      [
        item('a', { createdAt: T0 }),
        item('b', { createdAt: T0 - 20 * DAY }),
        item('c', { kind: 'link', createdAt: T0 - DAY }),
        item('d', { state: 'archived', createdAt: T0 - 100 * DAY }),
      ],
      T0,
    )
    expect(digest.total).toBe(3)
    expect(digest.byKind.text).toBe(2)
    expect(digest.byKind.link).toBe(1)
    expect(digest.oldestDays).toBe(20)
    expect(digest.olderCount).toBe(1)
  })

  it('never deletes an old item automatically', () => {
    expect(autoDeletes()).toBe(false)
    expect(OLDER_THAN_DAYS).toBe(14)
  })

  it('offers capture first in the zero state and reads as one sentence', () => {
    expect(zeroState()).toEqual({
      primary: 'capture',
      secondary: 'clipper-install',
      isChart: false,
    })
    const sentence = digestSentence(inboxDigest([], T0))
    expect(sentence.template).toBe('capture.digest.sentence')
    expect(sentence.values.total).toBe(0)
  })
})

describe('capture undo and the trash', () => {
  const del: CaptureUndoAction = { kind: 'delete', itemId: 'i-1', at: T0 }

  it('undoes a delete from the toast, then from the trash, then not at all', () => {
    expect(undoPlan(del, T0 + TOAST_MS)).toEqual({ kind: 'undo-now', itemId: 'i-1' })
    expect(undoPlan(del, T0 + TOAST_MS + 1)).toEqual({
      kind: 'restore-from-trash',
      itemId: 'i-1',
    })
    expect(undoPlan(del, T0 + 31 * DAY)).toEqual({ kind: 'refuse', reason: 'window-closed' })
  })

  it('undoes an archive at any time', () => {
    expect(undoPlan({ kind: 'archive', itemId: 'i-2', at: T0 }, T0 + 400 * DAY)).toEqual({
      kind: 'undo-now',
      itemId: 'i-2',
    })
  })

  it('splits a merge back and keeps the blocks the person edited', () => {
    const merge: CaptureUndoAction = {
      kind: 'merge',
      itemId: 'i-3',
      pageId: 'p-1',
      at: T0,
      appendedBlocks: ['b1', 'b2', 'b3'],
    }
    const plan = undoPlan(merge, T0 + 1000, ['b2'])
    expect(plan).toMatchObject({
      kind: 'split-merge',
      removeBlocks: ['b1', 'b3'],
      keepBlocks: ['b2'],
    })
    expect(undoPlan(merge, T0 + INBOX_MERGE_UNDO_MS + 1)).toEqual({
      kind: 'refuse',
      reason: 'window-closed',
    })
  })

  it('never removes an edited block and names the window in the toast', () => {
    expect(removesEditedBlocks()).toBe(false)
    expect(toastLine('delete')).toEqual({ template: 'capture.undo.deleted', windowMs: TOAST_MS })
    expect(toastLine('merge').windowMs).toBe(INBOX_MERGE_UNDO_MS)
  })
})

import { describe, expect, it } from 'vitest'
import { availability, inScanScope, newWatch, removeWatch, writeAttempt } from '../src/watch/folder'
import {
  SCAN_CADENCE_MS,
  STABLE_WINDOW_MS,
  classify,
  scanSummary,
  type ScanFile,
} from '../src/watch/scan'
import { applyTagRules, baseTitle, dateFromName, nameItem, previewName } from '../src/watch/naming'
import {
  dedupe,
  onFileDeleted,
  reAddWatch,
  recordMove,
  sourcePaths,
  type FileRecord,
} from '../src/watch/dedupe'
import {
  HOUR_MS,
  SEVEN_DAYS_MS,
  failureLine,
  healthyWatch,
  onScanFailure,
  onScanSuccess,
  pauseWatch,
  watchBackoffMs,
} from '../src/watch/health'
import { afterRemoval, watchRemovalCounts, watchRemovalPlan } from '../src/watch/removal'
import {
  MAX_ALIASES,
  addressDisplay,
  aliasFiling,
  canAddAlias,
  canChangeMainAddress,
  derivedFromName,
  inboundRefusal,
  newAddress,
  stripFromExport,
} from '../src/capture/addresses'
import {
  attachmentSplit,
  classifyEmail,
  duplicateDelivery,
  oversizeResponse,
  remoteImageState,
  stripFooter,
  type EmailInput,
} from '../src/capture/email-rules'

const NOW = 1_800_000_000_000
const MB = 1024 * 1024

function file(overrides: Partial<ScanFile> = {}): ScanFile {
  return {
    path: '/watch/notes.md',
    size: 1000,
    modifiedAt: NOW - 60_000,
    previousSize: 1000,
    previousModifiedAt: NOW - 60_000,
    ...overrides,
  }
}

function email(overrides: Partial<EmailInput> = {}): EmailInput {
  return {
    messageId: 'msg-1',
    subject: 'A newsletter',
    bodyText: 'Body text',
    bodyHtml: null,
    quotedHistory: '',
    attachments: [],
    remoteImages: 0,
    sizeBytes: 10_000,
    maxBytes: 25 * MB,
    hasUnsubscribeFooter: false,
    signatureOnly: false,
    plainText: true,
    ...overrides,
  }
}

const convert = (html: string) => ({ text: html.replace(/<[^>]+>/g, ''), lossReport: [] })

function address() {
  return newAddress({
    id: 'addr-1',
    label: 'Newsletters',
    destinationId: null,
    tags: [],
    createdAt: NOW,
    random: () => 0.5,
  })
}

describe('WFD-001 watched folder', () => {
  it('starts off with a folder handle and no broad grant', () => {
    const created = newWatch({ id: 'w1', pathLabel: '/Users/me/Watch', createdAt: NOW })
    expect(created.watch.enabled).toBe(false)
    expect(created.watch.includeSubfolders).toBe(false)
    expect(created.grant).toBe('folder_handle_only')
    expect(created.broadFilesystem).toBe(false)
  })

  it('reads only direct children unless subfolders are enabled', () => {
    const watch = { pathLabel: '/w', includeSubfolders: false }
    expect(inScanScope(watch, '/w/a.md')).toBe(true)
    expect(inScanScope(watch, '/w/sub/a.md')).toBe(false)
    expect(inScanScope({ pathLabel: '/w', includeSubfolders: true }, '/w/sub/a.md')).toBe(true)
    expect(inScanScope(watch, '/other/a.md')).toBe(false)
  })

  it('refuses every write against the folder', () => {
    for (const operation of ['move', 'rename', 'delete', 'write'] as const) {
      expect(writeAttempt(operation)).toEqual({
        allowed: false,
        reason: `watch_is_read_only:${operation}`,
      })
    }
  })

  it('removing the watch stops scanning and keeps items', () => {
    expect(removeWatch()).toEqual({ scanning: false, itemsDeleted: 0, handleCleared: true })
  })

  it('reports an unavailable folder once and retries when it returns', () => {
    expect(availability({ present: false, reportedMissing: false })).toEqual({
      report: true,
      retryWhenBack: true,
    })
    expect(availability({ present: false, reportedMissing: true }).report).toBe(false)
    expect(availability({ present: true, reportedMissing: true }).report).toBe(false)
  })
})

describe('WFD-002 scan rules', () => {
  it('imports a supported file once it is stable', () => {
    expect(classify(file(), { now: NOW, maxBytes: 25 * MB })).toEqual({
      import: true,
      reason: null,
    })
  })

  it('waits while a file is still being written', () => {
    const writing = file({ previousSize: 500, previousModifiedAt: NOW - 60_000 })
    expect(classify(writing, { now: NOW, maxBytes: 25 * MB })).toEqual({
      import: false,
      reason: 'still_writing',
    })
  })

  it('treats a file modified seconds ago as still writing even with a stable size', () => {
    const recent = NOW - STABLE_WINDOW_MS + 1
    const fresh = file({ modifiedAt: recent, previousModifiedAt: recent })
    expect(classify(fresh, { now: NOW, maxBytes: 25 * MB }).reason).toBe('still_writing')
  })

  it('always skips hidden, temporary and partial download files', () => {
    const options = { now: NOW, maxBytes: 25 * MB }
    expect(classify(file({ path: '/w/.secret.md' }), options).reason).toBe('hidden')
    expect(classify(file({ path: '/w/draft.tmp' }), options).reason).toBe('temporary')
    expect(classify(file({ path: '/w/lecture.mp3.crdownload' }), options).reason).toBe(
      'partial_download',
    )
  })

  it('skips unsupported types without an item', () => {
    expect(classify(file({ path: '/w/app.exe' }), { now: NOW, maxBytes: 25 * MB })).toEqual({
      import: false,
      reason: 'unsupported_type',
    })
  })

  it('refuses a file over the size cap and damaged content', () => {
    const options = { now: NOW, maxBytes: 25 * MB }
    expect(classify(file({ size: 26 * MB }), options).reason).toBe('too_large')
    expect(classify(file(), { ...options, damaged: true }).reason).toBe('damaged')
  })

  it('counts reasons and keeps the ten most recent names', () => {
    const files = Array.from({ length: 14 }, (_, index) => file({ path: `/w/note-${index}.xyz` }))
    const summary = scanSummary(files, { now: NOW, maxBytes: 25 * MB })
    expect(summary.scanned).toBe(14)
    expect(summary.imported).toBe(0)
    expect(summary.countsByReason.unsupported_type).toBe(14)
    expect(summary.recentNames).toHaveLength(10)
    expect(summary.recentNames[0]).toBe('note-4.xyz')
    expect(summary.nextScanAt).toBe(NOW + SCAN_CADENCE_MS)
  })

  it('mixes imported and skipped files in one summary', () => {
    const summary = scanSummary([file(), file({ path: '/w/a.tmp' })], {
      now: NOW,
      maxBytes: 25 * MB,
    })
    expect(summary.imported).toBe(1)
    expect(summary.skipped).toHaveLength(1)
  })
})

describe('WFD-003 naming', () => {
  it('prefers the metadata title over the filename', () => {
    expect(baseTitle('lecture-3.md', 'Lecture 3: Bayes')).toBe('Lecture 3: Bayes')
    expect(baseTitle('lecture-3.md', null)).toBe('lecture-3')
    expect(baseTitle('lecture-3.md', '   ')).toBe('lecture-3')
  })

  it('maps a filename prefix to a tag and strips it from the title', () => {
    expect(applyTagRules('course-bayes-intro', [{ prefix: 'course-', tag: 'course' }])).toEqual({
      title: 'bayes-intro',
      tags: ['course'],
    })
  })

  it('parses an unambiguous leading date', () => {
    expect(dateFromName('2026-03-14-notes.md')).toEqual({
      date: Date.UTC(2026, 2, 14),
      rest: 'notes.md',
    })
    expect(dateFromName('14-03-2026-notes.md').date).toBeNull()
    expect(dateFromName('2026-13-40-notes.md').date).toBeNull()
  })

  it('lets a per file destination override the watch destination', () => {
    const base = {
      fileName: 'notes.md',
      metadataTitle: null,
      tagRules: [],
      destinationId: 'folder-default',
      now: NOW,
    }
    expect(nameItem({ ...base, fileDestinationId: null }).destinationId).toBe('folder-default')
    expect(nameItem({ ...base, fileDestinationId: 'folder-other' }).destinationId).toBe(
      'folder-other',
    )
  })

  it('keeps the original filename and allows a duplicate title', () => {
    const named = nameItem({
      fileName: '/w/2026-03-14-notes.md',
      metadataTitle: 'Notes',
      tagRules: [],
      destinationId: 'd',
      fileDestinationId: null,
      now: NOW,
    })
    expect(named.title).toBe('Notes')
    expect(named.originalFileName).toBe('2026-03-14-notes.md')
    expect(named.usedMetadataTitle).toBe(true)
  })

  it('previews exactly what import will do', () => {
    const input = {
      fileName: 'course-bayes.md',
      metadataTitle: null,
      tagRules: [{ prefix: 'course-', tag: 'course' }],
      destinationId: 'd',
      fileDestinationId: null,
      now: NOW,
    }
    const preview = previewName(input)
    expect(preview.title).toBe(nameItem(input).title)
    expect(preview.tags).toEqual(nameItem(input).tags)
    expect(preview.matchesImport).toBe(true)
  })

  it('compares paths exactly so two Arabic names never merge', () => {
    const watch = { pathLabel: '/مجلد', includeSubfolders: false }
    expect(inScanScope(watch, '/مجلد/ملاحظات.md')).toBe(true)
    const records: FileRecord[] = [
      { watchId: 'w1', path: '/مجلد/ملاحظات.md', hash: 'h1', documentId: 'doc-1', importedAt: NOW },
    ]
    expect(dedupe(records, { path: '/مجلد/ملاحظـات.md', hash: 'h2' })).toEqual({
      action: 'import',
      movedFrom: null,
    })
  })
})

describe('WFD-004 dedupe', () => {
  const records: FileRecord[] = [
    { watchId: 'w1', path: '/w/a.md', hash: 'h1', documentId: 'doc-1', importedAt: NOW },
  ]

  it('skips an unchanged file silently', () => {
    expect(dedupe(records, { path: '/w/a.md', hash: 'h1' })).toEqual({
      action: 'skip',
      documentId: 'doc-1',
    })
  })

  it('updates a changed file and keeps a revision', () => {
    expect(dedupe(records, { path: '/w/a.md', hash: 'h2' })).toEqual({
      action: 'update',
      documentId: 'doc-1',
      revision: true,
    })
  })

  it('keeps identity by hash when a file moves', () => {
    expect(dedupe(records, { path: '/w/moved/a.md', hash: 'h1' })).toEqual({
      action: 'skip',
      documentId: 'doc-1',
    })
    const moved = recordMove(records, '/w/a.md', '/w/b.md')
    expect(moved.moved).toBe(true)
    expect(moved.records[0].path).toBe('/w/b.md')
  })

  it('imports a genuinely new file', () => {
    expect(dedupe(records, { path: '/w/c.md', hash: 'h3' })).toEqual({
      action: 'import',
      movedFrom: null,
    })
  })

  it('never deletes an item when the file goes away', () => {
    expect(onFileDeleted()).toEqual({ deleteItem: false, record: 'kept' })
  })

  it('lists both paths for one document with two files of identical content', () => {
    const two = [
      ...records,
      { watchId: 'w1', path: '/w/copy.md', hash: 'h1', documentId: 'doc-1', importedAt: NOW },
    ]
    expect(sourcePaths(two, 'doc-1')).toEqual(['/w/a.md', '/w/copy.md'])
  })

  it('keeps records when the same folder is watched again', () => {
    expect(reAddWatch(records, 'w1')).toHaveLength(1)
    expect(reAddWatch(records, 'w2')).toHaveLength(0)
  })
})

describe('WFD-005 watch health', () => {
  it('gives one line and one action per failure case', () => {
    const kinds = [
      'folder_missing',
      'permission_revoked',
      'drive_unmounted',
      'folder_replaced_by_file',
    ] as const
    for (const kind of kinds) {
      const line = failureLine(kind)
      expect(line.message.length).toBeGreaterThan(10)
      expect(['choose_folder_again', 'pause']).toContain(line.action)
    }
  })

  it('backs off to one retry per hour after three failures', () => {
    expect(watchBackoffMs(0)).toBe(0)
    expect(watchBackoffMs(1)).toBeLessThan(HOUR_MS)
    expect(watchBackoffMs(2)).toBeLessThan(HOUR_MS)
    expect(watchBackoffMs(3)).toBe(HOUR_MS)
    expect(watchBackoffMs(9)).toBe(HOUR_MS)
  })

  it('notifies only on the first failure', () => {
    const first = onScanFailure(healthyWatch(), 'drive_unmounted', NOW)
    expect(first.notify).toBe(true)
    expect(first.health.state).toBe('failing')
    const second = onScanFailure(first.health, 'drive_unmounted', NOW + 60_000)
    expect(second.notify).toBe(false)
    expect(second.health.failureCount).toBe(2)
  })

  it('turns the watch off after seven days of failure', () => {
    const failing = {
      state: 'failing' as const,
      failureCount: 4,
      lastErrorKind: 'drive_unmounted' as const,
      failingSince: NOW,
    }
    const later = onScanFailure(failing, 'drive_unmounted', NOW + SEVEN_DAYS_MS)
    expect(later.health.state).toBe('off')
    expect(later.nextRetryAt).toBeNull()
  })

  it('resumes a paused watch without reimporting', () => {
    const paused = pauseWatch(healthyWatch())
    const resumed = onScanSuccess(paused)
    expect(resumed.health.failureCount).toBe(0)
    expect(resumed.reimports).toBe(0)
  })

  it('clears the failure state on a successful scan', () => {
    const failing = onScanFailure(healthyWatch(), 'folder_missing', NOW).health
    expect(onScanSuccess(failing).health.state).toBe('active')
  })
})

describe('WFD-006 removal', () => {
  const items = [
    { id: 'a', edited: false, source: 'watch' as const },
    { id: 'b', edited: true, source: 'watch' as const },
    { id: 'c', edited: false, source: 'email' as const },
    { id: 'd', edited: false, source: 'manual' as const },
  ]

  it('states the item count and the edited count separately', () => {
    expect(watchRemovalCounts(items)).toEqual({ items: 4, edited: 1 })
  })

  it('keeps everything when the user keeps the items', () => {
    const plan = watchRemovalPlan('keep', items)
    expect(plan.deleteItems).toEqual([])
    expect(plan.keepItems).toHaveLength(4)
  })

  it('keeps edited documents and other sources when removing', () => {
    const plan = watchRemovalPlan('remove', items)
    expect(plan.deleteItems).toEqual(['a'])
    expect(plan.keepItems).toContain('b')
    expect(plan.untouched).toEqual(['c', 'd'])
  })

  it('stops the scan, clears the handle and deletes the records', () => {
    const plan = watchRemovalPlan('remove', items)
    expect(plan.stopScan).toBe(true)
    expect(plan.clearHandle).toBe(true)
    expect(plan.deleteRecords).toBe(true)
  })

  it('re-imports as new after the folder is watched again', () => {
    const remaining = afterRemoval([{ watchId: 'w1' }, { watchId: 'w2' }], 'w1')
    expect(remaining.remaining).toBe(1)
    expect(remaining.reimportAsNew).toBe(true)
  })
})

describe('WFD-007 capture addresses', () => {
  it('makes a long random local part', () => {
    const created = address()
    expect(created.localPart).toHaveLength(24)
    expect(created.localPart).not.toContain('ahmed')
  })

  it('detects a local part derived from the account name', () => {
    expect(derivedFromName('ahmedmohamed123', 'Ahmed Mohamed')).toBe(true)
    expect(derivedFromName('abcdefghijkmnopqrstuvwx', 'Ahmed Mohamed')).toBe(false)
  })

  it('caps aliases at ten', () => {
    const many = Array.from({ length: MAX_ALIASES }, () => address())
    expect(canAddAlias(many)).toEqual({ allowed: false, reason: `alias_limit:${MAX_ALIASES}` })
    expect(canAddAlias(many.slice(0, MAX_ALIASES - 1)).allowed).toBe(true)
  })

  it('refuses mail at a revoked address with no account hint', () => {
    const revoked = { ...address(), revokedAt: NOW }
    expect(inboundRefusal(revoked)).toEqual({
      accept: false,
      reply: 'This address does not accept mail.',
      accountHint: false,
    })
    expect(inboundRefusal(null).accountHint).toBe(false)
    expect(inboundRefusal(address()).accept).toBe(true)
  })

  it('files an alias through its own destination and tags', () => {
    const alias = { ...address(), destinationId: 'folder-news', tags: ['newsletter'] }
    expect(aliasFiling(alias, 'folder-inbox')).toEqual({
      destinationId: 'folder-news',
      tags: ['newsletter'],
    })
    expect(aliasFiling(address(), 'folder-inbox').destinationId).toBe('folder-inbox')
  })

  it('allows the main address to change once a day', () => {
    expect(canChangeMainAddress(null, NOW).allowed).toBe(true)
    expect(canChangeMainAddress(NOW, NOW + 60_000).allowed).toBe(false)
    expect(canChangeMainAddress(NOW, NOW + 24 * 60 * 60 * 1000).allowed).toBe(true)
  })

  it('strips the address from an export', () => {
    const exported = stripFromExport({
      title: 'Note',
      captureAddress: 'abc@in.example',
      items: [],
    })
    expect(exported).toEqual({ title: 'Note', items: [] })
  })

  it('shows the address with the warning that anyone with it can add items', () => {
    const display = addressDisplay('abcdefghijkmnopqrstuvwx', 'in.example')
    expect(display.full).toBe('abcdefghijkmnopqrstuvwx@in.example')
    expect(display.warning).toContain('Anyone with this address')
  })
})

describe('WFD-008 email edge cases', () => {
  it('keeps a forwarded thread as one item with its history apart', () => {
    const verdict = classifyEmail(
      email({ quotedHistory: 'On Monday, someone wrote: ...' }),
      convert,
    )
    if (verdict.action !== 'item') throw new Error('expected item')
    expect(verdict.history).toContain('someone wrote')
    expect(verdict.body).toBe('Body text')
  })

  it('converts an HTML-only body through the converter', () => {
    const verdict = classifyEmail(
      email({ bodyText: '', bodyHtml: '<p>Hello</p>', plainText: false }),
      convert,
    )
    if (verdict.action !== 'item') throw new Error('expected item')
    expect(verdict.body).toBe('Hello')
  })

  it('stores plain text as given with no HTML pass', () => {
    const verdict = classifyEmail(
      email({ bodyText: '<b>raw</b>', bodyHtml: null, plainText: true }),
      convert,
    )
    if (verdict.action !== 'item') throw new Error('expected item')
    expect(verdict.body).toBe('<b>raw</b>')
  })

  it('splits an empty body with attachments into a parent and children', () => {
    const input = email({
      bodyText: '',
      bodyHtml: null,
      attachments: [
        { name: 'a.pdf', mimeType: 'application/pdf' },
        { name: 'b.png', mimeType: 'image/png' },
      ],
    })
    expect(attachmentSplit(input).parentItem).toBe(true)
    expect(attachmentSplit(input).children).toHaveLength(2)
    expect(attachmentSplit(email()).children).toHaveLength(0)
  })

  it('creates one item for a duplicate message id', () => {
    expect(duplicateDelivery([], 'msg-1')).toEqual({ duplicate: false, itemsCreated: 1 })
    expect(duplicateDelivery(['msg-1'], 'msg-1')).toEqual({ duplicate: true, itemsCreated: 0 })
  })

  it('blocks remote images by default and reports the count', () => {
    const verdict = classifyEmail(email({ remoteImages: 3 }), convert)
    if (verdict.action !== 'item') throw new Error('expected item')
    expect(verdict.remoteImagesBlocked).toBe(3)
    expect(remoteImageState(3)).toEqual({ fetched: 0, blocked: 3, action: 'load_remote_images' })
  })

  it('drops a clearly separated unsubscribe footer from the body', () => {
    const body = 'The actual newsletter\n\nUnsubscribe from this list'
    expect(stripFooter(body)).toBe('The actual newsletter')
    expect(stripFooter('No footer here')).toBe('No footer here')
  })

  it('refuses an oversized email without replying to the sender', () => {
    expect(classifyEmail(email({ sizeBytes: 30 * MB }), convert)).toEqual({
      action: 'refuse',
      reason: 'too_large',
    })
    expect(oversizeResponse()).toEqual({ accept: false, replyToSender: false, reason: 'too_large' })
  })

  it('creates no item for a signature-only reply', () => {
    expect(classifyEmail(email({ signatureOnly: true }), convert)).toEqual({
      action: 'refuse',
      reason: 'signature_only',
    })
    const withAttachment = email({
      signatureOnly: true,
      bodyText: '',
      bodyHtml: null,
      attachments: [{ name: 'scan.pdf', mimeType: 'application/pdf' }],
    })
    expect(classifyEmail(withAttachment, convert).action).toBe('item')
  })
})

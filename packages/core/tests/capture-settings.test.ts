import { describe, expect, it } from 'vitest'
import {
  ADDRESS_COPY_CONFIRM_MS,
  CAPTURE_SETTINGS_MAX_BYTES,
  CAPTURE_SETTINGS_VERSION,
  CONSOLE_SELECTION_MAX,
  QUEUE_POISON_ATTEMPTS,
  TAG_COUNT_REFRESH_MS,
  TAG_TYPED_CONFIRM_OVER,
  TRANSFER_ALLOWED_KEYS,
  TRANSFER_FORBIDDEN_KEYS,
  accessModes,
  allowList,
  appliesTo,
  applyImport,
  applyWhen,
  consoleItemFromOutbox,
  consoleRow,
  copyAddress,
  countsFresh,
  defaultAvailability,
  deletePlan,
  digestNotification,
  discard,
  domainCount,
  failureNotification,
  failureNotice,
  handwritingDefault,
  heldRows,
  importMode,
  keepImageDefault,
  mergePlan,
  missingPack,
  notificationsOff,
  parkedReason,
  pickerOrder,
  previewAllowed,
  previewImport,
  quietHours,
  reachableFrom,
  removeMemory,
  renameLabel,
  renamePlan,
  resetPlan,
  retrySelection,
  rotationWarning,
  row,
  ruleKind,
  savedItemsUnchanged,
  scopeOf,
  searchable,
  setDefault,
  shortcutEdit,
  shouldNotify,
  transferEnvelope,
  transferFileName,
  tooLargeForTransfer,
  tryOrder,
  typedConfirmation,
  versionCheck,
  versionState,
  wideningConfirmation,
  withPermission,
  type ConsoleItem,
  type DestinationEntry,
} from '../src/capture'

const T0 = 1_700_000_000_000

const destination = (id: string, over: Partial<DestinationEntry> = {}): DestinationEntry => ({
  id,
  label: id,
  pageTitle: `${id} page`,
  pinned: false,
  order: 0,
  remembered: true,
  ...over,
})

const consoleItem = (id: string, over: Partial<ConsoleItem> = {}): ConsoleItem => ({
  id,
  kind: 'text',
  byteSize: 10,
  capturedAt: T0,
  attempts: 1,
  code: null,
  state: 'pending',
  ...over,
})

describe('settings home', () => {
  it('carries a value, its consequence and a permission state', () => {
    const base = row('preview', 'off', 'capture.settings.previewOffConsequence')
    expect(base.permission).toBeNull()
    expect(withPermission(base, 'screen', false).permission).toEqual({
      name: 'screen',
      granted: false,
    })
  })

  it('applies a change to the next capture only', () => {
    expect(applyWhen(T0 + 1, T0)).toBe('next-capture')
    expect(applyWhen(T0, T0)).toBe('blocked')
  })

  it('scopes reset to the section and lists the changes', () => {
    expect(
      resetPlan({ preview: 'off', mode: 'article' }, { preview: 'on', mode: 'article' }),
    ).toEqual({
      changes: [{ key: 'preview', from: 'off', to: 'on' }],
      scopedTo: 'section',
    })
    // CAP-30: the row the extension popup links to asks where it is reachable from.
    expect(reachableFrom('popup')).toMatchObject({ popupClicks: 1, appSettings: true })
  })
})

describe('destination settings', () => {
  it('puts pinned destinations first and keeps device order after', () => {
    const entries = [
      destination('a', { order: 1 }),
      destination('b', { order: 2, pinned: true }),
      destination('c', { order: 3 }),
    ]
    expect(pickerOrder(entries).map((e) => e.id)).toEqual(['b', 'a', 'c'])
  })

  it('keeps a forgotten destination findable and renames the label only', () => {
    const entries = [destination('work', { label: 'Work deck', remembered: false })]
    expect(searchable(entries, 'work')).toHaveLength(1)
    expect(searchable(entries, '  ')).toEqual([])
    const renamed = renameLabel(entries[0], ' Projects ')
    expect(renamed.label).toBe('Projects')
    expect(renamed.pageTitle).toBe('work page')
  })

  it('asks once before removing a memory and scopes order and pinning', () => {
    expect(removeMemory(destination('a'))).toMatchObject({ asks: true, deletesItems: false })
    expect(scopeOf('order')).toBe('device')
    expect(scopeOf('pinned')).toBe('account')
  })
})

describe('tag settings', () => {
  it('shows the count before a rename and keeps the target on a merge', () => {
    expect(renamePlan('old', 12, 'new')).toEqual({
      from: 'old',
      to: 'new',
      items: 12,
      asksFirst: true,
    })
    expect(mergePlan('a', 'b', 7)).toEqual({ from: 'a', into: 'b', moves: 7, keeps: 'b' })
  })

  it('never deletes an item when a tag goes', () => {
    expect(deletePlan('a', 3)).toEqual({ tag: 'a', itemsUntagged: 3, itemsDeleted: 0 })
  })

  it('needs a typed confirmation only above a hundred items', () => {
    expect(typedConfirmation('big', TAG_TYPED_CONFIRM_OVER, 'big')).toEqual({
      required: false,
      accepted: true,
    })
    expect(typedConfirmation('big', TAG_TYPED_CONFIRM_OVER + 1, 'wrong')).toEqual({
      required: true,
      accepted: false,
    })
    expect(typedConfirmation('big', TAG_TYPED_CONFIRM_OVER + 1, 'big').accepted).toBe(true)
  })

  it('refreshes counts at most once a minute', () => {
    expect(countsFresh(T0, T0 + TAG_COUNT_REFRESH_MS).refresh).toBe(true)
    expect(countsFresh(T0, T0 + 1000)).toEqual({
      refresh: false,
      waitMs: TAG_COUNT_REFRESH_MS - 1000,
    })
  })
})

describe('surface defaults', () => {
  it('allows preview off only for the lossy modes', () => {
    expect(previewAllowed('bookmark')).toBe(true)
    expect(previewAllowed('simplified')).toBe(true)
    expect(previewAllowed('article')).toBe(false)
  })

  it('keeps a default per surface and still notices a failure with preview off', () => {
    expect(setDefault({ extension: 'article' }, 'share', 'bookmark').defaults).toEqual({
      extension: 'article',
      share: 'bookmark',
    })
    expect(failureNotice(false)).toEqual({
      template: 'capture.settings.previewOffFailed',
      silent: false,
    })
  })

  it('leaves saved items alone and marks an unavailable default', () => {
    expect(savedItemsUnchanged()).toEqual({ changed: false })
    expect(defaultAvailability('screenshot', {})).toEqual({
      available: false,
      reason: 'capture.settings.needs.screen',
    })
    expect(defaultAvailability('article', {}).available).toBe(true)
  })
})

describe('address settings', () => {
  it('copies the full address with a two second confirmation', () => {
    expect(copyAddress('a@in.learninghub.app')).toEqual({
      clipboard: 'a@in.learninghub.app',
      confirmMs: ADDRESS_COPY_CONFIRM_MS,
      masked: false,
    })
  })

  it('warns before rotating and lists held mail with both actions', () => {
    expect(rotationWarning().graceHours).toBe(24)
    const held = heldRows([
      { id: 'h1', sender: 'a@x', subject: 'Hi', receivedAt: T0, reason: 'daily-messages' },
    ])
    expect(held.rows[0]).toMatchObject({ release: true, delete: true })
  })

  it('carries the reason the receiver produced, and only reasons it can produce', () => {
    const rows = heldRows([
      { id: 'h1', sender: 'a@x', subject: 'Hi', receivedAt: T0, reason: 'sender-hourly' },
      { id: 'h2', sender: 'b@x', subject: 'Hi', receivedAt: T0, reason: 'daily-bytes' },
      { id: 'h3', sender: 'c@x', subject: 'Hi', receivedAt: T0, reason: 'invented-by-a-test' },
    ]).rows
    // The hourly limit is per sender, so its wording names the sender the row already has.
    expect(rows[0].reason).toEqual({ key: 'capture.mail.hold.sender-hourly', namesSender: true })
    expect(rows[1].reason).toEqual({ key: 'capture.mail.hold.daily-bytes', namesSender: false })
    // A reason outside the receiver's vocabulary has no wording: nothing rather than a raw key.
    expect(rows[2].reason).toBeNull()
  })

  it('accepts an address or a domain and counts a domain rule', () => {
    expect(ruleKind('A@X.test')).toEqual({ kind: 'address', value: 'a@x.test' })
    expect(ruleKind('x.test')).toEqual({ kind: 'domain', value: 'x.test' })
    expect(ruleKind('not a rule').kind).toBe('invalid')
    expect(domainCount('x.test', ['a@x.test', 'b@y.test'])).toEqual({ rule: 'x.test', items: 1 })
  })
})

describe('scan defaults', () => {
  it('keeps language order with mixed detection after', () => {
    expect(tryOrder(['ar', 'en'])).toEqual({ order: ['ar', 'en'], mixed: true })
  })

  it('has handwriting off and the image kept, locked for handwriting', () => {
    expect(handwritingDefault().enabled).toBe(false)
    expect(keepImageDefault('printed')).toEqual({ keep: true, canTurnOff: true })
    expect(keepImageDefault('handwriting')).toEqual({ keep: true, canTurnOff: false })
  })

  it('offers an install for a missing pack and applies to new scans only', () => {
    expect(missingPack({ code: 'ar', installed: false, packBytes: 2048 })).toEqual({
      offersInstall: true,
      bytes: 2048,
      template: 'capture.settings.installPack',
    })
    expect(missingPack({ code: 'ar', installed: true, packBytes: 2048 }).offersInstall).toBe(false)
    expect(appliesTo(T0 + 1, T0)).toBe('new-scans')
    expect(appliesTo(T0, T0)).toBe('blocked')
  })
})

describe('queue console', () => {
  it('shows plain words for the code and never content', () => {
    expect(consoleRow(consoleItem('a', { code: 'E42' }))).toMatchObject({
      words: 'capture.console.code.E42',
      content: null,
    })
    expect(consoleRow(consoleItem('b')).words).toBe('capture.console.noError')
  })

  it('retries a selection up to fifty', () => {
    const ids = Array.from({ length: CONSOLE_SELECTION_MAX + 5 }, (_, i) => `i-${i}`)
    expect(retrySelection(ids).retry).toHaveLength(CONSOLE_SELECTION_MAX)
    expect(retrySelection(ids).refused).toBe(5)
  })

  it('turns a queued capture into a row with no content, and parks at the queue own limit', () => {
    const waiting = consoleItemFromOutbox({
      clientId: 'c1',
      accountId: 'local',
      path: '/api/capture/quick',
      body: { text: 'a private note' },
      queuedAt: T0,
      tries: 0,
      state: 'waiting',
    })
    expect(waiting).toMatchObject({ id: 'c1', kind: 'quick', capturedAt: T0, state: 'pending' })
    expect(waiting.byteSize).toBe(new TextEncoder().encode('{"text":"a private note"}').length)
    // Nothing about the body is copied into the row.
    expect(JSON.stringify(consoleRow(waiting))).not.toContain('private note')

    const failed = consoleItemFromOutbox({
      clientId: 'c2',
      accountId: 'local',
      path: '/api/capture/quick',
      body: {},
      queuedAt: T0,
      tries: 1,
      state: 'failed',
      code: 'validation',
    })
    expect(failed.state).toBe('failed')
    expect(consoleRow(failed).words).toBe('capture.console.code.validation')

    // Parked at the queue's own poison threshold, not a second number invented for the console.
    const parked = consoleItemFromOutbox({
      clientId: 'c3',
      accountId: 'local',
      path: '/api/capture/quick',
      body: {},
      queuedAt: T0,
      tries: QUEUE_POISON_ATTEMPTS,
      state: 'failed',
      code: 'server',
    })
    expect(parked.state).toBe('parked')
    expect(parkedReason(parked).reason).toBe('capture.console.parked.server')
  })

  it('discards with a notice and explains a parked item', () => {
    expect(discard('a')).toEqual({
      removed: 'a',
      nothingSaved: true,
      template: 'capture.console.discarded',
    })
    expect(parkedReason(consoleItem('a', { state: 'parked', code: 'E42' }))).toEqual({
      parked: true,
      reason: 'capture.console.parked.E42',
    })
    expect(parkedReason(consoleItem('a')).parked).toBe(false)
  })
})

describe('capture notifications', () => {
  it('never notifies a success and notifies a failure once per item', () => {
    expect(shouldNotify('success')).toBe(false)
    expect(shouldNotify('failure')).toBe(true)
    const first = failureNotification('i1', [])
    expect(first.notify).toBe(true)
    expect(failureNotification('i1', first.notifiedItems).notify).toBe(false)
  })

  it('sends the held digest at most once a day', () => {
    expect(digestNotification(null, T0).notify).toBe(true)
    expect(digestNotification(T0, T0 + 1000).notify).toBe(false)
    expect(digestNotification(T0, T0 + 24 * 60 * 60 * 1000).notify).toBe(true)
  })

  it('suppresses inside quiet hours and keeps the record when notifications are off', () => {
    const late = new Date('2026-03-04T23:30:00Z').getTime()
    expect(quietHours(late, 22 * 60, 7 * 60)).toEqual({ suppressed: true, queuedSummary: true })
    expect(quietHours(late, 60, 300).suppressed).toBe(false)
    expect(notificationsOff()).toEqual({ console: true, heldList: true, notifications: false })
  })
})

describe('extension settings', () => {
  it('offers three access modes and counts clips per site', () => {
    expect(accessModes()).toEqual(['active-tab', 'allow-list', 'all-sites'])
    expect(allowList([{ site: 'X.test', clips: 2 }])).toEqual({
      rows: [{ site: 'x.test', clips: 2 }],
      total: 2,
    })
  })

  it('confirms a widening to all sites', () => {
    expect(wideningConfirmation('all-sites')).toEqual({
      confirm: true,
      template: 'capture.settings.allSitesWarning',
      readsEveryPage: true,
    })
    expect(wideningConfirmation('allow-list').confirm).toBe(false)
  })

  it('detects a shortcut conflict and shows the version state', () => {
    expect(shortcutEdit('Ctrl+K', 'Ctrl+Shift+L', ['Ctrl+K'])).toEqual({
      accepted: true,
      conflict: null,
      value: 'Ctrl+Shift+L',
    })
    expect(shortcutEdit('Ctrl+K', 'ctrl+k', ['Ctrl+K'])).toEqual({
      accepted: false,
      conflict: 'ctrl+k',
      value: 'Ctrl+K',
    })
    expect(versionState('1.0.0', '1.1.0')).toEqual({
      installed: '1.0.0',
      updateAvailable: true,
      checkAction: true,
    })
  })
})

describe('settings transfer', () => {
  it('allows four keys, forbids every secret and names the file by local date', () => {
    expect(TRANSFER_ALLOWED_KEYS).toHaveLength(4)
    expect(TRANSFER_FORBIDDEN_KEYS).toContain('captureAddress')
    expect(TRANSFER_FORBIDDEN_KEYS).toContain('syncPassphrase')
    expect(transferFileName('2026-03-04')).toBe('learning-hub-capture-settings-2026-03-04.json')
  })

  it('refuses over 256 KB with the message naming it', () => {
    expect(tooLargeForTransfer(CAPTURE_SETTINGS_MAX_BYTES).refused).toBe(false)
    expect(tooLargeForTransfer(CAPTURE_SETTINGS_MAX_BYTES + 1)).toEqual({
      refused: true,
      message: 'capture settings file exceeds 256 KB',
    })
  })

  it('has no default mode', () => {
    expect(importMode(null)).toEqual({ mode: null, refused: true })
    expect(importMode('preview')).toEqual({ mode: 'preview', refused: false })
    expect(importMode('replace').refused).toBe(true)
  })

  it('previews changes without applying and lists unknown keys', () => {
    const preview = previewImport(
      { preferences: 'a' },
      { preferences: 'b', templates: 'x', pairingToken: 'secret' },
    )
    expect(preview.applied).toBe(false)
    expect(preview.changes).toEqual([
      { key: 'preferences', from: 'a', to: 'b' },
      { key: 'templates', from: '', to: 'x' },
    ])
    expect(preview.unknown).toEqual(['pairingToken'])
  })

  it('applies only the accepted keys', () => {
    expect(
      applyImport({ preferences: 'a', templates: 't' }, { preferences: 'b', templates: 'x' }, [
        'preferences',
      ]),
    ).toEqual({ values: { preferences: 'b', templates: 't' }, replaced: ['preferences'] })
  })

  it('refuses a newer file by name and migrates an older one', () => {
    const newer = versionCheck(CAPTURE_SETTINGS_VERSION + 1)
    expect(newer.accepted).toBe(false)
    expect(newer.message).toContain('newer version of Learning HUB')
    expect(versionCheck(CAPTURE_SETTINGS_VERSION - 1).migrate).toBe(true)
    expect(versionCheck(CAPTURE_SETTINGS_VERSION)).toEqual({
      accepted: true,
      message: null,
      migrate: false,
    })
  })

  it('allows a plain file and never stores a passphrase', () => {
    expect(transferEnvelope(true)).toEqual({
      plainAllowed: true,
      storesPassphrase: false,
      usesSyncEnvelope: true,
    })
  })
})

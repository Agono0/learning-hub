import { describe, expect, it } from 'vitest'
import { refusalMessage } from '../src/capture/access'
import {
  APP_ORIGIN,
  CAPABILITY_AUDIT,
  DEFERRED_COMMAND,
  DENIAL_SUPPRESSION_DAYS,
  REFUSED_HOSTS,
  SAVE_PAGE_COMMAND,
  SETTINGS_RETENTION_DAYS,
  accessExplanation,
  addGrant,
  captureDuringLock,
  capabilityRows,
  clickRequest,
  commandDataSource,
  commandDuringLock,
  commandResultMessage,
  declaredCommands,
  denialState,
  deniedClipState,
  exportPrivateContext,
  firstRunList,
  grantCovers,
  manifestNarrowing,
  markPrivate,
  menuItems,
  missingRows,
  permissionJustifications,
  privatePolicy,
  releaseCheck,
  rememberSite,
  removableWithDates,
  removeAll,
  removeOne,
  requestAllowedFrom,
  revocationEffects,
  serverWord,
  shortcutState,
  siteListEntry,
  siteRows,
  syncPrivateItem,
  truncationWord,
  turningPrivateOff,
  urlVerdict,
  type SiteGrant,
} from '../src/capture'

const T0 = 1_700_000_000_000
const DAY = 24 * 60 * 60 * 1000

const grant = (origin: string, over: Partial<SiteGrant> = {}): SiteGrant => ({
  origin,
  grantedAt: T0,
  source: 'remembered',
  ...over,
})

describe('CPA-001 site access model', () => {
  it('stores one origin per remembered site and rejects a non web origin', () => {
    expect(rememberSite('https://news.example.com/a/b?c=1', T0)).toEqual({
      origin: 'https://news.example.com',
      grantedAt: T0,
      source: 'remembered',
    })
    expect(rememberSite('chrome://extensions', T0)).toBeNull()
    expect(rememberSite('   ', T0)).toBeNull()
  })

  it('covers a page through its origin and replaces an older grant', () => {
    const grants = addGrant(
      [grant('https://a.test')],
      grant('https://a.test', { grantedAt: T0 + 5 }),
    )
    expect(grants).toHaveLength(1)
    expect(grants[0]?.grantedAt).toBe(T0 + 5)
    expect(grantCovers(grants, 'https://a.test/deep/page')).toBe(true)
    expect(grantCovers(grants, 'https://b.test/page')).toBe(false)
  })

  it('describes the narrowed manifest without editing it', () => {
    const narrowing = manifestNarrowing()
    expect(narrowing.usesActiveTab).toBe(true)
    expect(narrowing.manifestUnchanged).toBe(true)
    expect(narrowing.required).not.toContain('<all_urls>')
    expect(narrowing.removedFromRequired).toContain('<all_urls>')
    expect(narrowing.optionalHost).toEqual(['http://*/*', 'https://*/*'])
    expect(narrowing.manifestEditRequired).toBe('apps/extension/src/manifest.json')
  })

  it('gives every permission a feature line and never claims history', () => {
    const rows = permissionJustifications()
    expect(rows).toHaveLength(4)
    expect(rows.every((row) => row.readsHistory === false)).toBe(true)
    expect(rows.map((row) => row.permission)).toEqual(['storage', 'alarms', 'contextMenus', 'tabs'])
  })
})

describe('CPA-002 access request', () => {
  it('names the action and the four exclusions before the browser prompt', () => {
    const explanation = accessExplanation('https://a.test')
    expect(explanation.action).toBe('capture.a11y.access.readForClip')
    expect(explanation.excludes).toHaveLength(4)
    expect(explanation.beforeBrowserPrompt).toBe(true)
    expect(explanation.paraphrasesBrowserPrompt).toBe(false)
  })

  it('only asks from a user action', () => {
    expect(requestAllowedFrom('user-action')).toBe(true)
    expect(requestAllowedFrom('install')).toBe(false)
    expect(requestAllowedFrom('timer')).toBe(false)
  })

  it('suppresses for thirty days after a second denial and keeps a retry path', () => {
    const first = denialState([T0], T0 + 1000)
    expect(first.suppressed).toBe(false)
    const second = denialState([T0, T0 + 1000], T0 + 2000)
    expect(second.suppressed).toBe(true)
    expect(second.until).toBe(T0 + 1000 + DENIAL_SUPPRESSION_DAYS * DAY)
    expect(denialState([T0, T0 + 1000], T0 + 1000 + DENIAL_SUPPRESSION_DAYS * DAY).suppressed).toBe(
      false,
    )
    expect(deniedClipState()).toEqual({
      available: false,
      template: 'capture.a11y.access.denied',
      retryPath: true,
    })
  })
})

describe('CPA-003 site list', () => {
  it('sorts by most recent use and leaves click grants out', () => {
    const grants = [
      grant('https://old.test', { grantedAt: T0 }),
      grant('https://new.test', { grantedAt: T0 + 10 }),
      grant('https://click.test', { source: 'click' }),
    ]
    const listed = siteRows(grants, { 'https://old.test': T0 + 5000 })
    expect(listed.count).toBe(2)
    expect(listed.rows[0]?.origin).toBe('https://old.test')
    expect(listed.rows[0]?.lastClipAt).toBe(T0 + 5000)
  })

  it('removes one origin without a dialog and keeps the rest', () => {
    const removed = removeOne([grant('https://a.test'), grant('https://b.test')], 'https://a.test')
    expect(removed.removed).toBe('https://a.test')
    expect(removed.grants.map((entry) => entry.origin)).toEqual(['https://b.test'])
    expect(removed.dialog).toBe(false)
    expect(removed.template).toBe('capture.a11y.access.revoked')
  })

  it('keeps the app origin when everything is removed', () => {
    const all = removeAll([grant(APP_ORIGIN), grant('https://a.test')])
    expect(all.grants.map((entry) => entry.origin)).toEqual([APP_ORIGIN])
    expect(all.removed).toBe(1)
  })

  it('keeps settings for thirty days and deletes no items', () => {
    const effects = revocationEffects('https://a.test', T0)
    expect(effects.settingsKeptUntil).toBe(T0 + SETTINGS_RETENTION_DAYS * DAY)
    expect(effects.itemsDeleted).toBe(0)
  })
})

describe('CPA-004 what works without access', () => {
  it('keeps capture working and names blocking as the only loss', () => {
    const without = capabilityRows({ allSites: false, loopback: true })
    expect(without.find((row) => row.feature === 'capture')?.works).toBe(true)
    expect(without.find((row) => row.feature === 'blocking')?.works).toBe(false)
    expect(without.find((row) => row.feature === 'blocking')?.template).toBe(
      'capture.a11y.access.blockingOff',
    )
    const withAll = capabilityRows({ allSites: true, loopback: true })
    expect(withAll.find((row) => row.feature === 'blocking')?.works).toBe(true)
  })

  it('shows no pairing sentence when pairing cannot reach the hub', () => {
    const without = capabilityRows({ allSites: false, loopback: false })
    const pairing = without.find((row) => row.feature === 'pairing')
    expect(pairing?.works).toBe(false)
    // The catalogs carry one pairing sentence and it says pairing works, so the off row carries
    // none rather than one that contradicts its own state word.
    expect(pairing?.template).toBeNull()
    const withLoopback = capabilityRows({ allSites: false, loopback: true })
    expect(withLoopback.find((row) => row.feature === 'pairing')?.template).toBe(
      'capture.a11y.access.pairingWorks',
    )
  })

  it('does not branch the capture row on a state capture does not depend on', () => {
    const all = capabilityRows({ allSites: true, loopback: true })
    const none = capabilityRows({ allSites: false, loopback: true })
    const capture = (rows: ReturnType<typeof capabilityRows>) =>
      rows.find((row) => row.feature === 'capture')
    expect(capture(all)?.template).toBe('capture.a11y.access.captureWorks')
    expect(capture(none)?.template).toBe(capture(all)?.template)
  })

  it('lists what works at first run and keeps capture alive during a lock', () => {
    expect(firstRunList().needsPageAccess).toBe(false)
    expect(firstRunList().lines).toHaveLength(2)
    expect(captureDuringLock().allowed).toBe(true)
    expect(menuItems().map((item) => item.id)).toEqual(['lh-save-reader', 'lh-create-card'])
  })
})

describe('CPA-005 private windows', () => {
  it('is off by default and owned by the browser switch', () => {
    expect(privatePolicy()).toEqual({
      defaultOn: false,
      switchOwnedBy: 'browser',
      explainedInOptions: true,
    })
  })

  it('marks a private clip, keeps it local and keeps its url out of the site list', () => {
    expect(markPrivate({ incognito: true })).toEqual({
      privateContext: true,
      staysLocal: true,
      badgeTemplate: 'capture.a11y.access.privateBadge',
    })
    expect(markPrivate({ incognito: false }).badgeTemplate).toBeNull()
    expect(exportPrivateContext(false)).toBe(false)
    expect(siteListEntry({ incognito: true, origin: 'https://a.test' })).toBeNull()
    expect(siteListEntry({ incognito: false, origin: 'https://a.test' })).toBe('https://a.test')
  })

  it('refuses to sync a private item and deletes nothing when the switch goes off', () => {
    expect(syncPrivateItem(true)).toEqual({
      allowed: false,
      template: 'capture.a11y.access.privateSyncRefused',
    })
    expect(syncPrivateItem(false).allowed).toBe(true)
    expect(turningPrivateOff().deletesItems).toBe(false)
  })
})

describe('CPA-006 shortcuts', () => {
  it('declares one command and adds no permission', () => {
    const declared = declaredCommands()
    expect(declared.commands).toEqual([SAVE_PAGE_COMMAND.name])
    expect(declared.addsPermissions).toEqual([])
    expect(declared.manifestUnchanged).toBe(true)
  })

  it('defers the card command rather than adding a permission for it', () => {
    expect(DEFERRED_COMMAND.name).toBe('create-card-from-selection')
    expect(DEFERRED_COMMAND.addsScripting).toBe(false)
    expect(DEFERRED_COMMAND.blockedOn).toContain('CLP-011')
  })

  it('uses the active tab, the same builder and no new tab', () => {
    expect(commandDataSource()).toEqual({
      source: 'active-tab',
      usesTabsPermission: true,
      opensTab: false,
    })
    expect(commandResultMessage(true).opensTab).toBe(false)
    expect(shortcutState(null).template).toBe('capture.a11y.access.noShortcut')
    expect(shortcutState('Alt+Shift+S').params).toEqual({ key: 'Alt+Shift+S' })
    expect(commandDuringLock().blocked).toBe(false)
  })
})

describe('CPA-007 restricted pages', () => {
  it('refuses every non http scheme and accepts an uppercase one', () => {
    expect(urlVerdict('chrome://extensions')).toBe('wrong-scheme')
    expect(urlVerdict('edge://settings')).toBe('wrong-scheme')
    expect(urlVerdict('about:blank')).toBe('wrong-scheme')
    expect(urlVerdict('file:///a.html')).toBe('wrong-scheme')
    expect(urlVerdict('chrome-extension://abc/popup.html')).toBe('wrong-scheme')
    expect(urlVerdict('javascript:void(0)')).toBe('wrong-scheme')
    expect(urlVerdict('mailto:a@x.test')).toBe('wrong-scheme')
    expect(urlVerdict('HTTP://x.com')).toBe('clippable')
    expect(urlVerdict('https://x.com')).toBe('clippable')
    expect(urlVerdict('not a url')).toBe('invalid')
  })

  it('refuses a browser store host by name', () => {
    expect(urlVerdict('https://chromewebstore.google.com/detail/x')).toBe('refused-host')
    expect(REFUSED_HOSTS).toContain('addons.mozilla.org')
    expect(refusalMessage('refused-host').template).toBe('capture.a11y.access.refusedPage')
  })

  it('names the alternative once and never retries', () => {
    const refusal = refusalMessage('wrong-scheme')
    expect(refusal.namesAlternative).toBe(true)
    expect(refusal.retries).toBe(false)
    expect(refusalMessage('clippable')).toEqual({
      template: null,
      namesAlternative: false,
      retries: false,
    })
  })

  it('sends a link without a title and keeps the server verdict words', () => {
    expect(clickRequest('link')).toEqual({ hasTitle: false, titleMax: 300 })
    expect(clickRequest('page').hasTitle).toBe(true)
    expect(serverWord().decidedBy).toBe('server')
    expect(truncationWord(true).template).toBe('capture.a11y.access.truncated')
    expect(truncationWord(false).template).toBeNull()
  })
})

describe('CPA-008 capability audit', () => {
  it('has a row for every permission and marks the unused ones removable', () => {
    expect(CAPABILITY_AUDIT.filter((row) => row.kind === 'permission')).toHaveLength(8)
    expect(CAPABILITY_AUDIT.filter((row) => row.kind === 'native')).toHaveLength(2)
    expect(missingRows(['storage', 'alarms', 'contextMenus', 'tabs'])).toEqual([])
    expect(missingRows(['storage', 'scripting'])).toEqual([])
    expect(missingRows(['storage', 'notifications'])).toEqual(['notifications'])
    expect(removableWithDates().map((row) => row.capability)).toContain('declarativeNetRequest')
  })

  it('fails the release check when a permission has no row', () => {
    expect(releaseCheck(['storage', 'tabs']).pass).toBe(true)
    const failing = releaseCheck(['storage', 'notifications'])
    expect(failing.pass).toBe(false)
    expect(failing.missing).toEqual(['notifications'])
  })

  it('lists the native capabilities with the narrower form that would replace them', () => {
    const native = CAPABILITY_AUDIT.filter((row) => row.kind === 'native')
    expect(native.map((row) => row.capability)).toEqual(['http:default', 'fs:allow-write-file'])
    expect(native[0]?.removable).toBe(true)
    expect(native[0]?.removeBy).toContain('loopback')
    expect(native[1]?.removable).toBe(false)
  })
})

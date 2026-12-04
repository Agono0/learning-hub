/**
 * Learning HUB Focus Enforcer — Background Service Worker (MV3).
 *
 * Synchronizes with the native app's loopback bridge or web server,
 * applies Declarative Net Request rules, and fail-closed guards active sessions.
 */
import { buildDnrRules } from '@learning-hub/core/focus-lock'
import { urlVerdict } from '@learning-hub/core/capture/access/restricted'
import { SAVE_PAGE_COMMAND } from '@learning-hub/core/capture/access/commands'
import {
  buildCardCreate,
  buildClipCapture,
  drainClipQueue,
  enqueueClip,
  type QueuedClip,
  buildSavePage,
  captureEndpoints,
  resolveDeck,
  sendToFirst,
  versionHeaders,
} from './capture'
import { buildFrictionReport, decideFriction } from './friction'
import {
  DEFAULT_PORT,
  STATE_KEYS,
  appOriginOf,
  parseStoredState,
  type ExtensionState,
} from './state'
import { runSync } from './sync'
import { recordClip } from './site-access'
import { loadLocale } from './i18n'
import { text } from './access-text'

const ALARM_NAME = 'lh-focus-poll'

async function getState(): Promise<ExtensionState> {
  return parseStoredState(await chrome.storage.local.get(STATE_KEYS))
}

async function saveState(patch: Partial<ExtensionState>): Promise<void> {
  await chrome.storage.local.set(patch)
}

/**
 * Applies declarative dynamic rules to block all web traffic except allowed domains.
 */
async function applyRules(domains: string[]): Promise<void> {
  const existingRules = await chrome.declarativeNetRequest.getDynamicRules()
  const removeRuleIds = existingRules.map((r: chrome.declarativeNetRequest.Rule) => r.id)
  const newRules = buildDnrRules({
    domains,
    extensionBlockedPath: chrome.runtime.getURL('blocked.html'),
  })

  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds,
    addRules: newRules as unknown as chrome.declarativeNetRequest.Rule[],
  })
}

/**
 * Removes all blocking rules and restores open browsing.
 */
async function clearRules(): Promise<void> {
  const existingRules = await chrome.declarativeNetRequest.getDynamicRules()
  const removeRuleIds = existingRules.map((r: chrome.declarativeNetRequest.Rule) => r.id)
  if (removeRuleIds.length > 0) {
    await chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds,
    })
  }
}

let syncSeq = 0

/** Queries the loopback bridge, then the verified web fallback, then the cached lock. */
async function syncLockStatus(): Promise<void> {
  const mine = ++syncSeq
  await runSync(
    {
      getState,
      saveLock: (lock) => saveState({ lastKnownLock: lock }),
      applyRules,
      clearRules,
      fetchImpl: (input, init) => fetch(input, init),
      now: () => Date.now(),
      extensionId: chrome.runtime.id,
      randomBytes: (n) => crypto.getRandomValues(new Uint8Array(n)),
    },
    () => mine === syncSeq,
  )
}

// ─── Event Listeners ────────────────────────────────────────────────────────

async function setupContextMenus(): Promise<void> {
  // CAP-28: the two menu items are the extension's words in the browser's own menu, so they are
  // read from the catalog in the same locale as the popup and the blocked page.
  await loadLocale(chrome.storage.local)
  try {
    chrome.contextMenus.removeAll(() => {
      chrome.contextMenus.create({
        id: 'lh-save-reader',
        title: text('capture.ext.menu.reader'),
        contexts: ['page', 'link'],
      })
      chrome.contextMenus.create({
        id: 'lh-clip-inbox',
        title: text('capture.ext.menu.inbox'),
        contexts: ['page', 'selection'],
      })
      chrome.contextMenus.create({
        id: 'lh-create-card',
        title: text('capture.ext.menu.flashcard'),
        contexts: ['selection'],
      })
    })
  } catch {
    // Context menus not supported in this runtime
  }
}

/** The version header every request carries (spec 17.8 CRL-003 rule 1). */
function extensionHeaders(): Record<string, string> {
  try {
    return versionHeaders(chrome.runtime.getManifest().version)
  } catch {
    return {}
  }
}

/** Sends clips that were saved while no backend was reachable. */
async function flushClipQueue(): Promise<void> {
  const stored = await chrome.storage.local.get(['clipQueue', 'confirmStaleQueue'])
  const queue = Array.isArray(stored.clipQueue) ? (stored.clipQueue as QueuedClip[]) : []
  if (queue.length === 0) return
  const state = await getState()
  const bases = captureEndpoints(state.loopbackPort || DEFAULT_PORT, appOriginOf(state))
  const confirmStale = stored.confirmStaleQueue === true
  const left = await drainClipQueue(fetch, bases, queue, extensionHeaders(), { confirmStale })
  if (confirmStale) await chrome.storage.local.remove('confirmStaleQueue')
  if (left.length !== queue.length) await chrome.storage.local.set({ clipQueue: left })
}

chrome.runtime.onInstalled.addListener(() => {
  void chrome.alarms.create(ALARM_NAME, { periodInMinutes: 0.5 })
  void syncLockStatus()
  void setupContextMenus()
})

chrome.runtime.onStartup.addListener(() => {
  void syncLockStatus()
  void setupContextMenus()
})

/**
 * The selected HTML, read inside the page (TXD-002 rule 9): the context menu hands over plain text
 * only, so the structure has to come from the selection range itself. A page the extension cannot
 * script yields null and the capture falls back to the text path.
 */
function readSelectionHtmlInPage(): string | null {
  const selection = window.getSelection()
  if (!selection || selection.rangeCount === 0 || selection.isCollapsed) return null
  const box = document.createElement('div')
  for (let index = 0; index < selection.rangeCount; index++)
    box.appendChild(selection.getRangeAt(index).cloneContents())
  return box.innerHTML
}

/**
 * The `scripting` API, typed locally: @types/chrome in this repo declares the namespace but not the
 * member on `chrome`, so the call goes through this narrow shape instead of a cast at each use.
 */
const scripting = (
  chrome as unknown as {
    scripting?: {
      executeScript: (injection: {
        target: { tabId: number }
        func: () => string | null
      }) => Promise<Array<{ result?: unknown }>>
    }
  }
).scripting

async function readSelectionHtml(tabId: number | undefined): Promise<string | null> {
  if (tabId === undefined || !scripting?.executeScript) return null
  try {
    const [result] = await scripting.executeScript({
      target: { tabId },
      func: readSelectionHtmlInPage,
    })
    return typeof result?.result === 'string' ? result.result : null
  } catch {
    return null
  }
}

/**
 * CPA-007: only an http(s) page produces a request, and the browser store hosts are refused by name.
 * A refused target shows the two character badge and sends nothing, with no retry.
 */
function refusedTarget(url: string | undefined): boolean {
  if (!url || urlVerdict(url) === 'clippable') return false
  void chrome.action?.setBadgeText?.({ text: '!' })
  return true
}

function newClientId(): string {
  return `clip-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

/** CAP-25: a saved clip counts against its site. A private window never reaches the list (CAP-27). */
async function countClip(url: string | undefined, incognito: boolean): Promise<void> {
  try {
    await recordClip(chrome.storage.local, { url, incognito }, Date.now())
  } catch {
    // The count is a convenience: a storage error never turns a saved clip into a failure.
  }
}

/** CPA-006: the one declared command saves the active tab with the same builder as the menu item. */
chrome.commands?.onCommand.addListener(async (command) => {
  if (command !== SAVE_PAGE_COMMAND.name) return
  const [tab] = (await chrome.tabs.query({ active: true, currentWindow: true })) ?? []
  if (!tab || refusedTarget(tab.url)) return
  const state = await getState()
  const bases = captureEndpoints(state.loopbackPort || DEFAULT_PORT, appOriginOf(state))
  // CAP-27: a private window's tab is saved as a marked inbox clip, never as an unmarked reader item.
  const incognito = tab.incognito === true
  const req = buildSavePage({ url: tab.url, title: tab.title, incognito, clientId: newClientId() })
  if (!req) return
  const sent = await sendToFirst(fetch, bases, req, extensionHeaders())
  if (sent) await countClip(tab.url, incognito)
})

chrome.contextMenus?.onClicked.addListener(async (info, tab) => {
  const state = await getState()
  const bases = captureEndpoints(state.loopbackPort || DEFAULT_PORT, appOriginOf(state))

  if (info.menuItemId === 'lh-save-reader') {
    // A link click saves the link target, so only use the tab title for the page itself.
    const targetUrl = info.linkUrl || info.pageUrl || tab?.url
    const title = info.linkUrl ? undefined : tab?.title
    if (refusedTarget(targetUrl)) return
    const incognito = tab?.incognito === true
    const req = buildSavePage({ url: targetUrl, title, incognito, clientId: newClientId() })
    if (!req) return
    const sent = await sendToFirst(fetch, bases, req, extensionHeaders())
    if (sent) await countClip(targetUrl, incognito)
    return
  }

  if (info.menuItemId === 'lh-clip-inbox') {
    if (refusedTarget(info.pageUrl || tab?.url)) return
    const clientId = newClientId()
    const incognito = tab?.incognito === true
    const req = buildClipCapture({
      selection: info.selectionText,
      pageUrl: info.pageUrl || tab?.url,
      title: tab?.title,
      clientId,
      incognito,
    })
    if (!req) return
    const sent = await sendToFirst(fetch, bases, req, extensionHeaders())
    if (sent) await countClip(info.pageUrl || tab?.url, incognito)
    if (!sent) {
      // Offline clip queue: keep it and retry on the next alarm (spec 17.1 CLP-010).
      const stored = await chrome.storage.local.get(['clipQueue', 'confirmStaleQueue'])
      const queue = Array.isArray(stored.clipQueue) ? (stored.clipQueue as QueuedClip[]) : []
      const next = enqueueClip(queue, { clientId, req, queuedAt: Date.now() })
      if (next.added) await chrome.storage.local.set({ clipQueue: next.queue })
    }
    return
  }

  if (info.menuItemId === 'lh-create-card') {
    // CAP-27: a flashcard has no private mark to carry, so a selection from a private window is
    // refused here rather than saved unmarked.
    if (tab?.incognito === true) {
      void chrome.action?.setBadgeText?.({ text: '!' })
      return
    }
    const target = await resolveDeck(fetch, bases)
    if (!target) return // no backend reachable, or no deck to put the card in
    // The structure of the selection lives in the page, not in the context menu's plain text.
    const html = await readSelectionHtml(tab?.id)
    const req = buildCardCreate(info.selectionText, target.deckId, info.pageUrl || tab?.url, html)
    if (req) await sendToFirst(fetch, [target.base], req, extensionHeaders())
  }
})

// Saving the pairing token, port or app address in the popup syncs right away instead of
// waiting for the next half-minute poll.
chrome.storage.onChanged?.addListener((changes, area) => {
  if (area !== 'local') return
  if ('pairingToken' in changes || 'loopbackPort' in changes || 'appOrigin' in changes) {
    void syncLockStatus()
  }
})

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === ALARM_NAME) {
    void syncLockStatus()
    void flushClipQueue()
  }
})

// Prevent disabling/tampering with extensions during active lockdown
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, _tab) => {
  if (!changeInfo.url) return
  const url = changeInfo.url.toLowerCase()

  if (/^(chrome|edge|brave):\/\/(extensions|settings)/.test(url)) {
    const state = await getState()
    const now = Date.now()
    const isLocked =
      state.lastKnownLock?.active &&
      state.lastKnownLock.endsAt &&
      new Date(state.lastKnownLock.endsAt).getTime() > now

    if (isLocked) {
      void chrome.tabs
        .update(tabId, { url: chrome.runtime.getURL('blocked.html?reason=settings') })
        .catch(() => {})
    }
  }
})

// ─── Friction capture (F-10) ────────────────────────────────────────────────
// onBeforeNavigate reports the ORIGINAL target before DNR rewrites it to
// blocked.html — exactly the attempt we want to record. Fire-and-forget: the
// report can never block or slow the navigation itself.
chrome.webNavigation?.onBeforeNavigate?.addListener((details) => {
  void (async () => {
    try {
      const state = await getState()
      const decision = decideFriction(state.lastKnownLock, details.url, Date.now(), details.frameId)
      if (!decision.record || !decision.payload) return
      const req = buildFrictionReport({ ...decision, record: true, payload: decision.payload })
      await sendToFirst(
        fetch,
        captureEndpoints(state.loopbackPort || DEFAULT_PORT, appOriginOf(state)),
        req,
        extensionHeaders(),
      )
    } catch {
      // Telemetry must never surface as an extension error.
    }
  })()
})

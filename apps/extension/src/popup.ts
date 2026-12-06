import {
  MESSAGE_MIN_VISIBLE_MS,
  liveRegion,
  pairingText,
} from '@learning-hub/core/capture/a11y/announce'
import { popupFirstFocus } from '@learning-hub/core/capture/a11y/focus'
import { PORT_MAX, PORT_MIN, validatePairing } from '@learning-hub/core/capture/a11y/preview-limits'
import { portExplanation } from '@learning-hub/core/capture/a11y/capture-errors'
import {
  DISCONNECT_KEYS,
  STATE_KEYS,
  isLockActive,
  normalizeAppOrigin,
  parseStoredState,
} from './state'
import { formatEnd } from './blocked-view'
import { checkConnection } from './sync'
import { staleClipCount } from './capture'
import type { QueuedClip } from './capture'
import { renderCapabilities, renderFirstRun, wireSavePage } from './popup-access'
import { currentLocale, loadLocale } from './i18n'
import { localizeDocument, text } from './access-text'

/**
 * Which sentence a pairing failure shows. The a11y module decides which rule failed and returns its
 * key (CAX-008 rule 2); CAP-28 reads that key from the catalog. The port rule is the one sentence
 * the popup words itself: the a11y copy names a fallback port the popup has already decided by the
 * time it shows the message.
 */
const PAIRING_ERROR_KEYS: Record<string, string> = {
  'capture.a11y.pairing.tokenEmpty': 'capture.a11y.pairing.tokenEmpty',
  'capture.a11y.pairing.portRange': 'capture.ext.popup.portRange',
}

document.addEventListener('DOMContentLoaded', async () => {
  // CAP-28: the browser language, or the account override when one is stored. One decision for the
  // page's words, its direction and the end time's format.
  const locale = await loadLocale(chrome.storage.local)
  localizeDocument(document, locale)
  document.title = text('capture.ext.popup.title')

  const tokenInput = document.getElementById('pairing-token') as HTMLInputElement
  const portInput = document.getElementById('loopback-port') as HTMLInputElement
  const originInput = document.getElementById('app-origin') as HTMLInputElement
  const form = document.getElementById('pairing-form') as HTMLFormElement
  const savedMsg = document.getElementById('saved-msg') as HTMLDivElement
  const tokenError = document.getElementById('token-error') as HTMLParagraphElement
  const portError = document.getElementById('port-error') as HTMLParagraphElement
  const statusBadge = document.getElementById('status-badge') as HTMLSpanElement
  const frictionBadge = document.getElementById('friction-badge') as HTMLSpanElement | null
  const activeInfo = document.getElementById('active-info') as HTMLDivElement
  const endsAtSpan = document.getElementById('ends-at') as HTMLSpanElement

  // CAX-002 rule 5: the region exists at load, so a message written into it is announced.
  const region = liveRegion()
  savedMsg.setAttribute('role', region.role)
  savedMsg.setAttribute('aria-live', region.polite ? 'polite' : 'assertive')

  const state = parseStoredState(await chrome.storage.local.get(STATE_KEYS))
  if (state.pairingToken) tokenInput.value = state.pairingToken
  portInput.value = String(state.loopbackPort)
  if (state.appOrigin) originInput.value = state.appOrigin

  // CAX-003: the popup picks its own first field and never touches page focus.
  const first = popupFirstFocus({ hasToken: state.pairingToken !== '' })
  if (first.target === 'token') tokenInput.focus()
  else form.querySelector<HTMLButtonElement>('button[type="submit"]')?.focus()

  const lock = state.lastKnownLock
  if (lock && isLockActive(lock, Date.now())) {
    statusBadge.textContent = text('capture.ext.popup.statusActive')
    statusBadge.className = 'status-badge status-active'
    if (frictionBadge) {
      frictionBadge.textContent = text('capture.ext.popup.frictionActive')
      frictionBadge.style.color = 'var(--ok)'
    }
    activeInfo.style.display = 'block'
    endsAtSpan.textContent = formatEnd(lock.endsAt!, Date.now(), currentLocale())
  } else {
    statusBadge.textContent = text('capture.ext.popup.statusIdle')
    statusBadge.className = 'status-badge status-idle'
    if (frictionBadge) {
      frictionBadge.textContent = text('capture.ext.popup.frictionOff')
      frictionBadge.style.color = 'var(--muted)'
    }
  }

  let hideTimer: ReturnType<typeof setTimeout> | undefined
  function say(message: string, warn: boolean, ms = MESSAGE_MIN_VISIBLE_MS) {
    savedMsg.textContent = message
    savedMsg.className = warn ? 'msg warn' : 'msg'
    savedMsg.setAttribute('role', warn ? 'alert' : 'status')
    savedMsg.style.display = 'block'
    if (hideTimer) clearTimeout(hideTimer)
    hideTimer = setTimeout(() => {
      savedMsg.style.display = 'none'
    }, ms)
  }

  // CRL-008 rule 5: clips queued over 90 days ago ask before they send.
  const stale = document.getElementById('stale-queue') as HTMLDivElement | null
  const queued = (await chrome.storage.local.get(['clipQueue'])).clipQueue
  const staleCount = staleClipCount(
    Array.isArray(queued) ? (queued as QueuedClip[]) : [],
    Date.now(),
  )
  if (stale && staleCount > 0) {
    document.getElementById('stale-queue-text')!.textContent =
      staleCount === 1
        ? text('capture.ext.popup.staleOne', { days: 90 })
        : text('capture.ext.popup.staleMany', { days: 90, count: staleCount })
    stale.style.display = 'block'
    document.getElementById('stale-queue-send')?.addEventListener('click', async () => {
      await chrome.storage.local.set({ confirmStaleQueue: true })
      stale.style.display = 'none'
      say(text('capture.ext.popup.staleQueued'), false)
    })
  }

  // CAP-26: first run lines, Save page with its access ask, and the capability table.
  await renderFirstRun()
  wireSavePage(say)
  await renderCapabilities()

  // The way to unpair: validation refuses an empty token, so removing it is its own control.
  document.getElementById('disconnect')?.addEventListener('click', async () => {
    await chrome.storage.local.remove([...DISCONNECT_KEYS])
    tokenInput.value = ''
    tokenInput.removeAttribute('aria-invalid')
    tokenError.textContent = ''
    statusBadge.textContent = text('capture.ext.popup.statusIdle')
    statusBadge.className = 'status-badge status-idle'
    activeInfo.style.display = 'none'
    say(text('capture.ext.popup.disconnected'), false)
    tokenInput.focus()
  })

  form.addEventListener('submit', async (e) => {
    e.preventDefault()

    // CAX-004 rule 6: both fields are validated before anything is written, and the first bad
    // field takes focus with its message attached.
    const validation = validatePairing({ token: tokenInput.value, port: portInput.value })
    for (const field of ['token', 'port'] as const) {
      const input = field === 'token' ? tokenInput : portInput
      const target = field === 'token' ? tokenError : portError
      const error = validation.errors.find((entry) => entry.field === field)
      if (error) {
        input.setAttribute('aria-invalid', 'true')
        input.setAttribute('aria-describedby', error.describedBy)
        target.textContent = text(
          PAIRING_ERROR_KEYS[error.template] ?? 'capture.ext.popup.notSaved',
          { min: PORT_MIN, max: PORT_MAX, ...(error.params ?? {}) },
        )
      } else {
        input.removeAttribute('aria-invalid')
        input.removeAttribute('aria-describedby')
        target.textContent = ''
      }
    }
    if (!validation.ok) {
      const bad = validation.focus === 'port' ? portInput : tokenInput
      bad.focus()
      say(text('capture.ext.popup.notSavedFix'), true)
      return
    }

    // CAX-008 rule 2: a port that is replaced is explained, not silently swapped.
    const typedPort = portInput.value
    const explained = portExplanation(typedPort, state.loopbackPort)
    portInput.value = String(explained.used)
    if (explained.template !== '') {
      portError.textContent = text('capture.ext.popup.portReplaced', {
        typed: typedPort,
        used: explained.used,
      })
    }

    const token = tokenInput.value.trim()
    const port = explained.used
    const typedOrigin = originInput.value.trim()
    const origin = typedOrigin ? normalizeAppOrigin(typedOrigin) : null
    if (typedOrigin && !origin) {
      say(text('capture.ext.popup.badOrigin'), true)
      return
    }
    originInput.value = origin ?? ''
    await chrome.storage.local.set({ pairingToken: token, loopbackPort: port })
    // An emptied field goes back to the default address.
    if (origin) await chrome.storage.local.set({ appOrigin: origin })
    else await chrome.storage.local.remove('appOrigin')

    say(text('capture.ext.popup.checking'), false)
    // The service worker syncs on this change; here we only report whether the app answers.
    const next = parseStoredState(await chrome.storage.local.get(STATE_KEYS))
    const via = await checkConnection(
      {
        fetchImpl: (input, init) => fetch(input, init),
        now: () => Date.now(),
        randomBytes: (n) => crypto.getRandomValues(new Uint8Array(n)),
        extensionId: chrome.runtime.id,
      },
      next,
    )
    if (via === 'loopback-unverified') {
      say(text('capture.ext.popup.unverified'), true)
      return
    }
    // CAX-002 rule 3: "Connected" only after a real check answers.
    const answered = pairingText(via ? 'connected' : 'no-answer', port)
    say(
      text(answered.template, answered.params),
      answered.template !== 'capture.a11y.pairing.connected',
    )
  })
})

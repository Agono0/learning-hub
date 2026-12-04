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
import { formatEnd, pickLocale } from './blocked-view'
import { checkConnection } from './sync'
import { staleClipCount } from './capture'
import type { QueuedClip } from './capture'
import { renderCapabilities, renderFirstRun, wireSavePage } from './popup-access'

/**
 * The words for the template keys the a11y modules return. Which message applies is the modules'
 * decision (CAX-002: never claim a connection before the check answers); only the copy lives here.
 */
const PAIRING_TEXT: Record<string, { text: string; warn: boolean }> = {
  'capture.a11y.pairing.saved': { text: 'Saved. Checking the connection\u2026', warn: false },
  'capture.a11y.pairing.connected': { text: 'Saved. Connected to Learning HUB.', warn: false },
  'capture.a11y.pairing.noAnswer': {
    text: 'Saved, but Learning HUB did not answer. Check the token, port and address.',
    warn: true,
  },
}

/** CAX-008 rule 2: a field that fails validation says what is wrong, in words. */
const PAIRING_ERROR_TEXT: Record<string, string> = {
  'capture.a11y.pairing.tokenEmpty': 'Enter the pairing token from App Settings.',
  'capture.a11y.pairing.portRange': `The port must be a whole number from ${PORT_MIN} to ${PORT_MAX}.`,
}

const UNVERIFIED_TEXT =
  'Saved, but the app answered without proving it is Learning HUB. Update the app; if it is current, something else may be using the port. Until then the lock syncs through the verified web app or the last known lock.'

document.addEventListener('DOMContentLoaded', async () => {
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
    statusBadge.textContent = 'Active Lockdown'
    statusBadge.className = 'status-badge status-active'
    if (frictionBadge) {
      frictionBadge.textContent = 'active'
      frictionBadge.style.color = '#34d399'
    }
    activeInfo.style.display = 'block'
    endsAtSpan.textContent = formatEnd(lock.endsAt!, Date.now(), pickLocale(navigator.language))
  } else {
    statusBadge.textContent = 'Idle'
    statusBadge.className = 'status-badge status-idle'
    if (frictionBadge) {
      frictionBadge.textContent = 'off'
      frictionBadge.style.color = 'var(--muted)'
    }
  }

  let hideTimer: ReturnType<typeof setTimeout> | undefined
  function say(text: string, warn: boolean, ms = MESSAGE_MIN_VISIBLE_MS) {
    savedMsg.textContent = text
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
    const noun = staleCount === 1 ? 'clip is' : 'clips are'
    document.getElementById('stale-queue-text')!.textContent =
      `${staleCount} saved ${noun} over 90 days old and waiting. Send them?`
    stale.style.display = 'block'
    document.getElementById('stale-queue-send')?.addEventListener('click', async () => {
      await chrome.storage.local.set({ confirmStaleQueue: true })
      stale.style.display = 'none'
      say('They will go out on the next sync.', false)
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
    statusBadge.textContent = 'Idle'
    statusBadge.className = 'status-badge status-idle'
    activeInfo.style.display = 'none'
    say('Disconnected. The pairing token was removed from this browser.', false)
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
        target.textContent = PAIRING_ERROR_TEXT[error.template] ?? 'Not saved.'
      } else {
        input.removeAttribute('aria-invalid')
        input.removeAttribute('aria-describedby')
        target.textContent = ''
      }
    }
    if (!validation.ok) {
      const bad = validation.focus === 'port' ? portInput : tokenInput
      bad.focus()
      say('Not saved. Fix the field marked below.', true)
      return
    }

    // CAX-008 rule 2: a port that is replaced is explained, not silently swapped.
    const typedPort = portInput.value
    const explained = portExplanation(typedPort, state.loopbackPort)
    portInput.value = String(explained.used)
    if (explained.template !== '') {
      portError.textContent = `Port ${typedPort} is not usable; using ${explained.used}.`
    }

    const token = tokenInput.value.trim()
    const port = explained.used
    const typedOrigin = originInput.value.trim()
    const origin = typedOrigin ? normalizeAppOrigin(typedOrigin) : null
    if (typedOrigin && !origin) {
      say(
        'Not saved. Enter a full address such as https://app.example.com. Plain http works only for localhost.',
        true,
      )
      return
    }
    originInput.value = origin ?? ''
    await chrome.storage.local.set({ pairingToken: token, loopbackPort: port })
    // An emptied field goes back to the default address.
    if (origin) await chrome.storage.local.set({ appOrigin: origin })
    else await chrome.storage.local.remove('appOrigin')

    const checking = PAIRING_TEXT[pairingText('saved').template]
    say(checking.text, checking.warn)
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
      say(UNVERIFIED_TEXT, true)
      return
    }
    // CAX-002 rule 3: "Connected" only after a real check answers.
    const answered = PAIRING_TEXT[pairingText(via ? 'connected' : 'no-answer', port).template]
    say(answered.text, answered.warn)
  })
})

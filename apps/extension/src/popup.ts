import {
  STATE_KEYS,
  isLockActive,
  normalizeAppOrigin,
  normalizePort,
  parseStoredState,
} from './state'
import { formatEnd, pickLocale } from './blocked-view'
import { checkConnection } from './sync'

document.addEventListener('DOMContentLoaded', async () => {
  const tokenInput = document.getElementById('pairing-token') as HTMLInputElement
  const portInput = document.getElementById('loopback-port') as HTMLInputElement
  const originInput = document.getElementById('app-origin') as HTMLInputElement
  const form = document.getElementById('pairing-form') as HTMLFormElement
  const savedMsg = document.getElementById('saved-msg') as HTMLDivElement
  const statusBadge = document.getElementById('status-badge') as HTMLSpanElement
  const frictionBadge = document.getElementById('friction-badge') as HTMLSpanElement | null
  const activeInfo = document.getElementById('active-info') as HTMLDivElement
  const endsAtSpan = document.getElementById('ends-at') as HTMLSpanElement

  const state = parseStoredState(await chrome.storage.local.get(STATE_KEYS))
  if (state.pairingToken) tokenInput.value = state.pairingToken
  portInput.value = String(state.loopbackPort)
  if (state.appOrigin) originInput.value = state.appOrigin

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
  function say(text: string, warn: boolean, ms = 6000) {
    savedMsg.textContent = text
    savedMsg.className = warn ? 'msg warn' : 'msg'
    savedMsg.style.display = 'block'
    if (hideTimer) clearTimeout(hideTimer)
    hideTimer = setTimeout(() => {
      savedMsg.style.display = 'none'
    }, ms)
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    const token = tokenInput.value.trim()
    const port = normalizePort(portInput.value)
    portInput.value = String(port)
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
    say('Saved. Checking the connection\u2026', false)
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
    if (via === 'loopback-unverified')
      say(
        'Saved, but the app answered without proving it is Learning HUB. Update the app; if it is current, something else may be using the port. Until then the lock syncs through the verified web app or the last known lock.',
        true,
      )
    else if (via) say('Saved. Connected to Learning HUB.', false)
    else say('Saved, but Learning HUB did not answer. Check the token, port and address.', true)
  })
})

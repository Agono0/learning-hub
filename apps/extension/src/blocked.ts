/**
 * Entry for blocked.html: reads the stored lock and fills the page. The copy and the decisions
 * live in blocked-view.ts, which has no DOM and is unit-tested. No exports here, so the bundle
 * stays a plain script.
 */
import { STATE_KEYS, appOriginOf, parseStoredState } from './state'
import { buildBlockedView, pickLocale, pickReason } from './blocked-view'

async function mount(): Promise<void> {
  const state = parseStoredState(await chrome.storage.local.get(STATE_KEYS))
  const view = buildBlockedView({
    locale: pickLocale(navigator.language),
    reason: pickReason(location.search),
    lock: state.lastKnownLock,
    appOrigin: appOriginOf(state),
    now: Date.now(),
  })
  document.documentElement.lang = view.lang
  document.documentElement.dir = view.dir
  const set = (id: string, text: string) => {
    const el = document.getElementById(id)
    if (el) el.textContent = text
  }
  set('badge', view.badge)
  set('title', view.title)
  set('body', view.body)
  set('footnote', view.footnote)
  const link = document.getElementById('return') as HTMLAnchorElement | null
  if (link) {
    link.textContent = view.button
    link.href = view.href
  }
}

void mount().catch(() => {})

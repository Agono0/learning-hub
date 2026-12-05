/**
 * Entry for blocked.html: reads the stored lock and fills the page. The copy and the decisions
 * live in blocked-view.ts, which has no DOM and is unit-tested. No exports here, so the bundle
 * stays a plain script.
 */
import { STATE_KEYS, appOriginOf, parseStoredState } from './state'
import { buildBlockedView, pickReason } from './blocked-view'
import { loadLocale } from './i18n'
import { localizeDocument } from './access-text'

async function mount(): Promise<void> {
  const stored = await chrome.storage.local.get(STATE_KEYS)
  const state = parseStoredState(stored)
  // CAP-28: one locale decision for the words and the date, from the browser language or the
  // account override, never `navigator.language` on its own.
  const locale = await loadLocale(chrome.storage.local)
  const view = buildBlockedView({
    locale,
    reason: pickReason(location.search),
    lock: state.lastKnownLock,
    appOrigin: appOriginOf(state),
    now: Date.now(),
  })
  localizeDocument(document, locale)
  const set = (id: string, text: string) => {
    const el = document.getElementById(id)
    if (el) el.textContent = text
  }
  document.title = view.title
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

/**
 * The popup's access block (CAP-26): first run lines, the Save page button with the one sentence
 * explanation before the browser prompt, the denied state, and the capability table.
 */
import { accessExplanation } from '@learning-hub/core/capture/access/prompt'
import { capabilityRows, firstRunList } from '@learning-hub/core/capture/access/capability-matrix'
import { markPrivate } from '@learning-hub/core/capture/access/private-context'
import { buildSavePage, sendToFirst, versionHeaders, captureEndpoints } from './capture'
import { text } from './access-text'
import {
  ALL_SITES_PATTERN,
  loadAccess,
  originPattern,
  planSave,
  recordClip,
  requestSiteAccess,
} from './site-access'
import { DEFAULT_PORT, STATE_KEYS, appOriginOf, parseStoredState } from './state'

const byId = <T extends HTMLElement>(id: string) => document.getElementById(id) as T | null

function fillList(list: HTMLElement | null, keys: string[]) {
  if (!list) return
  list.textContent = ''
  for (const key of keys) {
    const li = document.createElement('li')
    li.textContent = text(key)
    list.appendChild(li)
  }
}

/** The capability table, from `capabilityRows`: one row per feature with a state word. */
export async function renderCapabilities(): Promise<void> {
  const table = byId<HTMLTableElement>('caps-table')
  const title = byId('caps-title')
  if (!table) return
  if (title) title.textContent = text('capture.ext.capabilities')
  const allSites = await chrome.permissions.contains({ origins: [ALL_SITES_PATTERN] })
  table.textContent = ''
  for (const row of capabilityRows({ allSites, loopback: true })) {
    const tr = document.createElement('tr')
    const name = document.createElement('th')
    name.scope = 'row'
    name.textContent = text(`capture.ext.feature.${row.feature}`)
    const detail = document.createElement('td')
    detail.className = 'detail'
    detail.textContent = row.template ? text(row.template) : ''
    const state = document.createElement('td')
    state.className = 'state'
    state.textContent = text(row.works ? 'capture.ext.state.on' : 'capture.ext.state.off')
    tr.append(name, detail, state)
    table.appendChild(tr)
  }
}

export async function renderFirstRun(): Promise<void> {
  const box = byId('first-run')
  if (!box) return
  const state = await loadAccess(chrome.storage.local)
  if (state.firstRunSeen) return
  byId('first-run-title')!.textContent = text('capture.ext.firstRunTitle')
  fillList(byId('first-run-list'), firstRunList().lines)
  byId('first-run-blocking')!.textContent = text('capture.ext.firstRunBlocking')
  const dismiss = byId<HTMLButtonElement>('first-run-dismiss')!
  dismiss.textContent = text('capture.ext.dismiss')
  dismiss.addEventListener('click', async () => {
    await chrome.storage.local.set({ firstRunSeen: true })
    box.style.display = 'none'
  })
  box.style.display = 'block'
}

/** Save page and its access ask. Returns after wiring the buttons. */
export function wireSavePage(say: (message: string, warn: boolean) => void): void {
  const saveBtn = byId<HTMLButtonElement>('save-page')
  const ask = byId('access-ask')
  const note = byId('access-note')
  const allow = byId<HTMLButtonElement>('access-allow')
  const without = byId<HTMLButtonElement>('access-without')
  const options = byId<HTMLButtonElement>('open-options')
  if (!saveBtn || !ask || !note || !allow || !without || !options) return
  saveBtn.textContent = text('capture.ext.savePage')
  allow.textContent = text('capture.ext.allow')
  without.textContent = text('capture.ext.saveWithout')
  options.textContent = text('capture.ext.openSettings')
  options.addEventListener('click', () => void chrome.runtime.openOptionsPage())

  const deps = () => ({
    store: chrome.storage.local,
    permissions: chrome.permissions,
    now: Date.now(),
  })
  const activeTab = async () => (await chrome.tabs.query({ active: true, currentWindow: true }))[0]

  const showNote = (message: string) => {
    note.textContent = message
    note.style.display = 'block'
  }

  async function save(tab: { url?: string; title?: string; incognito?: boolean }) {
    const stored = parseStoredState(await chrome.storage.local.get(STATE_KEYS))
    const bases = captureEndpoints(stored.loopbackPort || DEFAULT_PORT, appOriginOf(stored))
    const incognito = tab.incognito === true
    const req = buildSavePage({
      url: tab.url,
      title: tab.title,
      incognito,
      clientId: `clip-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    })
    const sent = req
      ? await sendToFirst(fetch, bases, req, versionHeaders(chrome.runtime.getManifest().version))
      : null
    if (!sent) {
      say(text('capture.ext.notSaved'), true)
      return
    }
    await recordClip(chrome.storage.local, { url: tab.url, incognito }, Date.now())
    const mark = markPrivate({ incognito })
    say(
      mark.badgeTemplate === null ? text('capture.ext.saved') : text('capture.ext.savedPrivate'),
      false,
    )
  }

  saveBtn.addEventListener('click', async () => {
    const tab = await activeTab()
    if (!tab) return
    note.style.display = 'none'
    const plan = await planSave(deps(), tab)
    if (plan.step === 'ask') {
      // CPA-002: our one sentence and the four exclusions come first, then the browser's own prompt.
      const explanation = accessExplanation(plan.origin)
      byId('access-origin')!.textContent = text('capture.ext.askingFor', { origin: plan.origin })
      byId('access-action')!.textContent = text(explanation.action)
      fillList(byId('access-excludes'), explanation.excludes)
      ask.style.display = 'block'
      allow.focus()
      return
    }
    if (plan.step === 'suppressed') {
      showNote(text('capture.ext.suppressed', { date: new Date(plan.until).toLocaleDateString() }))
    }
    await save(tab)
  })

  allow.addEventListener('click', async () => {
    const tab = await activeTab()
    if (!tab) return
    // The browser prompt is opened by this click and no other.
    const result = await requestSiteAccess(deps(), tab, 'user-action')
    ask.style.display = 'none'
    if (result.kind === 'denied') {
      showNote(
        result.suppressedNow
          ? text('capture.ext.suppressed', {
              date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString(),
            })
          : text(result.template),
      )
    }
    await save(tab)
    const stored = await loadAccess(chrome.storage.local)
    // Active tab mode keeps nothing: the click grant is used once and given back.
    if (result.kind === 'granted' && stored.mode === 'active-tab') {
      await chrome.permissions.remove({ origins: [originPattern(result.origin)] })
    }
    await renderCapabilities()
  })

  without.addEventListener('click', async () => {
    const tab = await activeTab()
    ask.style.display = 'none'
    if (tab) await save(tab)
  })
}

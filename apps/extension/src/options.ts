/**
 * The options page (CAP-25): the three access modes, the allow list with a clip count per site, the
 * all-sites confirmation, the shortcut check and the version with its update state.
 */
import {
  accessModes,
  allowList,
  shortcutEdit,
  versionState,
  wideningConfirmation,
  type SiteAccess,
} from '@learning-hub/core/capture/extension-settings'
import { SAVE_PAGE_COMMAND, shortcutState } from '@learning-hub/core/capture/access/commands'
import { privatePolicy } from '@learning-hub/core/capture/access/private-context'
import { localizeDocument, text } from './access-text'
import { LOCALE_OVERRIDE_KEY, currentLocale, loadLocale } from './i18n'
import {
  loadAccess,
  optionRows,
  removeAllSites,
  removeSite,
  setAccessMode,
  type AccessState,
} from './site-access'

const byId = <T extends HTMLElement>(id: string) => document.getElementById(id) as T

function say(message: string, warn = false) {
  const el = byId('status')
  el.textContent = message
  el.className = warn ? 'status warn' : 'status'
}

const deps = () => ({ store: chrome.storage.local, permissions: chrome.permissions })

function renderModes(state: AccessState) {
  const box = byId('modes')
  box.textContent = ''
  for (const mode of accessModes()) {
    const label = document.createElement('label')
    label.className = 'mode'
    const input = document.createElement('input')
    input.type = 'radio'
    input.name = 'access-mode'
    input.value = mode
    input.checked = state.mode === mode
    input.addEventListener('change', () => void chooseMode(mode))
    label.append(input, ` ${text(`capture.ext.options.mode.${mode}`)}`)
    box.appendChild(label)
  }
}

async function chooseMode(next: SiteAccess) {
  const confirmation = wideningConfirmation(next)
  const panel = byId('all-sites-confirm')
  if (confirmation.confirm && confirmation.template !== null) {
    // The confirmation names what it means before the browser is asked.
    byId('all-sites-text').textContent = text(confirmation.template)
    panel.style.display = 'block'
    byId<HTMLButtonElement>('all-sites-yes').focus()
    return
  }
  panel.style.display = 'none'
  const result = await setAccessMode(deps(), next, false)
  if (!result.ok) say(text('capture.ext.options.allSitesRefused'), true)
  await render()
}

async function render() {
  const state = await loadAccess(chrome.storage.local)
  byId('title').textContent = text('capture.ext.options.title')
  byId('access-title').textContent = text('capture.ext.options.access')
  renderModes(state)

  byId('sites-title').textContent = text('capture.ext.options.sites')
  const rows = optionRows(state)
  const counts = allowList(rows.map((row) => ({ site: row.origin, clips: row.clips })))
  const list = byId('sites')
  list.textContent = ''
  rows.forEach((row, index) => {
    const li = document.createElement('li')
    const info = document.createElement('div')
    const name = document.createElement('div')
    name.textContent = counts.rows[index]?.site ?? row.origin
    const meta = document.createElement('div')
    meta.className = 'meta'
    const clips = counts.rows[index]?.clips ?? 0
    const clipText =
      clips === 1
        ? text('capture.ext.options.clipsOne')
        : text('capture.ext.options.clips', { count: clips })
    const last =
      row.lastClipAt === null
        ? text('capture.ext.options.noClip')
        : text('capture.ext.options.lastClip', {
            date: new Date(row.lastClipAt).toLocaleDateString(currentLocale()),
          })
    meta.textContent = `${clipText}, ${last}`
    info.append(name, meta)
    const remove = document.createElement('button')
    remove.type = 'button'
    remove.className = 'secondary'
    remove.textContent = text('capture.ext.options.remove')
    remove.setAttribute('aria-label', `${text('capture.ext.options.remove')} ${row.origin}`)
    remove.addEventListener('click', async () => {
      const result = await removeSite(deps(), row.origin)
      say(text(result.template))
      await render()
    })
    li.append(info, remove)
    list.appendChild(li)
  })
  byId('sites-empty').textContent = rows.length === 0 ? text('capture.ext.options.noSites') : ''
  const removeAllBtn = byId<HTMLButtonElement>('remove-all')
  removeAllBtn.textContent = text('capture.ext.options.removeAll')
  removeAllBtn.disabled = rows.length === 0
  byId('remove-all-note').textContent = text('capture.ext.options.removeAllNote')

  byId('shortcut-title').textContent = text('capture.ext.options.shortcut')
  byId('shortcut-label').textContent = text('capture.ext.options.shortcutNew')
  byId('shortcut-check').textContent = text('capture.ext.options.shortcutCheck')
  byId('shortcut-open').textContent = text('capture.ext.options.shortcutOpen')
  const commands = (await chrome.commands.getAll()) ?? []
  const current = commands.find((c) => c.name === SAVE_PAGE_COMMAND.name)?.shortcut ?? ''
  const shown = shortcutState(current === '' ? null : current)
  byId('shortcut-current').textContent = text(shown.template, shown.params)

  const installed = chrome.runtime.getManifest().version
  const version = versionState(installed, state.latestVersion)
  byId('version-title').textContent = text('capture.ext.options.version')
  byId('version-check').textContent = text('capture.ext.options.versionCheck')
  byId('version-line').textContent = version.updateAvailable
    ? text('capture.ext.options.versionUpdate', { installed, latest: state.latestVersion ?? '' })
    : state.versionCheckedAt === null
      ? text('capture.ext.options.versionUnchecked', { installed })
      : text('capture.ext.options.versionCurrent', {
          installed,
          date: new Date(state.versionCheckedAt).toLocaleDateString(currentLocale()),
        })

  // CAP-28: the language row. "Browser language" is the default; an explicit choice is the
  // override the sync can also fill from the account setting.
  byId('language-title').textContent = text('capture.ext.options.language')
  byId('language-label').textContent = text('capture.ext.options.language')
  byId('language-body').textContent = text('capture.ext.options.languageBody')
  const language = byId<HTMLSelectElement>('language')
  const auto = language.querySelector('option[value="auto"]')
  if (auto) auto.textContent = text('capture.ext.options.languageAuto')
  const override = (await chrome.storage.local.get([LOCALE_OVERRIDE_KEY]))[LOCALE_OVERRIDE_KEY]
  language.value = override === 'ar' || override === 'en' ? override : 'auto'

  const policy = privatePolicy()
  byId('private-title').textContent = text('capture.ext.options.private')
  byId('private-body').textContent = policy.explainedInOptions
    ? text('capture.ext.options.privateBody')
    : ''
}

document.addEventListener('DOMContentLoaded', async () => {
  await loadLocale(chrome.storage.local)
  localizeDocument(document)
  await render()

  byId<HTMLSelectElement>('language').addEventListener('change', async (event) => {
    const value = (event.target as HTMLSelectElement).value
    if (value === 'ar' || value === 'en') {
      await chrome.storage.local.set({ [LOCALE_OVERRIDE_KEY]: value })
    } else {
      await chrome.storage.local.remove(LOCALE_OVERRIDE_KEY)
    }
    // The page re-reads its own words: the choice has to be visible where it was made.
    await loadLocale(chrome.storage.local)
    localizeDocument(document)
    await render()
  })

  byId<HTMLButtonElement>('all-sites-yes').textContent = text('capture.ext.options.confirm')
  byId<HTMLButtonElement>('all-sites-no').textContent = text('capture.ext.options.cancel')
  byId('all-sites-yes').addEventListener('click', async () => {
    const result = await setAccessMode(deps(), 'all-sites', true)
    byId('all-sites-confirm').style.display = 'none'
    if (!result.ok) say(text('capture.ext.options.allSitesRefused'), true)
    await render()
  })
  byId('all-sites-no').addEventListener('click', async () => {
    byId('all-sites-confirm').style.display = 'none'
    await render()
  })

  byId('remove-all').addEventListener('click', async () => {
    const result = await removeAllSites(deps())
    say(text('capture.ext.options.removedAll', { count: result.removed }))
    await render()
  })

  byId('shortcut-check').addEventListener('click', async () => {
    const commands = (await chrome.commands.getAll()) ?? []
    const current = commands.find((c) => c.name === SAVE_PAGE_COMMAND.name)?.shortcut ?? ''
    // The conflict source is the browser's own list: every other command's shortcut.
    const taken = commands
      .filter((c) => c.name !== SAVE_PAGE_COMMAND.name)
      .map((c) => c.shortcut ?? '')
      .filter((key) => key !== '')
    const next = byId<HTMLInputElement>('shortcut-input').value
    const result = shortcutEdit(current, next, taken)
    if (result.conflict !== null) {
      say(text('capture.ext.options.shortcutConflict', { key: result.conflict }), true)
    } else if (result.accepted) {
      say(text('capture.ext.options.shortcutFree'))
    }
  })
  byId('shortcut-open').addEventListener('click', () => {
    void chrome.tabs.create({ url: 'chrome://extensions/shortcuts' })
  })

  byId('version-check').addEventListener('click', async () => {
    try {
      const result = await chrome.runtime.requestUpdateCheck()
      await chrome.storage.local.set({
        versionCheckedAt: Date.now(),
        latestVersion: result.status === 'update_available' ? (result.version ?? null) : null,
      })
      await render()
    } catch {
      say(text('capture.ext.options.versionFailed'), true)
    }
  })
})

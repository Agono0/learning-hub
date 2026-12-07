/**
 * The browser panel answers with decisions, not with restated rules, so the tests assert them
 * across the cases that decide an install: too few visits, the third visit, an installed app, a
 * dismissal inside and outside the ninety-day hold, a development build, and an unpaired extension.
 */
import { describe, expect, it } from 'vitest'
import { renderMessage } from '@learning-hub/core/i18n/message'
import { createAppTranslator } from '@/lib/app-translator'
import '../src/components/shared-lane-catalogs'
import {
  browserFacts,
  browserSummary,
  defaultBrowserCase,
  installPromptReason,
  type BrowserCase,
} from '@/lib/platform-browser-facts'

const base: BrowserCase = defaultBrowserCase()

/** The reader's language, built the way the panel builds it: the lane is loaded, English is asked for. */
const t = createAppTranslator('en', 'auto')

/** One fact's answer as the panel writes it. */
const value = (input: BrowserCase, key: string): string => {
  const fact = browserFacts(input).find((entry) => entry.key === key)
  return fact === undefined ? '' : renderMessage(fact.value, t.t)
}

/** The install-prompt sentence alone, the way the panel writes it. */
const reason = (input: BrowserCase): string => renderMessage(installPromptReason(input), t.t)

describe('installPromptReason', () => {
  it('waits for the third visit', () => {
    expect(reason({ ...base, visits: 2 })).toContain('it takes 3 visits')
    expect(reason({ ...base, visits: 3 })).toContain('Allowed')
  })

  it('refuses once the app is installed', () => {
    expect(reason({ ...base, visits: 9, installed: true })).toBe(
      'Refused: the app is already installed.',
    )
  })

  it('holds a dismissal for ninety days and releases it after that', () => {
    expect(reason({ ...base, visits: 9, dismissedDaysAgo: 10 })).toContain(
      'a dismissal holds for 90 days',
    )
    expect(reason({ ...base, visits: 9, dismissedDaysAgo: 90 })).toContain('Allowed')
  })
})

describe('browserFacts', () => {
  it('never blocks content with the prompt and shows its own affordance once', () => {
    const prompt = value({ ...base, visits: 3 }, 'install-prompt')
    expect(prompt).toContain('Allowed')
    expect(prompt).toContain('never blocks content')
    expect(prompt).toContain('at most 1 time per device')
  })

  it('declares the manifest it installs', () => {
    expect(value(base, 'manifest')).toBe('Learning HUB, standalone, icons at 192 and 512 pixels.')
  })

  it('registers the worker in production only and never caches authenticated data', () => {
    expect(value(base, 'worker')).toContain('The service worker registers')
    expect(value(base, 'worker')).toContain('reload-toast')
    expect(value(base, 'worker')).toContain('never caches authenticated data')
    expect(value({ ...base, dev: true }, 'worker')).toContain('does not register')
  })

  it('never forces a reload mid-edit and offers an update-now prompt for a critical update', () => {
    const activation = value(base, 'worker-activation')
    expect(activation).toContain('never forces a reload')
    expect(activation).toContain('update-now-prompt')
  })

  it('queues or clears an offline action and localizes the offline page', () => {
    const offline = value(base, 'offline')
    expect(offline).toContain('queue-or-clear-offline-state')
    expect(offline).toContain('unavailable-state')
    expect(offline).toContain('localized')
  })

  it('never assumes periodic sync and syncs on next open without it', () => {
    const sync = value(base, 'background-sync')
    expect(sync).toContain('never assumed')
    expect(sync).toContain('sync-on-next-open')
  })

  it('keeps push subscriptions local and removes both records on unsubscribe', () => {
    const push = value(base, 'push')
    expect(push).toContain('never syncs or exports')
    expect(push).toContain('server-record and browser-subscription')
  })

  it('says a session-only install is session-only and that eviction needs re-authentication', () => {
    const session = value(base, 'session-only')
    expect(session).toContain('persistent-with-persistence-path')
    expect(session).toContain('re-authenticate and re-sync')
    expect(session).toContain('nothing pretends data is still there')
  })

  it('never blocks a session on presentation and never takes a wake lock outside one', () => {
    const focus = value(base, 'focus')
    expect(focus).toContain('never block it')
    expect(focus).toContain('never taken')
  })

  it('clears a copied secret after sixty seconds', () => {
    expect(value(base, 'clipboard')).toContain('after 60 seconds')
  })

  it('treats File System Access and window controls overlay as optional', () => {
    const enhancement = value(base, 'enhancement')
    expect(enhancement).toContain('File System Access API is optional')
    expect(enhancement).toContain('window controls overlay is optional')
  })

  it('opens an out-of-scope link in a browser tab and leaves server data on uninstall', () => {
    const scope = value(base, 'scope')
    expect(scope).toContain('browser-tab')
    expect(scope).toContain('leaves server data alone')
  })

  it('shows a pairing state when the extension is unpaired and never shames a blocked page', () => {
    const unpaired = value({ ...base, unpaired: true }, 'extension-blocking')
    expect(unpaired).toContain('pairing-state')
    expect(unpaired).toContain('declarative-net-request')
    expect(unpaired).toContain('never shames')
    expect(value({ ...base, unpaired: false }, 'extension-blocking')).not.toContain('pairing-state')
  })

  it('records no browsing history and clears rules when a session ends', () => {
    const history = value(base, 'extension-history')
    expect(history).toContain('never recorded')
    expect(history).toContain('clear fully when it ends')
  })

  it('goes passive when the shell is unreachable and re-syncs before enforcing an update', () => {
    const unreachable = value(base, 'extension-unreachable')
    expect(unreachable).toContain('passive-no-new-blocks')
    expect(unreachable).toContain('re-syncs before enforcing')
  })

  it('uploads to the store from CI artifacts and keeps one data model', () => {
    const tooling = value(base, 'tooling')
    expect(tooling).toContain('CI artifacts, not local builds')
    expect(tooling).toContain('same local database')
  })
})

describe('browserSummary', () => {
  it('carries every line with the rule that produced it, and no duplicate keys', () => {
    const summary = browserSummary(base, t.t)
    const facts = browserFacts(base)
    for (const fact of facts) {
      expect(summary).toContain(
        `${renderMessage(fact.label, t.t)}: ${renderMessage(fact.value, t.t)}`,
      )
      expect(renderMessage(fact.value, t.t).trim()).not.toBe('')
      expect(fact.rule.trim()).not.toBe('')
    }
    const keys = facts.map((fact) => fact.key)
    expect(new Set(keys).size).toBe(keys.length)
  })
})

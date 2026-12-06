/**
 * The pill's dismissal rule, pinned as a pure function plus the wiring that uses it.
 *
 * The inline banner was the only dismissible notice about the connection, and it is the one that
 * leaves in the dedupe. Losing the control to save a banner is not a trade worth making, so the
 * rule moves here: dismissible for the session, and a dismissed pill returns when the state
 * changes, because "you are offline" and "cannot reach the server" are different messages and a
 * person who dismissed one has not dismissed the other.
 */
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { bannerVisible } from '@/components/ReachabilityBanner'
import { bannerMessage } from '@/lib/reachability'
import { fileURLToPath } from 'node:url'

const WEB = resolve(dirname(fileURLToPath(import.meta.url)), '..')

// Resolved from the catalog rather than typed out, so a fixture here cannot drift from what the pill
// actually says. `bannerVisible` only asks whether there is a line at all, so a stale constant would
// pass this file and prove nothing.
const { t } = createTranslator('en')
const OFFLINE = t(bannerMessage('offline', 0)?.key as string)
const UNREACHABLE = t(bannerMessage('unreachable', 0)?.key as string)

describe('the pill can be dismissed for the session', () => {
  it('shows when there is something to say and nobody has dismissed it', () => {
    expect(bannerVisible(OFFLINE, 'offline', null)).toBe(true)
    expect(bannerVisible(UNREACHABLE, 'unreachable', null)).toBe(true)
  })

  it('stays dismissed across a re-render', () => {
    // The same inputs are what a re-render hands it, and it answers the same way twice.
    expect(bannerVisible(OFFLINE, 'offline', 'offline')).toBe(false)
    expect(bannerVisible(OFFLINE, 'offline', 'offline')).toBe(false)
  })

  it('comes back when the state changes, so a dismissal is not a mute', () => {
    expect(bannerVisible(UNREACHABLE, 'unreachable', 'offline')).toBe(true)
    expect(bannerVisible(OFFLINE, 'offline', 'unreachable')).toBe(true)
  })

  it('comes back in a new session, which starts with nothing dismissed', () => {
    expect(bannerVisible(OFFLINE, 'offline', null)).toBe(true)
  })

  it('stays hidden when there is nothing to say, dismissed or not', () => {
    expect(bannerVisible(null, 'online', null)).toBe(false)
    expect(bannerVisible(null, 'online', 'offline')).toBe(false)
  })
})

describe('the pill uses that rule and has a way to dismiss it', () => {
  const source = readFileSync(join(WEB, 'src/components/ReachabilityBanner.tsx'), 'utf8')

  it('decides visibility with the rule, not inline', () => {
    expect(source).toContain('bannerVisible(')
    expect(source).toContain('dismissedFor')
    expect(source).toContain('setDismissedFor')
  })

  it('offers a dismiss control with a label a screen reader can read', () => {
    expect(source).toContain('onClick={() => setDismissedFor(state)}')
    expect(source).toContain('aria-label={dismiss}')
  })

  it('takes the label from the existing strings, so no new translation key is added', () => {
    expect(source).toContain("from '@/ui/offline-banner-strings'")
    expect(source).toContain('offlineBannerTexts(')
  })
})

/**
 * The failure panel answers with decisions, not with restated rules, so the tests assert the
 * decisions across the cases a person can actually be in: a permission refused twice, a crash loop,
 * a launch that keeps crashing, a background job failing, a platform at its floor, one step behind
 * it, and below it.
 */
import { describe, expect, it } from 'vitest'
import { renderMessage } from '@learning-hub/core/i18n/message'
import { createAppTranslator } from '@/lib/app-translator'
import '../src/components/shared-lane-catalogs'
import {
  defaultFailureCase,
  failureFacts,
  failureSummary,
  standingFailureRules,
  versionFloor,
  type FailureCase,
} from '@/lib/platform-failure-facts'

const base: FailureCase = defaultFailureCase('2026-12-03')

/** The reader's language, built the way the panel builds it: the lane is loaded, English is asked for. */
const t = createAppTranslator('en', 'auto')

/** One fact's answer as the panel writes it. */
const value = (input: FailureCase, key: string): string => {
  const fact = failureFacts(input).find((entry) => entry.key === key)
  return fact === undefined ? '' : renderMessage(fact.value, t.t)
}

/** One standing rule's answer as the panel writes it. */
const ruleValue = (key: string): string => {
  const fact = standingFailureRules().find((entry) => entry.key === key)
  return fact === undefined ? '' : renderMessage(fact.value, t.t)
}

describe('failureFacts', () => {
  it('escalates a refused permission once, then links to Settings, then goes quiet', () => {
    expect(value({ ...base, bleDenialsThisSession: 0 }, 'ble-denial')).toBe(
      'Ask again once, with the reason for the ask.',
    )
    expect(value({ ...base, bleDenialsThisSession: 1 }, 'ble-denial')).toBe(
      'Ask again once, with the reason for the ask.',
    )
    expect(value({ ...base, bleDenialsThisSession: 2 }, 'ble-denial')).toBe(
      'Stop asking and link straight to Settings.',
    )
    expect(value({ ...base, bleDenialsThisSession: 3 }, 'ble-denial')).toBe(
      'Stay quiet for the rest of this session.',
    )
  })

  it('allows one local-network banner a day and refuses the second', () => {
    expect(value(base, 'ios-banner')).toContain('One banner with a Settings link.')
    expect(value({ ...base, iosBannerLastShownDay: '2026-12-03' }, 'ios-banner')).toContain(
      'No second banner today',
    )
    expect(value({ ...base, iosBannerLastShownDay: '2026-12-02' }, 'ios-banner')).toContain(
      'One banner with a Settings link.',
    )
  })

  it('offers safe mode at three crashes in five minutes and not at two', () => {
    expect(value({ ...base, crashesLastFiveMinutes: 2 }, 'crash-loop')).toBe(
      'Runs normally; safe mode needs three crashes in five minutes.',
    )
    expect(value({ ...base, crashesLastFiveMinutes: 3 }, 'crash-loop')).toBe(
      'Safe mode is offered: sync and discovery stop.',
    )
  })

  it('relaunches once after a launch crash and then stays closed, with safe mode at three', () => {
    expect(value({ ...base, launchCrashesLastMinute: 1 }, 'launch-crashes')).toContain(
      'Relaunch once',
    )
    expect(value({ ...base, launchCrashesLastMinute: 2 }, 'launch-crashes')).toContain(
      'Stay closed and show the report',
    )
    expect(value({ ...base, launchCrashesLastMinute: 3 }, 'launch-crashes')).toContain(
      'Safe mode: plugins, sync, indexing off, and editing still works',
    )
  })

  it('says nothing left a device on its own, and names what a report may hold', () => {
    expect(value(base, 'crash-upload')).toContain('Stays on the device')
    expect(value(base, 'crash-fields')).toBe('stack-frames, device-class, os-version, app-version')
  })

  it('does not blank the app when one pane fails, and keeps the actions that pane offers', () => {
    expect(value(base, 'boundary')).toBe(
      'The app does not blank. The pane offers retry or report-via-diagnostics and keeps unsaved input.',
    )
  })

  it('raises one in-app notice after three background failures, naming the cause class', () => {
    expect(value({ ...base, backgroundFailuresInARow: 2 }, 'background-failures')).toBe(
      'No notice yet; it takes three in a row.',
    )
    expect(value({ ...base, backgroundFailuresInARow: 3 }, 'background-failures')).toBe(
      'One in-app notice, naming the cause: network, battery-restrictions, account.',
    )
  })

  it('keeps the last good state through a crash mid-write, and keeps edits from the first change', () => {
    expect(value(base, 'vault-write')).toContain('write-temp-then-rename')
    expect(value(base, 'vault-write')).toContain('a torn file is not possible')
    expect(value(base, 'recovery-buffer')).toContain('from the first change')
  })

  it('requires consent, keeps usernames out, and purges queued reports on opt-out', () => {
    expect(value(base, 'report-consent')).toBe(
      'Required; no usernames go in a report; turning it off deletes what is queued.',
    )
    expect(value(base, 'diagnostics-bundle')).toContain('Capped at 25 MB')
  })

  it('answers the version question against each platform floor', () => {
    expect(versionFloor('android', 33)).toBe(29)
    expect(versionFloor('browser', 120)).toBe(118)
    expect(value({ ...base, platform: 'android', version: 29 }, 'version-support')).toBe(
      'Supported. The floor is Android API level 29.',
    )
    expect(
      value(
        { ...base, platform: 'android', version: 28, endsSoonDate: '2027-06-30' },
        'version-support',
      ),
    ).toBe(
      'One step behind: warned, with support ending 2027-06-30. Reading and export keep working.',
    )
    expect(value({ ...base, platform: 'android', version: 27 }, 'version-support')).toContain(
      'this is the final version for this platform',
    )
  })

  it('never blocks reading or export at end of support', () => {
    expect(value(base, 'end-of-support')).toBe('Never blocks reading or export; both keep working.')
  })
})

describe('standingFailureRules', () => {
  it('offers a feature on capability and never on a user-agent string', () => {
    const rule = ruleValue('capability-not-version')
    expect(rule).toContain('Follows what the platform can do')
    expect(rule?.value).toContain('it may not')
  })

  it('explains an unsupported browser and a browser with JavaScript off', () => {
    const rule = ruleValue('unsupported-browser')
    expect(rule).toContain('notice-with-download-links-core-reading')
    expect(rule?.value).toContain('explanation-page')
  })

  it('warns and runs on an unknown Linux distribution rather than refusing', () => {
    const rule = ruleValue('unknown-linux')
    expect(rule).toContain('warn-and-run')
  })

  it('installs no system daemons and offers a setup card where mDNS is missing', () => {
    const rule = ruleValue('system-services')
    expect(rule).toContain('None installed')
    expect(rule?.value).toContain('setup-card-with-fallback')
  })
})

describe('failureSummary', () => {
  it('carries every line with the rule that produced it, and no duplicate keys', () => {
    const summary = failureSummary(base, t.t)
    const facts = [...failureFacts(base), ...standingFailureRules()]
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

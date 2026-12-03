import { describe, expect, it } from 'vitest'
import {
  LOG_KEEPS_OUT,
  LOG_LIMITS,
  LOG_RETENTION_DAYS,
  crashReport,
  debugOnSharedDevice,
  logLimits,
  personLogView,
  retentionDrop,
  searchQueryLine,
  supportReadLog,
} from '../src/vault/logs'

describe('log limits', () => {
  it('states the six things a log cannot promise', () => {
    expect(logLimits()).toEqual(LOG_LIMITS)
    expect(LOG_LIMITS.length).toBe(6)
    expect(LOG_RETENTION_DAYS).toBe(30)
  })

  it('keeps the eight things out by construction', () => {
    expect(LOG_KEEPS_OUT).toEqual([
      'value',
      'title',
      'fileName',
      'note',
      'body',
      'message',
      'query',
      'length',
    ])
  })
})

describe('crashReport', () => {
  it('holds four fields, no item id and is never sent on its own', () => {
    const report = crashReport({ consented: true })
    expect(report.fields).toEqual(['appVersion', 'platform', 'stack', 'sessionId'])
    expect(report.holdsAnItemId).toBe(false)
    expect(report.sentAutomatically).toBe(false)
    expect(report.personSeesTheTextFirst).toBe(true)
    expect(report.declinedReportStored).toBe(false)
  })
})

describe('supportReadLog', () => {
  it('needs the consent and records what was read', () => {
    expect(supportReadLog({ consentActive: false }).allowed).toBe(false)
    expect(supportReadLog({ consentActive: false }).recordsWhatWasRead).toBe(false)
    const allowed = supportReadLog({ consentActive: true })
    expect(allowed.allowed).toBe(true)
    expect(allowed.recordsWhatWasRead).toBe(true)
    expect(allowed.fiveFieldsAndDebugOnly).toBe(true)
    expect(allowed.consentEndsWithTheSession).toBe(true)
    expect(allowed.revocableAtOnce).toBe(true)
  })
})

describe('searchQueryLine', () => {
  it('carries a count and no query text', () => {
    const line = searchQueryLine({ actorId: 'p1', at: '2026-12-02T00:00:00Z', resultCount: 4.6 })
    expect(line.action).toBe('vault.search')
    expect(line.resultCode).toBe('results:5')
    expect(Object.values(line).join(' ')).not.toMatch(/query/i)
    expect(Object.keys(line).sort()).toEqual(['action', 'actorId', 'at', 'itemId', 'resultCode'])
    expect(searchQueryLine({ actorId: 'p1', at: 't', resultCount: -3 }).resultCode).toBe(
      'results:0',
    )
  })
})

describe('debugOnSharedDevice', () => {
  it('refuses the debug log while the shared setting is on', () => {
    const refused = debugOnSharedDevice({ sharedSettingOn: true })
    expect(refused.refused).toBe(true)
    expect(refused.namesTheSharedSetting).toBe(true)
    expect(refused.theFiveFieldsStillRecorded).toBe(true)
    expect(refused.clearingTheSettingRestoresTheLog).toBe(false)
    expect(debugOnSharedDevice({ sharedSettingOn: false }).refused).toBe(false)
  })
})

describe('retentionDrop', () => {
  it('keeps a line under thirty days and drops it at thirty', () => {
    expect(retentionDrop({ daysOld: 29 }).kept).toBe(true)
    expect(retentionDrop({ daysOld: 30 }).kept).toBe(false)
    expect(retentionDrop({ daysOld: 30 }).retentionDays).toBe(LOG_RETENTION_DAYS)
  })
})

describe('personLogView', () => {
  it('reads newest first with no unlock needed', () => {
    const view = personLogView()
    expect(view.newestFirst).toBe(true)
    expect(view.plainWordsFromAFixedList).toBe(true)
    expect(view.copyAllowed).toBe(true)
    expect(view.needsAnUnlock).toBe(false)
    expect(view.ownDeviceOnly).toBe(true)
  })
})

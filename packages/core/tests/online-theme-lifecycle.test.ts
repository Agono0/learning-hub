/** Update, rollback, deprecation and forking (MKT-702 to MKT-704). */
import { describe, expect, it } from 'vitest'
import {
  CHECK_INTERVAL_MS,
  DEPRECATION_WITHDRAW_MS,
  ROLLBACK_DAYS,
  applyMode,
  applyUpdate,
  browseView,
  canWithdrawDeprecation,
  deleteIndependence,
  fork,
  pageNotice,
  pullFromOriginal,
  rollback,
  rollbackAvailable,
  shouldCheck,
  validSuccessor,
  type InstalledTheme,
  type ThemeMeta,
} from '../src/online/theme-lifecycle'
import type { Origin } from '../src/online/license'

const NOW = Date.parse('2026-12-01T00:00:00Z')
const DAY = 86_400_000

const installed: InstalledTheme = {
  id: 'calm-exams',
  version: '1.2.0',
  autoUpdate: true,
  previousVersion: '1.1.0',
  previousExpiresAt: NOW + 10 * DAY,
}

const meta: ThemeMeta = {
  id: 'calm-exams',
  publisherKey: 'key-1',
  status: 'published',
  deprecationReason: null,
  successorId: null,
  deprecatedAt: null,
  removedByModeration: false,
}

const origin: Origin = {
  itemId: 'calm-exams',
  version: 2,
  license: 'CC-BY-4.0',
  authorKey: 'key-1',
  authorName: 'Ahmed',
}

describe('which update applies on its own', () => {
  it('applies a patch or minor automatically only when the user allowed it', () => {
    expect(applyMode(installed, 'patch')).toBe('auto')
    expect(applyMode({ ...installed, autoUpdate: false }, 'minor')).toBe('ask')
  })

  it('never applies a major automatically', () => {
    expect(applyMode(installed, 'major')).toBe('ask')
    expect(applyMode({ ...installed, autoUpdate: false }, 'major')).toBe('ask')
  })
})

describe('applying an update', () => {
  it('keeps the replaced version for thirty days', () => {
    const check = applyUpdate({
      installed,
      bump: 'minor',
      nextVersion: '1.3.0',
      failingPair: null,
      now: NOW,
    })
    expect(check.applied).toBe(true)
    expect(check.keptVersion).toBe('1.2.0')
    expect(check.keptUntil).toBe(NOW + ROLLBACK_DAYS * DAY)
  })

  it('does not apply an update that fails contrast and names the pair', () => {
    const check = applyUpdate({
      installed,
      bump: 'patch',
      nextVersion: '1.2.1',
      failingPair: 'text-strong on hub-bg',
      now: NOW,
    })
    expect(check).toEqual({
      applied: false,
      failingPair: 'text-strong on hub-bg',
      keptVersion: null,
      keptUntil: null,
    })
  })

  it('checks for updates at most once a day', () => {
    expect(shouldCheck(null, NOW)).toBe(true)
    expect(shouldCheck(NOW, NOW + 3_600_000)).toBe(false)
    expect(shouldCheck(NOW, NOW + CHECK_INTERVAL_MS)).toBe(true)
  })
})

describe('rollback', () => {
  it('restores tokens and the print set together', () => {
    expect(rollback(installed, NOW)).toEqual({
      ok: true,
      restores: ['tokens', 'printSet'],
      version: '1.1.0',
    })
  })

  it('refuses once the window has passed', () => {
    expect(rollbackAvailable(installed, NOW + 11 * DAY)).toBe(false)
    expect(rollback(installed, NOW + 11 * DAY)).toEqual({ ok: false, restores: [], version: null })
  })

  it('refuses when nothing was kept', () => {
    const fresh: InstalledTheme = { ...installed, previousVersion: null, previousExpiresAt: null }
    expect(rollback(fresh, NOW).ok).toBe(false)
  })
})

describe('deprecation and removal', () => {
  it('keeps a deprecated theme listed and installable with a reason', () => {
    const deprecated: ThemeMeta = {
      ...meta,
      status: 'deprecated',
      deprecationReason: 'Replaced by a calmer set',
      successorId: 'calm-2',
      deprecatedAt: NOW,
    }
    expect(browseView(deprecated)).toEqual({
      listed: true,
      installable: true,
      badge: 'deprecated',
      reason: 'Replaced by a calmer set',
      successorId: 'calm-2',
    })
  })

  it('hides a removed theme from browse and stops new installs', () => {
    const view = browseView({ ...meta, status: 'removed' })
    expect(view.listed).toBe(false)
    expect(view.installable).toBe(false)
  })

  it('shows the moderation reason instead of the publisher reason', () => {
    const view = browseView({ ...meta, status: 'removed', removedByModeration: true })
    expect(view.reason).toBe('moderation')
  })

  it('keeps resolving tokens for existing pages, with an editor only notice', () => {
    expect(pageNotice({ ...meta, status: 'removed' })).toEqual({
      resolvesTokens: true,
      editModeOnly: true,
      visible: true,
    })
    expect(pageNotice(meta).visible).toBe(false)
  })

  it('allows withdrawing a deprecation within seven days only', () => {
    const deprecated: ThemeMeta = { ...meta, status: 'deprecated', deprecatedAt: NOW }
    expect(canWithdrawDeprecation(deprecated, NOW + 6 * DAY)).toBe(true)
    expect(canWithdrawDeprecation(deprecated, NOW + DEPRECATION_WITHDRAW_MS + 1)).toBe(false)
  })

  it('requires a published successor from the same publisher', () => {
    const successor = { id: 'calm-2', publisherKey: 'key-1', status: 'published' as const }
    expect(validSuccessor(meta, successor)).toBe(true)
    expect(validSuccessor(meta, { ...successor, publisherKey: 'key-2' })).toBe(false)
    expect(validSuccessor(meta, { ...successor, status: 'removed' })).toBe(false)
    expect(validSuccessor(meta, null)).toBe(false)
  })
})

describe('forking', () => {
  it('takes a new id and derives the credit', () => {
    const result = fork({ original: meta, origin, license: 'CC-BY-4.0', newId: 'calm-fork' })
    expect(result).toEqual({
      ok: true,
      fork: {
        id: 'calm-fork',
        forkedFrom: 'calm-exams',
        license: 'CC-BY-4.0',
        credit: { authorKey: 'key-1', authorName: 'Ahmed', itemId: 'calm-exams', version: 2 },
      },
    })
  })

  it('refuses the original id', () => {
    expect(fork({ original: meta, origin, license: 'CC0', newId: 'calm-exams' })).toEqual({
      ok: false,
      reason: 'same_id',
    })
  })

  it('refuses a licence that forbids derivatives', () => {
    const arr: Origin = { ...origin, license: 'ARR' }
    expect(fork({ original: meta, origin: arr, license: 'CC-BY-4.0', newId: 'x' })).toEqual({
      ok: false,
      reason: 'licence_forbids_derivatives',
    })
  })

  it('never inherits updates and never breaks the other side', () => {
    expect(pullFromOriginal()).toEqual({ automatic: false, requiresDiff: true })
    expect(deleteIndependence()).toEqual({ originalSurvives: true, forkSurvives: true })
  })
})

import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import { fileURLToPath } from 'node:url'

const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')

/**
 * Visual check of the SyncDiagnosticsPanel on /settings/developer (PR #423, spec
 * 12-history-sync HIS-049): the panel reads GET /api/sync?view=diagnostics and renders a
 * healthy report, a failed-sync report and a never-synced empty state. FIXTURES (mocked):
 * /api/sync returns a synthetic diagnostics view per state; /api/workspaces returns an
 * empty list so the developer tokens studio above the panel stays quiet. No real sync,
 * no network beyond the local server. Developer text stays English (HIS-049); the AR
 * passes only flip the document to RTL. Covers light and dark. Screenshots land in
 * visual-out/ and are uploaded as a CI artifact.
 */
const OUT = path.resolve(WEB, 'visual-out')
mkdirSync(OUT, { recursive: true })

const json = (status: number, body: unknown) => ({
  status,
  contentType: 'application/json',
  body: JSON.stringify(body),
})

const BASE_STATUS = {
  lastAttemptAt: '2026-12-01T07:30:00.000Z',
  lastAttemptAction: 'push',
  lastSuccessAt: '2026-12-01T07:30:00.000Z',
  keyVersion: 3,
  encryptionEnabled: true,
  provider: 'local-first-cloud',
}

function diagnostics(state: 'healthy' | 'error' | 'empty') {
  if (state === 'empty') {
    return {
      generatedAt: '2026-12-01T08:00:00.000Z',
      provider: 'local-first-cloud',
      encryptionEnabled: false,
      keyVersion: null,
      revision: null,
      lastSyncedAt: null,
      status: {
        state: 'never',
        lastAttemptAt: null,
        lastAttemptAction: null,
        lastSuccessAt: null,
        lastError: null,
        keyVersion: null,
        encryptionEnabled: false,
        provider: 'local-first-cloud',
        recentErrors: [],
      },
      pendingChanges: null,
      lastPush: null,
      lastMerge: null,
      mergeTotals: { reports: 0, failures: 0, conflicts: 0 },
      recentConflicts: [],
    }
  }
  const failed = state === 'error'
  return {
    generatedAt: '2026-12-01T08:00:00.000Z',
    provider: 'local-first-cloud',
    encryptionEnabled: true,
    keyVersion: 3,
    revision: 'rev-9f2c1ab4',
    lastSyncedAt: failed ? '2026-12-01T06:00:00.000Z' : '2026-12-01T07:30:00.000Z',
    status: {
      ...BASE_STATUS,
      state: failed ? 'error' : 'success',
      lastSuccessAt: failed ? '2026-12-01T06:00:00.000Z' : '2026-12-01T07:30:00.000Z',
      lastError: failed
        ? { at: '2026-12-01T07:30:00.000Z', code: 'push_rejected', message: 'stale revision' }
        : null,
      recentErrors: failed
        ? [
            { at: '2026-12-01T07:30:00.000Z', code: 'push_rejected', message: 'stale revision' },
            { at: '2026-12-01T07:15:00.000Z', code: 'network_offline', message: 'fetch failed' },
          ]
        : [],
    },
    pendingChanges: failed ? 14 : 0,
    lastPush: failed
      ? null
      : { at: '2026-12-01T07:30:00.000Z', payloadBytes: 18432, tables: { cards: 12, notes: 3 } },
    lastMerge: {
      id: 'merge-01',
      at: Date.parse('2026-12-01T07:00:00.000Z'),
      source: 'push',
      ok: !failed,
      tablesProcessed: 2,
      inserted: 9,
      updated: 4,
      tombstoned: 1,
      rescheduledCards: 2,
      error: failed ? 'merge refused: checksum mismatch' : null,
      details: [
        { table: 'cards', inserted: 7, updated: 3, tombstoned: 1, conflicts: 0, durationMs: 12 },
        { table: 'notes', inserted: 2, updated: 1, tombstoned: 0, conflicts: 1, durationMs: 4 },
      ],
    },
    mergeTotals: { reports: 3, failures: failed ? 1 : 0, conflicts: 1 },
    recentConflicts: [],
  }
}

const EXPECT: Record<string, { visible: string[]; absent?: string[] }> = {
  healthy: { visible: ['Last sync succeeded', 'Last push', 'Last merge into this device'] },
  error: {
    visible: ['Last sync failed', 'push_rejected', 'Recent errors (2)'],
  },
  empty: { visible: ['Never synced', 'unknown (never synced)'], absent: ['Last push'] },
}

async function openPanel(page: Page, state: 'healthy' | 'error' | 'empty', arabic: boolean) {
  await page.context().addInitScript((ar) => {
    window.localStorage.setItem('lh-onboarding-dismissed', '1')
    if (ar) window.localStorage.setItem('language.locale', '"ar"')
  }, arabic)
  await page.route('**/api/sync**', (r) =>
    r.fulfill(json(200, { ok: true, diagnostics: diagnostics(state) })),
  )
  await page.route('**/api/workspaces**', (r) => r.fulfill(json(200, { ok: true, workspaces: [] })))
  await page.goto('/settings/developer')
  await page.getByText('Show sync diagnostics').click()
}

async function shootStates(page: Page, state: 'healthy' | 'error' | 'empty', arabic: boolean) {
  const base = `sync-diagnostics-${state}`
  const theme = (dark: boolean) =>
    page.evaluate((d) => document.documentElement.classList.toggle('dark', d), dark)
  const shot = async (name: string) => {
    await page.waitForTimeout(400)
    await page.screenshot({ path: path.join(OUT, `${name}.png`) })
  }

  for (const text of EXPECT[state]!.visible) {
    await expect(page.getByText(text, { exact: false }).first()).toBeVisible({ timeout: 30000 })
  }
  for (const text of EXPECT[state]!.absent ?? []) {
    await expect(page.getByText(text, { exact: false })).toHaveCount(0)
  }
  if (arabic) {
    expect(await page.evaluate(() => document.documentElement.dir)).toBe('rtl')
  }

  await theme(false)
  await shot(`${base}-light${arabic ? '-rtl' : ''}`)
  await theme(true)
  await shot(`${base}-dark${arabic ? '-rtl' : ''}`)
}

test.describe('sync diagnostics panel states', () => {
  for (const state of ['healthy', 'error', 'empty'] as const) {
    test(`renders the ${state} report in English`, async ({ page }) => {
      await openPanel(page, state, false)
      await shootStates(page, state, false)
    })
    test(`renders the ${state} report in Arabic RTL`, async ({ page }) => {
      await openPanel(page, state, true)
      await shootStates(page, state, true)
    })
  }
})

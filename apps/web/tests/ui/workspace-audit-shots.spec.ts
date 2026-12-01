/**
 * Workspace audit screen with the integrity panel (L5c, spec 11 PRM-043, PRM-045), in English and
 * Arabic (RTL). One workspace for the whole file: the shards share a database and the workspace
 * count is capped, so nothing here creates one per test.
 *
 * The workspace and a few events are written straight into the throwaway database the test server
 * runs on; everything the page shows after that goes through the real routes.
 *
 * Screenshots go to ui-screenshots/l5c-audit/, which CI uploads as an artifact.
 */
import { readdirSync, statSync } from 'node:fs'
import path from 'node:path'
import { test, expect } from '@playwright/test'
import { appendAuditEvent, createWorkspace, getOwnerActorId, initDb } from '@learning-hub/db'

const OUT = 'ui-screenshots/l5c-audit'

function cloneDb(): string {
  const dir = path.resolve(process.cwd(), '../../data/test-dbs')
  const files = readdirSync(dir)
    .filter((f) => f.startsWith('ui-smoke-') && f.endsWith('.db'))
    .map((f) => ({ f, t: statSync(path.join(dir, f)).mtimeMs }))
    .sort((a, b) => b.t - a.t)
  if (!files[0]) throw new Error('no ui-smoke database')
  return path.join(dir, files[0].f)
}

test.describe.configure({ mode: 'serial' })

test.beforeAll(async () => {
  const db = await initDb({ path: cloneDb() })
  const owner = getOwnerActorId({ db })
  if (!owner) throw new Error('no paired owner')
  const created = createWorkspace(
    {
      name: 'Audit shots',
      slug: `audit-shots-${Date.now().toString(36)}`,
      creatorId: owner,
      creatorEmail: 'owner@example.com',
      creatorLanguage: 'en',
    },
    { db },
  )
  const ws = created.workspaceId
  appendAuditEvent(db, {
    workspaceId: ws,
    actor: owner,
    action: 'member.role.changed',
    target: 'm-2',
    oldValue: 'viewer',
    newValue: 'editor',
  })
  appendAuditEvent(db, {
    workspaceId: ws,
    actor: owner,
    action: 'grant.created',
    target: 'page-1',
    targetTitle: 'Weekly plan',
    newValue: { principal: 'm-2', role: 'editor' },
  })
  appendAuditEvent(db, {
    workspaceId: ws,
    actor: 'system',
    action: 'audit.retention_run',
    target: ws,
    surfaceDetail: 'audit-retention',
  })
  for (let i = 0; i < 6; i += 1) {
    appendAuditEvent(db, {
      workspaceId: ws,
      actor: owner,
      action: 'denied',
      target: 'audit.export',
      capabilityId: 'audit.read',
    })
  }
})

for (const locale of ['en', 'ar'] as const) {
  test(`audit screen with integrity panel (${locale})`, async ({ page }) => {
    await page.addInitScript((l) => {
      window.localStorage.setItem('lh-onboarding-dismissed', '1')
      window.localStorage.setItem('lh-theme', 'dark')
      window.localStorage.setItem('language.locale', JSON.stringify(l))
    }, locale)
    await page.goto('/workspace-audit')
    const verify = page.getByRole('button', {
      name: locale === 'en' ? 'Check integrity' : 'افحص السلامة',
    })
    await expect(verify).toBeVisible({ timeout: 30_000 })
    await verify.click()
    await expect(
      page.getByText(locale === 'en' ? /No gaps or edits found/ : /لم يظهر أي نقص أو تعديل/),
    ).toBeVisible()
    await page
      .getByLabel(locale === 'en' ? 'Name for this filter' : 'اسم هذا المرشح')
      .fill('Grants')
    await page
      .getByRole('button', { name: locale === 'en' ? 'Save current filter' : 'احفظ المرشح الحالي' })
      .click()
    await expect(
      page.getByRole('button', { name: locale === 'en' ? 'Use Grants' : 'استخدم Grants' }),
    ).toBeVisible()
    if (locale === 'ar') await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    await page.screenshot({ path: `${OUT}/audit-${locale}.png`, fullPage: true })
  })
}

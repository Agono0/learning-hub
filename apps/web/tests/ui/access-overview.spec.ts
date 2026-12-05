/**
 * /access - "what I can reach" (spec 11.103, PRM-1070 to PRM-1079), rendered in English and Arabic
 * RTL at desktop and phone widths.
 *
 * The page, the route and the database are real: the spec seeds one page workspace with a folder,
 * two pages inside it and one deny row into the smoke clone, then walks the screen a person walks.
 * Screenshots go to ui-screenshots/l5-access-overview/ (CI uploads them as an artifact).
 *
 * The clipping assertion is the point of the render: a row, a badge or a long Arabic sentence that
 * runs past the viewport fails the test instead of shipping.
 */
import { readdirSync, statSync } from 'node:fs'
import path from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import Database from 'better-sqlite3'

const OUT = 'ui-screenshots/l5-access-overview'
const ROOT = path.resolve(__dirname, '../../../..')

/**
 * The workspace this spec lives in.
 *
 * It is a well-formed id on purpose. The app takes the first page workspace it can see as the
 * active one (`NotificationDigest.tsx`'s `activeWorkspaceId`, which falls back to
 * `workspaces[0].id`), so a fixture row whose id was not a 26-character ULID became every later
 * spec's workspaceId in the shard, and every page load posted it to a route that refuses it.
 * 174 rejections in one shard, none in the shard where this spec does not run (#3386).
 */
const FIXTURE_WORKSPACE_ID = '01J9ZQ8K2M4N6P8R0S2T4V6W8X'

function newestClone(): string {
  const dir = path.join(ROOT, 'data', 'test-dbs')
  const files = readdirSync(dir)
    .filter((f) => f.startsWith('ui-smoke-') && f.endsWith('.db'))
    .map((f) => path.join(dir, f))
    .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)
  if (files.length === 0)
    throw new Error('no ui-smoke clone found: run the UI suite webServer first')
  return files[0]!
}

/**
 * Undo `seed`. One clone serves the whole shard (`workers: 1, fullyParallel: false`), so a row left
 * behind is a row the next spec walks into.
 */
function clean(): void {
  const db = new Database(newestClone())
  try {
    db.prepare('DELETE FROM page_share_grants WHERE page_id IN (?, ?, ?)').run(
      'pg-folder',
      'pg-inside',
      'pg-root',
    )
    db.prepare('DELETE FROM workspace_pages WHERE workspace_id = ?').run(FIXTURE_WORKSPACE_ID)
    db.prepare('DELETE FROM page_workspace_members WHERE workspace_id = ?').run(
      FIXTURE_WORKSPACE_ID,
    )
    db.prepare('DELETE FROM page_workspaces WHERE id = ?').run(FIXTURE_WORKSPACE_ID)
  } finally {
    db.close()
  }
}

test.afterAll(clean)

function seed(): { workspaceName: string } {
  clean()
  const db = new Database(newestClone())
  try {
    const owner = db.prepare('SELECT actor_id FROM owner_identity LIMIT 1').get() as
      { actor_id: string } | undefined
    if (!owner) throw new Error('the smoke clone has no paired owner')
    const actor = owner.actor_id
    const now = Date.now()
    const workspaceName = 'Access fixture'
    db.prepare(
      'INSERT INTO page_workspaces (id, name, region, created_at) VALUES (?, ?, ?, ?)',
    ).run(FIXTURE_WORKSPACE_ID, workspaceName, 'us', now)
    db.prepare(
      'INSERT INTO page_workspace_members (workspace_id, principal_id, role, state, added_at) VALUES (?, ?, ?, ?, ?)',
    ).run(FIXTURE_WORKSPACE_ID, actor, 'editor', 'active', now)
    const page = db.prepare(
      'INSERT INTO workspace_pages (id, workspace_id, parent_id, kind, title, properties, position, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    )
    page.run('pg-folder', FIXTURE_WORKSPACE_ID, null, 'doc', 'Reading folder', '{}', 'a', now, now)
    page.run(
      'pg-inside',
      FIXTURE_WORKSPACE_ID,
      'pg-folder',
      'doc',
      'Inside the folder',
      '{}',
      'a',
      now,
      now,
    )
    page.run('pg-root', FIXTURE_WORKSPACE_ID, null, 'doc', 'Root page', '{}', 'b', now, now)
    db.prepare(
      'INSERT INTO page_share_grants (page_id, principal_id, level, role, scope, effect, principal_kind, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    ).run('pg-root', actor, 'view', 'viewer', 'page', 'deny', 'user', null, now)
    return { workspaceName }
  } finally {
    db.close()
  }
}

async function open(page: Page, locale: 'en' | 'ar', width: number) {
  await page.setViewportSize({ width, height: 900 })
  await page.addInitScript((l) => {
    window.localStorage.setItem('lh-onboarding-dismissed', '1')
    window.localStorage.setItem('lh-theme', 'dark')
    window.localStorage.setItem('language.locale', JSON.stringify(l))
  }, locale)
  await page.goto('/access')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('dir', locale === 'ar' ? 'rtl' : 'ltr')
}

async function noClipping(page: Page, label: string) {
  const overflow = await page.evaluate(() => {
    const root = document.documentElement
    const wide: string[] = []
    for (const el of Array.from(document.querySelectorAll('main *'))) {
      const r = (el as HTMLElement).getBoundingClientRect()
      if (r.width === 0) continue
      if (r.right > root.clientWidth + 1 || r.left < -1) {
        wide.push(`${el.tagName.toLowerCase()}.${(el as HTMLElement).className}`.slice(0, 80))
      }
    }
    return { scroll: root.scrollWidth, client: root.clientWidth, wide: wide.slice(0, 5) }
  })
  expect(overflow.scroll, `${label}: page scrolls horizontally`).toBeLessThanOrEqual(
    overflow.client + 1,
  )
  expect(overflow.wide, `${label}: elements past the viewport`).toEqual([])
}

for (const locale of ['en', 'ar'] as const) {
  for (const width of [1280, 390]) {
    test(`access overview renders in ${locale} at ${width}px`, async ({ page }) => {
      const { workspaceName } = seed()
      await open(page, locale, width)

      const row = page.getByRole('article').filter({ hasText: workspaceName })
      await expect(row).toBeVisible()
      // The count is grants: the denied root page is not counted, the folder and its page are.
      await expect(row).toContainText('2')
      await page.screenshot({ path: `${OUT}/overview-${locale}-${width}.png`, fullPage: true })
      await noClipping(page, `overview ${locale} ${width}`)

      await row.getByRole('button').click()
      await expect(page.getByRole('heading', { name: /folder|مجلد/i }).first()).toBeVisible()
      await page.screenshot({ path: `${OUT}/items-${locale}-${width}.png`, fullPage: true })
      await noClipping(page, `items ${locale} ${width}`)

      await page
        .getByRole('button', { name: /only items i can change|العناصر اللي أقدر أعدّلها/i })
        .click()
      await page.screenshot({ path: `${OUT}/manage-${locale}-${width}.png`, fullPage: true })
      await noClipping(page, `manage ${locale} ${width}`)
    })
  }
}

import { expect, test, type Page } from '@playwright/test'

/**
 * L1 screen: the block editor that now edits a page body. Filled, empty, loading and error, in both
 * themes and in Arabic RTL. Shots go to ui-screenshots/ as
 * l1-block-editor-<state>-<light|dark>[-rtl].png, beside the other UI evidence.
 *
 * Reduced motion is emulated for every shot, so a screenshot cannot catch a transition.
 */

const SHOTS = 'ui-screenshots'

const EN = {
  blocks: 'Page blocks',
  start: 'Start writing. Enter makes it the first block.',
  loading: 'Loading blocks…',
}

const AR = {
  blocks: 'كتل الصفحة',
  start: 'ابدأ الكتابة. اضغط Enter لتصبح أول كتلة.',
  loading: 'جارٍ تحميل الكتل…',
  newPage: 'صفحة جديدة',
}

async function paint(page: Page, theme: 'light' | 'dark', rtl = false) {
  await page.evaluate(
    ({ dark, rightToLeft }) => {
      document.documentElement.classList.toggle('dark', dark)
      document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
      document.documentElement.dir = rightToLeft ? 'rtl' : 'ltr'
    },
    { dark: theme === 'dark', rightToLeft: rtl },
  )
}

async function shot(page: Page, name: string) {
  await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true })
}

/** A workspace with one live page open. */
async function openPage(page: Page, workspace: string, title: string) {
  await page.goto('/p', { waitUntil: 'domcontentloaded' })
  page.once('dialog', (dialog) => dialog.accept(workspace))
  await page.getByRole('button', { name: 'New workspace', exact: true }).click()
  await expect(page.getByLabel('Workspace', { exact: true })).not.toHaveValue('', {
    timeout: 20000,
  })
  await page.getByRole('button', { name: 'New page', exact: true }).click()
  await page.getByTestId('new-page-starter-blank').click() // the starter picker asks first
  await expect(page.getByLabel('Title', { exact: true })).toBeVisible({ timeout: 25000 })
  await page.getByLabel('Title', { exact: true }).fill(title)
}

async function writeBody(page: Page, lines: string[], _region: string) {
  const rows = page.getByRole('textbox', { name: 'paragraph block', exact: true })
  await rows.first().fill(lines[0])
  if (lines.length > 1) {
    // The first Enter turns the draft row into block one, and each later Enter splits a new row
    // off the end. The first row stays mounted through its own save, so typing at once is kept.
    const created = page.waitForResponse(
      (response) => response.request().method() === 'PATCH' && /\/blocks/.test(response.url()),
    )
    await page.keyboard.press('Enter')
    await created
    for (const line of lines.slice(1)) {
      // Wait for the split row to exist before typing into it: typing into the row that is about to
      // be replaced loses the line, and the next assertion then finds one row instead of two.
      const before = await rows.count()
      await page.keyboard.press('Enter')
      await expect(rows).toHaveCount(before + 1, { timeout: 15000 })
      await page.keyboard.type(line)
    }
  }
  // Typed text lives in each textarea's value, not in the section's text content.
  await expect(rows).toHaveCount(lines.length)
  for (const [index, line] of lines.entries()) await expect(rows.nth(index)).toHaveValue(line)
}

/** Saving the page clears the unsaved-changes guard, so a reload cannot be blocked by it. */
async function savePage(page: Page) {
  await page.getByRole('button', { name: 'Save page', exact: true }).click()
  await expect(page.locator('p[role=status]').filter({ hasText: 'Page saved.' })).toBeVisible({
    timeout: 25000,
  })
}

test('block editor filled and empty, light and dark', async ({ page }) => {
  test.setTimeout(180_000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openPage(page, 'Blocks workspace', 'خطة / Plan')
  await writeBody(page, ['Kickoff notes', 'Second line'], EN.blocks)

  for (const theme of ['light', 'dark'] as const) {
    await paint(page, theme)
    await expect(page.getByRole('region', { name: EN.blocks, exact: true })).toContainText(
      'Kickoff notes',
    )
    await shot(page, `l1-block-editor-filled-${theme}`)
  }

  // The typed title is an unsaved page change, and leaving it asks to discard it. Save first.
  await page.getByRole('button', { name: 'Save page', exact: true }).click()
  await expect(page.getByText('Page saved.', { exact: true })).toBeVisible({ timeout: 25000 })

  // A fresh page has no blocks: the first row is where writing starts.
  await page.getByRole('button', { name: 'New page', exact: true }).click()
  await page.getByTestId('new-page-starter-blank').click() // the starter picker asks first
  await expect(page.getByLabel('Title', { exact: true })).toHaveValue('Untitled page', {
    timeout: 25000,
  })
  for (const theme of ['light', 'dark'] as const) {
    await paint(page, theme)
    await expect(page.getByPlaceholder(EN.start, { exact: true })).toBeVisible()
    await shot(page, `l1-block-editor-empty-${theme}`)
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('block editor loading and error states', async ({ page }) => {
  test.setTimeout(180_000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openPage(page, 'Blocks states', 'States page')
  await savePage(page)

  await page.route('**/api/pages/*/blocks*', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 4000))
    await route.continue()
  })
  await page.reload({ waitUntil: 'domcontentloaded' })
  await expect(page.getByText(EN.loading, { exact: true })).toBeVisible()
  for (const theme of ['light', 'dark'] as const) {
    await paint(page, theme)
    await shot(page, `l1-block-editor-loading-${theme}`)
  }
  await expect(page.getByText(EN.loading, { exact: true })).toBeHidden({ timeout: 20000 })
  await page.unroute('**/api/pages/*/blocks*')

  await page.route('**/api/pages/*/blocks*', (route) =>
    route.fulfill({ status: 500, json: { error: 'The blocks could not be loaded.' } }),
  )
  await page.reload({ waitUntil: 'domcontentloaded' })
  // The app shell also has assertive live regions with role=alert; this one is the block surface's.
  await expect(page.locator('section[aria-label="Page blocks"] p[role="alert"]')).toContainText(
    "Couldn't load this. Wait a moment and try again. If it keeps failing, try again in a few minutes.",
  )
  for (const theme of ['light', 'dark'] as const) {
    await paint(page, theme)
    await shot(page, `l1-block-editor-error-${theme}`)
  }
})

test('block editor in Arabic RTL', async ({ page }) => {
  test.setTimeout(180_000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openPage(page, 'كتل عربية', 'خطة / Plan')
  await writeBody(page, ['Kickoff notes', 'السطر الثاني'], EN.blocks)
  await savePage(page)

  await page.context().addInitScript(() => {
    window.localStorage.setItem('language.locale', JSON.stringify('ar'))
  })
  await page.reload({ waitUntil: 'domcontentloaded' })
  await expect(page.getByRole('region', { name: AR.blocks, exact: true })).toContainText(
    'Kickoff notes',
  )

  for (const theme of ['light', 'dark'] as const) {
    await paint(page, theme, true)
    await expect(page.getByRole('region', { name: AR.blocks, exact: true })).toBeVisible()
    await shot(page, `l1-block-editor-filled-${theme}-rtl`)
  }

  // The locale is Arabic now, so the button answers to its Arabic name.
  await page.getByRole('button', { name: AR.newPage, exact: true }).click()
  await expect(page.getByPlaceholder(AR.start, { exact: true })).toBeVisible({ timeout: 25000 })
  for (const theme of ['light', 'dark'] as const) {
    await paint(page, theme, true)
    await shot(page, `l1-block-editor-empty-${theme}-rtl`)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
})

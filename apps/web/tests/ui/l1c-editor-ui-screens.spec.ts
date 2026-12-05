import { expect, test, type Page } from '@playwright/test'

/**
 * L1c screens: the block surface with its slash menu, autoformat, handle menu, table, flashcards,
 * callout, quote and undo, in light, dark and Arabic RTL. One workspace for the whole file (the
 * shards share a database with a workspace cap), so the tests run in order on one page.
 *
 * Shots go to ui-screenshots/ as l1c-editor-<state>-<light|dark>[-rtl].png. Reduced motion is on.
 */

const SHOTS = 'ui-screenshots'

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

const patched = (page: Page) =>
  page.waitForResponse(
    (response) => response.request().method() === 'PATCH' && /\/blocks/.test(response.url()),
    { timeout: 20000 },
  )

test.describe.serial('l1c editor surface', () => {
  let page: Page

  test.beforeAll(async ({ browser }) => {
    page = await browser.newPage()
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/p', { waitUntil: 'domcontentloaded' })
    page.once('dialog', (dialog) => dialog.accept('L1c workspace'))
    await page.getByRole('button', { name: 'New workspace', exact: true }).click()
    await expect(page.getByLabel('Workspace', { exact: true })).not.toHaveValue('', {
      timeout: 20000,
    })
    await page.getByRole('button', { name: 'New page', exact: true }).click()
    await page.getByTestId('new-page-starter-blank').click() // the starter picker asks first
    await expect(page.getByLabel('Title', { exact: true })).toBeVisible({ timeout: 25000 })
    await page.getByLabel('Title', { exact: true }).fill('L1c page')
    const first = page.getByRole('textbox', { name: 'paragraph block', exact: true }).first()
    await first.fill('Study notes')
    const created = patched(page)
    await page.keyboard.press('Enter')
    await created
    // The first Enter makes block one; the second splits a new row off its end. A key pressed while
    // the row is still re-rendering from its save is lost, so press again until the row exists.
    const rows = page.getByRole('textbox', { name: 'paragraph block', exact: true })
    await expect(async () => {
      if ((await rows.count()) < 2) await page.keyboard.press('Enter')
      await expect(rows).toHaveCount(2, { timeout: 2000 })
    }).toPass({ timeout: 20000 })
  })

  test.afterAll(async () => {
    await page.close()
  })

  test('slash menu opens, filters and makes a table', async () => {
    const rows = page.getByRole('textbox', { name: 'paragraph block', exact: true })
    await expect(rows).toHaveCount(2, { timeout: 15000 })
    await rows.nth(1).click()
    await page.keyboard.type('/tab')
    const menu = page.getByRole('listbox', { name: 'Add a block' })
    await expect(menu).toBeVisible()
    await expect(menu.getByRole('option', { name: 'Table' })).toBeVisible()
    await paint(page, 'light')
    await shot(page, 'l1c-editor-slash-light')
    await paint(page, 'dark')
    await shot(page, 'l1c-editor-slash-dark')
    const done = patched(page)
    await page.keyboard.press('Enter')
    await done
    await expect(page.getByRole('group', { name: 'Table', exact: true })).toBeVisible()
    await expect(page.getByRole('textbox', { name: 'Row 1, column 1' })).toBeVisible()
  })

  test('the table takes text, Tab moves and adds a row', async () => {
    await page.getByRole('textbox', { name: 'Row 1, column 1' }).fill('Term')
    await page.keyboard.press('Tab')
    await page.keyboard.type('Meaning')
    await page.keyboard.press('Tab')
    await page.keyboard.type('FSRS')
    await page.keyboard.press('Tab')
    await page.keyboard.type('Scheduler')
    const grown = patched(page)
    await page.keyboard.press('Tab')
    await grown
    // The caret is in the new row: what is typed next lands there.
    await page.keyboard.type('Spaced')
    await expect(page.getByRole('textbox', { name: 'Row 3, column 1' })).toHaveValue('Spaced')
    await expect(page.getByRole('textbox', { name: 'Row 2, column 2' })).toHaveValue('Scheduler')
  })

  test('autoformat turns prefixes into blocks and flashcards add a card', async () => {
    const lastParagraph = page.getByRole('textbox', { name: 'paragraph block', exact: true }).last()
    await lastParagraph.click()
    await page.keyboard.type('/flash')
    const done = patched(page)
    await page.keyboard.press('Enter')
    await done
    await page.getByRole('button', { name: 'Add card', exact: true }).click()
    await page.getByRole('textbox', { name: 'Front 1' }).fill('Capital of France')
    await page.getByRole('textbox', { name: 'Back 1' }).fill('Paris')
    const saved = patched(page)
    await page.getByRole('textbox', { name: 'Back 1' }).blur()
    await saved

    const paragraph = page.getByRole('textbox', { name: 'paragraph block', exact: true }).last()
    await paragraph.click()
    const quote = patched(page)
    await page.keyboard.type('> ')
    await quote
    await expect(page.getByRole('textbox', { name: 'quote block' })).toBeVisible()
    await page.keyboard.type('Learning is retrieval')
    const split = patched(page)
    await page.keyboard.press('Enter')
    await split
    const callout = patched(page)
    await page.keyboard.type('!> ')
    await callout
    await expect(page.getByRole('combobox', { name: 'Callout kind' })).toBeVisible()
    await page.keyboard.type('Review daily')
    await page.getByRole('combobox', { name: 'Callout kind' }).selectOption('tip')
    await expect(page.getByRole('combobox', { name: 'Callout kind' })).toHaveValue('tip')

    for (const theme of ['light', 'dark'] as const) {
      await paint(page, theme)
      await shot(page, `l1c-editor-blocks-${theme}`)
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  })

  test('the handle menu turns a block into another type, and undo brings it back', async () => {
    const quote = page.getByRole('textbox', { name: 'quote block' })
    await quote.hover()
    const row = page.locator('li[data-block-type="quote"]')
    await row.getByRole('button', { name: 'Block options' }).click()
    await expect(page.getByRole('menu', { name: 'Block options' })).toBeVisible()
    await paint(page, 'light')
    await shot(page, 'l1c-editor-handle-light')
    const turned = patched(page)
    await page.getByRole('menuitem', { name: 'Heading 2', exact: true }).click()
    await turned
    await expect(page.locator('li[data-block-type="heading"]')).toHaveCount(1)
    const undone = patched(page)
    await page.getByRole('button', { name: 'Undo', exact: true }).click()
    await undone
    await expect(page.locator('li[data-block-type="quote"]')).toHaveCount(1)
    await expect(page.locator('li[data-block-type="heading"]')).toHaveCount(0)
  })

  test('Escape selects a block and Delete removes it, undo restores it', async () => {
    const quote = page.getByRole('textbox', { name: 'quote block' })
    await quote.click()
    await page.keyboard.press('Escape')
    await expect(page.locator('li[data-block-type="quote"][aria-selected="true"]')).toHaveCount(1)
    const removed = patched(page)
    await page.keyboard.press('Delete')
    await removed
    await expect(page.locator('li[data-block-type="quote"]')).toHaveCount(0)
    const back = patched(page)
    await page.getByRole('button', { name: 'Undo', exact: true }).click()
    await back
    await expect(page.locator('li[data-block-type="quote"]')).toHaveCount(1)
  })

  test('the same page in Arabic RTL', async () => {
    const saveButton = page.getByRole('button', { name: 'Save page', exact: true })
    await saveButton.click()
    await expect(page.locator('p[role=status]').filter({ hasText: 'Page saved.' })).toBeVisible({
      timeout: 25000,
    })
    await page.context().addInitScript(() => {
      window.localStorage.setItem('language.locale', JSON.stringify('ar'))
    })
    await page.reload({ waitUntil: 'domcontentloaded' })
    await expect(page.getByRole('region', { name: 'كتل الصفحة', exact: true })).toContainText(
      'Study notes',
      { timeout: 25000 },
    )
    for (const theme of ['light', 'dark'] as const) {
      await paint(page, theme, true)
      await shot(page, `l1c-editor-blocks-${theme}-rtl`)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      )
    }
  })
})

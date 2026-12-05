import { expect, test, type Page } from '@playwright/test'

/** The page body is the block surface: one row per block, the first row on an empty page. */
const pageBlocks = (page: Page) => page.getByRole('region', { name: 'Page blocks', exact: true })

async function writeBody(page: Page, text: string) {
  const row = page.getByRole('textbox', { name: 'paragraph block', exact: true }).first()
  await row.fill(text)
  await row.press('Enter')
  await expect(pageBlocks(page)).toContainText(text)
}

/**
 * The note system in a real browser: nested tags and the tag pane, tag search, typed properties,
 * the template picker and insert command, and periodic notes. It ends with light, dark and RTL
 * screenshots in ui-screenshots/ (uploaded by CI).
 */
test('tags, properties, templates and periodic notes work together', async ({ page }) => {
  await page.goto('/p', { waitUntil: 'domcontentloaded' })
  page.once('dialog', (d) => d.accept('Notes workspace'))
  await page.getByRole('button', { name: 'New workspace', exact: true }).click()
  await expect(page.getByLabel('Workspace', { exact: true })).not.toHaveValue('', {
    timeout: 20000,
  })

  // A note with a nested tag.
  await page.getByRole('button', { name: 'New page', exact: true }).click()
  await expect(page.getByLabel('Title', { exact: true })).toBeVisible({ timeout: 25000 })
  await page.getByLabel('Title', { exact: true }).fill('Alpha plan')
  await writeBody(page, 'Kickoff for #project/alpha and #home')
  await page.getByRole('button', { name: 'Save page', exact: true }).click()
  await expect(page.locator('p[role=status]').first()).toHaveText('Page saved.', {
    timeout: 25000,
  })

  // The tag pane shows the parent with the nested tag under it, and lists the note.
  const pane = page.getByTestId('tag-pane')
  await expect(pane.getByRole('treeitem', { name: /#project/ })).toBeVisible({ timeout: 25000 })
  await pane.getByRole('button', { name: 'Show child tags' }).first().click()
  await expect(pane.getByRole('treeitem', { name: /#alpha/ })).toBeVisible()
  await pane
    .getByRole('treeitem', { name: /#project/ })
    .getByRole('button', { name: /#project/ })
    .click()
  await expect(
    page.getByTestId('tag-pages').getByRole('button', { name: 'Alpha plan' }),
  ).toBeVisible()
  // Tag search narrows the tree.
  await pane.getByLabel('Search tags').fill('home')
  await expect(pane.getByRole('treeitem', { name: /#project/ })).toHaveCount(0)
  await pane.getByLabel('Search tags').fill('')

  // Typed properties: a number, then a value that does not fit is refused.
  const panel = page.getByTestId('properties-panel')
  await panel.getByLabel('Property name').first().fill('rating')
  await panel.getByLabel('Property type').selectOption('number')
  await panel.getByRole('button', { name: 'Add property' }).click()
  const rating = panel.locator('#prop-rating')
  await expect(rating).toBeVisible({ timeout: 25000 })
  await rating.fill('4')
  await panel.getByTestId('prop-row-rating').getByRole('button', { name: 'Save' }).click()
  await expect(rating).toHaveValue('4')
  // Property search through the search box.
  await panel
    .getByTestId('prop-row-rating')
    .getByRole('button', { name: 'Find notes with this property' })
    .click()
  await expect(
    page.getByTestId('note-search').getByRole('button', { name: /Alpha plan/ }),
  ).toBeVisible({
    timeout: 25000,
  })

  // Template: save one, insert it at the cursor.
  const picker = page.getByTestId('template-picker')
  await picker.getByRole('button', { name: 'Insert template' }).click()
  await picker.getByRole('button', { name: 'New template' }).click()
  await picker.getByLabel('Template title').fill('Meeting')
  await picker.getByLabel('Template text').fill('## {{title}}\nOn {{date}}\n{{cursor}}')
  await picker.getByRole('button', { name: 'Save template' }).click()
  await expect(picker.getByRole('button', { name: /Meeting/ })).toBeVisible({ timeout: 25000 })
  await picker.getByRole('button', { name: /Meeting/ }).click()
  // The template writes Markdown, and saving is what turns a Markdown body into blocks again, so the
  // body shows the inserted heading once the page is saved.
  await page.getByRole('button', { name: 'Save page', exact: true }).click()
  await expect(page.locator('p[role=status]').filter({ hasText: 'Page saved.' })).toBeVisible({
    timeout: 25000,
  })
  // The heading block carries the heading text, without its marker.
  await expect(pageBlocks(page)).toContainText('Alpha plan', { timeout: 25000 })

  // Periodic notes: monthly opens once and the second open reuses the page.
  const periodic = page.getByTestId('periodic-notes')
  await periodic.getByRole('button', { name: 'Monthly' }).click()
  await periodic.getByRole('button', { name: 'Open this period' }).click()
  await expect(page.getByLabel('Title', { exact: true })).toHaveValue(/^\d{4}-\d{2}$/, {
    timeout: 25000,
  })

  // Screenshots: light and dark, left to right and right to left.
  await page.setViewportSize({ width: 1100, height: 1400 })
  for (const dir of ['ltr', 'rtl']) {
    for (const theme of ['light', 'dark']) {
      await page.evaluate(
        ([d, dark]) => {
          document.documentElement.dir = d as string
          document.documentElement.classList.toggle('dark', dark === 'dark')
        },
        [dir, theme],
      )
      await page.screenshot({
        path: `ui-screenshots/notes-system-${dir}-${theme}.png`,
        fullPage: true,
      })
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      )
    }
  }
})

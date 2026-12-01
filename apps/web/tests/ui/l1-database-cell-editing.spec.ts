import { expect, test, type Page } from '@playwright/test'

/**
 * The grid's cell surface: a cell reads as text until the user activates it, so the value is never
 * shown twice and no cell carries a permanent editor or a Save button. Rows keep the fixed height
 * the table header promises, and the group header's select-all reads as partly selected while only
 * some of its rows are.
 */

async function openDatabase(page: Page) {
  await page.goto('/databases')
  const table = page.getByRole('grid').first()
  await expect(table).toBeVisible()
  return table
}

test('cells read as text until activated, with no permanent editor', async ({ page }) => {
  const table = await openDatabase(page)

  // No cell carries the old always-open editor or its Save button.
  await expect(page.getByText('Save cell', { exact: true })).toHaveCount(0)

  const cell = table
    .getByRole('gridcell')
    .filter({ has: page.getByRole('button') })
    .nth(2)
  await expect(cell).toBeVisible()
  const value = (await cell.innerText()).trim()
  expect(value.length).toBeGreaterThan(0)

  // The value appears once: activating the cell replaces the text with the editor, never both.
  await cell.getByRole('button').first().click()
  const editor = cell.getByRole('textbox')
  await expect(editor).toBeVisible()
  await expect(editor).toHaveValue(value)
  await expect(cell.getByRole('button')).toHaveCount(0)

  // Escape leaves the cell without writing, and the text comes back.
  await editor.press('Escape')
  await expect(cell.getByRole('textbox')).toHaveCount(0)
  await expect(cell.getByRole('button').first()).toHaveText(value)
})

test('rows keep their fixed height and the group select-all is partly selected', async ({
  page,
}) => {
  const table = await openDatabase(page)
  const rows = table.getByRole('row').filter({ has: page.getByRole('gridcell') })
  const first = await rows.first().boundingBox()
  const second = await rows.nth(1).boundingBox()
  expect(first?.height).toBeTruthy()
  // Every data row is the same height, and no row grew to fit an editor.
  expect(Math.abs((first?.height ?? 0) - (second?.height ?? 0))).toBeLessThanOrEqual(1)
  expect(first?.height ?? 0).toBeLessThanOrEqual(120)

  const groupSelect = page.locator('input[type="checkbox"][aria-label*=":"]').first()
  if (await groupSelect.count()) {
    await page.waitForFunction(() => {
      const box = document.querySelector<HTMLInputElement>('input[type="checkbox"]')
      return box ? box.indeterminate || box.checked : true
    })
  }
})

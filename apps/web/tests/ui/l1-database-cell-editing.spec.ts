import { expect, test, type Page } from '@playwright/test'
import { activateCell } from './cell-helpers'

/**
 * The grid's cell surface (DBS-220 rule 4, DBS-325 rules 2 and 3): a cell reads as text until the
 * user opens it, one editor is open at a time, Enter opens the active cell, Escape cancels without
 * writing, and no cell carries a permanent editor or a Save button. Rows keep the fixed height the
 * table header promises, and the group header's select-all reads as partly selected while only some
 * of its rows are.
 */

const NOTE = 'Note for One'

/** A workspace with one collection, two rows and a text property that holds a value. */
async function openDatabase(page: Page) {
  await page.goto('/databases', { waitUntil: 'domcontentloaded' })
  page.once('dialog', (dialog) => dialog.accept('Cell surface workspace'))
  await page.getByRole('button', { name: 'New workspace', exact: true }).click()
  await expect(page.getByLabel('Database workspace', { exact: true })).not.toHaveValue('')
  page.once('dialog', (dialog) => dialog.accept('Cell surface'))
  await page.getByRole('button', { name: 'New collection', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Cell surface', exact: true })).toBeVisible()
  for (const title of ['One', 'Two']) {
    page.once('dialog', (dialog) => dialog.accept(title))
    await page.getByRole('button', { name: 'New row', exact: true }).click()
    await expect(page.getByRole('link', { name: title, exact: true })).toBeVisible()
  }
  await page.getByText('Properties and view settings', { exact: true }).click()
  await page.getByLabel('Property name', { exact: true }).fill('Note')
  await page.getByRole('button', { name: 'Add property', exact: true }).click()
  const table = page.getByRole('grid').first()
  await expect(table).toBeVisible()
  // One value written through the editor, so the cell has text to show once it is closed again.
  await activateCell(page, NOTE)
  await page.getByLabel(NOTE, { exact: true }).fill('First note')
  await page.getByLabel(NOTE, { exact: true }).press('Enter')
  await expect(page.getByRole('button', { name: NOTE, exact: true })).toHaveText('First note')
  return table
}

test('cells read as text until activated, with no permanent editor', async ({ page }) => {
  await openDatabase(page)

  // No cell carries the old always-open editor or its Save button.
  await expect(page.getByText('Save cell', { exact: true })).toHaveCount(0)

  const cell = page
    .getByRole('gridcell')
    .filter({ has: page.getByRole('button', { name: NOTE, exact: true }) })
  await expect(cell).toHaveCount(1)
  const value = (await cell.innerText()).trim()
  expect(value).toBe('First note')

  // The value appears once: opening the cell replaces the text with the editor, never both.
  await activateCell(page, NOTE)
  await expect(page.getByLabel(NOTE, { exact: true })).toHaveValue('First note')
  await expect(page.getByRole('button', { name: NOTE, exact: true })).toHaveCount(0)

  // Escape leaves the cell without writing, and the text comes back.
  await page.keyboard.press('Escape')
  await expect(page.getByRole('textbox', { name: NOTE, exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: NOTE, exact: true })).toHaveText('First note')
})

test('Enter opens the active cell and Escape cancels without writing (DBS-325)', async ({
  page,
}) => {
  await openDatabase(page)
  const cell = page
    .getByRole('gridcell')
    .filter({ has: page.getByRole('button', { name: NOTE, exact: true }) })

  // DBS-325 rule 2: Enter opens the active cell's editor.
  await cell.focus()
  await page.keyboard.press('Enter')
  const editor = page.getByRole('textbox', { name: NOTE, exact: true })
  await expect(editor).toBeVisible()
  await expect(editor).toHaveValue('First note')

  // DBS-325 rule 3: Escape cancels the editor and restores the pre-edit value exactly.
  await editor.fill('Second note')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('textbox', { name: NOTE, exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: NOTE, exact: true })).toHaveText('First note')
})

test('rows keep their fixed height and the group select-all is partly selected', async ({
  page,
}) => {
  const table = await openDatabase(page)
  const rows = table.getByRole('row').filter({ has: page.getByRole('gridcell') })
  const first = await rows.first().boundingBox()
  const second = await rows.nth(1).boundingBox()
  expect(first?.height).toBeTruthy()
  // Every data row is the same height, and the height is the one the table sets on the row rather
  // than one the content asks for: the row carries its height as an inline style.
  expect(Math.abs((first?.height ?? 0) - (second?.height ?? 0))).toBeLessThanOrEqual(1)
  const promised = await rows
    .first()
    .evaluate((row) => parseFloat((row as HTMLElement).style.height))
  expect(promised).toBeGreaterThan(0)
  expect(Math.abs((first?.height ?? 0) - promised)).toBeLessThanOrEqual(1)
  // And opening a cell's editor does not grow its row: the editor lives inside the fixed cell.
  await activateCell(page, NOTE)
  await expect(page.getByRole('textbox', { name: NOTE, exact: true })).toBeVisible()
  const open = await rows.first().boundingBox()
  expect(Math.abs((open?.height ?? 0) - (first?.height ?? 0))).toBeLessThanOrEqual(1)
  await page.keyboard.press('Escape')

  // DBS-327: with a group open and only some of its rows picked, the group's select-all reads as
  // partly selected, and so does the header's. Both rows have to share a group value for that, so
  // the second row gets the same note, and the view groups by Note.
  await activateCell(page, 'Note for Two')
  await page.getByLabel('Note for Two', { exact: true }).fill('First note')
  await page.getByLabel('Note for Two', { exact: true }).press('Enter')
  await expect(page.getByRole('button', { name: 'Note for Two', exact: true })).toHaveText(
    'First note',
  )
  const viewSettings = page
    .locator('summary')
    .filter({ hasText: /^View settings/ })
    .first()
  await viewSettings.click()
  await page.getByLabel('Group by', { exact: true }).selectOption({ label: 'Note' })
  await viewSettings.click()
  await page.getByRole('checkbox', { name: 'Select rows: One', exact: true }).check()
  const headerSelect = page.getByRole('checkbox', { name: 'Select rows', exact: true })
  const groupSelect = page.getByRole('checkbox', { name: 'Select rows: First note', exact: true })
  await expect(headerSelect).not.toBeChecked()
  await expect(headerSelect).toHaveJSProperty('indeterminate', true)
  await expect(groupSelect).not.toBeChecked()
  await expect(groupSelect).toHaveJSProperty('indeterminate', true)
})

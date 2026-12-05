import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { activateCell } from './cell-helpers'

/** A grid cell shows text until it is opened, so read the value through the editor it opens. */
async function expectCellValue(page: Page, label: string, value: string) {
  await activateCell(page, label)
  await expect(page.getByLabel(label, { exact: true })).toHaveValue(value)
  await page.keyboard.press('Escape')
}
test('snapshot row selection, typed bulk clear, undo, hidden selection and trash restore', async ({
  page,
}) => {
  await page.goto('/databases', { waitUntil: 'domcontentloaded' })
  page.once('dialog', (d) => d.accept('Bulk browser workspace'))
  await page.getByRole('button', { name: 'New workspace', exact: true }).click()
  await expect(page.getByLabel('Database workspace', { exact: true })).not.toHaveValue('')
  page.once('dialog', (d) => d.accept('Bulk collection'))
  await page.getByRole('button', { name: 'New collection', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Bulk collection', exact: true })).toBeVisible()
  for (const title of ['One', 'Two']) {
    page.once('dialog', (d) => d.accept(title))
    await page.getByRole('button', { name: 'New row', exact: true }).click()
    await expect(page.getByRole('link', { name: title, exact: true })).toBeVisible()
  }
  await page.getByText('Properties and view settings', { exact: true }).click()
  await page.getByLabel('Property name', { exact: true }).fill('Score')
  await page.getByLabel('Property type', { exact: true }).selectOption('number')
  await page.getByRole('button', { name: 'Add property', exact: true }).click()
  await page.getByRole('checkbox', { name: 'Select rows: One', exact: true }).check()
  await page.getByRole('checkbox', { name: 'Select rows: Two', exact: true }).check()
  const bulk = page.getByRole('region', { name: 'Selected row actions', exact: true }).first()
  await bulk.getByLabel('Property', { exact: true }).selectOption({ label: 'Score' })
  // The bulk value field is a form field, so it is already open: Enter commits it (DBS-220 rule 2).
  await bulk.getByLabel('Score for Untitled', { exact: true }).fill('42')
  await bulk.getByLabel('Score for Untitled', { exact: true }).press('Enter')
  await bulk.getByRole('button', { name: 'Preview selected changes', exact: true }).click()
  await expect(
    bulk.getByText(
      '2 rows can change, 0 refused. 2 pages affected, including descendants for trash/restore.',
      { exact: true },
    ),
  ).toBeVisible()
  await bulk.getByRole('button', { name: 'Apply reviewed changes', exact: true }).click()
  await expectCellValue(page, 'Score for One', '42')
  await expectCellValue(page, 'Score for Two', '42')
  await bulk.getByLabel('Edit mode', { exact: true }).selectOption('clear')
  await bulk.getByRole('button', { name: 'Preview selected changes', exact: true }).click()
  await bulk.getByRole('button', { name: 'Apply reviewed changes', exact: true }).click()
  await expectCellValue(page, 'Score for One', '')
  await bulk.getByRole('button', { name: 'Undo last bulk action', exact: true }).click()
  await expectCellValue(page, 'Score for One', '42')
  await page.getByLabel('Search this collection', { exact: true }).fill('One')
  await expect(
    page.getByText('2 selected (1 outside current window)', { exact: true }),
  ).toBeVisible()
  await page
    .locator('summary')
    .filter({ hasText: /^Import and export$/ })
    .click()
  for (const format of ['CSV', 'Markdown']) {
    const download = page.waitForEvent('download')
    await page
      .getByRole('button', { name: `Export selected rows as ${format}`, exact: true })
      .click()
    const content = await readFile((await (await download).path())!, 'utf8')
    expect(content).toContain('One')
    expect(content).toContain('Two')
    expect(content).toContain('Score')
  }
  for (const dark of [false, true]) {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.evaluate((d) => {
      document.documentElement.dir = 'rtl'
      document.documentElement.classList.toggle('dark', d)
    }, dark)
    await page.screenshot({
      path: `ui-screenshots/database-bulk-${dark ? 'dark' : 'light'}.png`,
      fullPage: true,
    })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
  await bulk.getByRole('button', { name: 'Move selected rows to trash', exact: true }).click()
  await bulk.getByRole('button', { name: 'Apply reviewed changes', exact: true }).click()
  await expect(page.getByRole('link', { name: 'One', exact: true })).not.toBeVisible()
  await page.getByText('Collection trash (first 100 rows)', { exact: true }).click()
  const trash = page
    .locator('details')
    .filter({ has: page.locator('summary', { hasText: /^Collection trash/ }) })
  await trash.getByRole('checkbox', { name: 'One', exact: true }).check()
  await trash.getByRole('button', { name: 'Restore selected rows', exact: true }).click()
  await trash.getByRole('button', { name: 'Apply reviewed changes', exact: true }).click()
  await expect(page.getByRole('link', { name: 'One', exact: true })).toBeVisible()
  await page.reload({ waitUntil: 'domcontentloaded' })
  await expectCellValue(page, 'Score for One', '42')
  await expect(
    page.getByText('0 selected (0 outside current window)', { exact: true }),
  ).toBeVisible()
  await page.getByLabel('Search this collection', { exact: true }).fill('')
  await page.getByRole('checkbox', { name: 'Select rows: One', exact: true }).check()
  await page.keyboard.press('Escape')
  await expect(
    page.getByText('0 selected (0 outside current window)', { exact: true }),
  ).toBeVisible()
  await page.getByLabel('View layout', { exact: true }).selectOption('board')
  await expect(page.getByLabel('Database board', { exact: true })).toBeVisible()
  await page.getByRole('checkbox', { name: 'Select rows: One', exact: true }).check()
  await expect(
    page.getByText('1 selected (0 outside current window)', { exact: true }),
  ).toBeVisible()
  page.once('dialog', (d) => d.accept('Other bulk view'))
  await page.getByRole('button', { name: 'Add view', exact: true }).click()
  await page.getByRole('tab', { name: 'Other bulk view', exact: true }).click()
  await expect(
    page.getByText('0 selected (0 outside current window)', { exact: true }),
  ).toBeVisible()
})

import { expect, test } from '@playwright/test'
import { activateCell } from './cell-helpers'
import { applyLook, fitsViewport, shotPath } from './studios-shots-helpers'

test('formula property computes, recomputes after an edit and shows error cells', async ({
  page,
}) => {
  await page.goto('/databases', { waitUntil: 'domcontentloaded' })
  page.once('dialog', (d) => d.accept('Formula workspace'))
  await page.getByRole('button', { name: 'New workspace', exact: true }).click()
  await expect(page.getByLabel('Database workspace', { exact: true })).not.toHaveValue('')
  page.once('dialog', (d) => d.accept('Budget'))
  await page.getByRole('button', { name: 'New collection', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Budget', exact: true })).toBeVisible()
  page.once('dialog', (d) => d.accept('Rent'))
  await page.getByRole('button', { name: 'New row', exact: true }).click()
  await expect(page.getByRole('link', { name: 'Rent', exact: true })).toBeVisible()

  await page.getByText('Properties and view settings', { exact: true }).click()
  await page.getByLabel('Property name', { exact: true }).fill('Amount')
  await page.getByLabel('Property type', { exact: true }).selectOption('number')
  await page.getByRole('button', { name: 'Add property', exact: true }).click()
  await activateCell(page, 'Amount for Rent')
  await page.getByLabel('Amount for Rent', { exact: true }).fill('20')
  const saved = page.waitForResponse(
    (r) => r.url().includes('/rows/') && r.request().method() === 'PATCH' && r.ok(),
  )
  await page.getByLabel('Amount for Rent', { exact: true }).press('Enter')
  await saved

  await page.getByLabel('Property name', { exact: true }).fill('Double')
  await page.getByLabel('Property type', { exact: true }).selectOption('formula')
  await page.getByRole('button', { name: 'Add property', exact: true }).click()
  const configured = page.waitForResponse(
    (r) => r.url().includes('/properties') && r.request().method() === 'POST' && r.ok(),
  )
  page.once('dialog', (d) => d.accept('prop("Amount") * 2'))
  await page.getByRole('button', { name: 'Edit formula', exact: true }).click()
  await configured
  const cell = page.locator('[data-formula-cell]')
  await expect(cell).toHaveText('40')

  // Recompute after editing the source cell.
  await activateCell(page, 'Amount for Rent')
  await page.getByLabel('Amount for Rent', { exact: true }).fill('5')
  const resaved = page.waitForResponse(
    (r) => r.url().includes('/rows/') && r.request().method() === 'PATCH' && r.ok(),
  )
  await page.getByLabel('Amount for Rent', { exact: true }).press('Enter')
  await resaved
  await expect(cell).toHaveText('10')

  // A broken formula shows an error label in the cell, not a crash.
  const broken = page.waitForResponse(
    (r) => r.url().includes('/properties') && r.request().method() === 'POST' && r.ok(),
  )
  page.once('dialog', (d) => d.accept('1 +'))
  await page.getByRole('button', { name: 'Edit formula', exact: true }).click()
  await broken
  await expect(cell).toHaveText('#PARSE')
  await expect(cell).toHaveAttribute('data-formula-error', '')

  // The value survives a reload because it is computed from the saved formula text.
  page.once('dialog', (d) => d.accept('prop("Amount") + 1'))
  const fixed = page.waitForResponse(
    (r) => r.url().includes('/properties') && r.request().method() === 'POST' && r.ok(),
  )
  await page.getByRole('button', { name: 'Edit formula', exact: true }).click()
  await fixed
  await page.reload({ waitUntil: 'domcontentloaded' })
  await expect(page.locator('[data-formula-cell]')).toHaveText('6')

  // EN and AR shots at phone width, through the shared studios helpers.
  await page.setViewportSize({ width: 390, height: 844 })
  const en = { theme: 'light', rtl: false } as const
  await applyLook(page, en)
  await page.screenshot({ path: shotPath('databases-formula', 'cell', en), fullPage: true })
  expect(await fitsViewport(page)).toBe(true)
  await page.evaluate(() => window.localStorage.setItem('language.locale', JSON.stringify('ar')))
  await page.reload({ waitUntil: 'domcontentloaded' })
  await expect(page.locator('[data-formula-cell]')).toHaveText('6')
  const ar = { theme: 'light', rtl: true } as const
  await applyLook(page, ar)
  await page.screenshot({ path: shotPath('databases-formula', 'cell', ar), fullPage: true })
  expect(await fitsViewport(page)).toBe(true)
})

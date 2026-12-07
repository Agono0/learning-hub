import { expect, test, type Page } from '@playwright/test'
import { en as s4En } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers'

/**
 * Enter splits a block and Backspace at the start of a block merges it into the one above. Both send
 * a write, and the caret has to have a row to be in while that write is out: the row a split opens
 * and the row a merge joins are moved into place before the answer arrives. These tests hold the
 * write open and type into it, which is the moment the old code dropped the keystrokes.
 */

const BLOCKS = 'Page blocks'
const START = 'Start writing. Enter makes it the first block.'
const SAVING = 'Saving…'

async function openPage(page: Page, workspace: string, title: string) {
  await page.goto('/p', { waitUntil: 'domcontentloaded' })
  page.once('dialog', (dialog) => dialog.accept(workspace))
  await page.getByRole('button', { name: 'New workspace', exact: true }).click()
  await expect(page.getByLabel('Workspace', { exact: true })).not.toHaveValue('', {
    timeout: 20000,
  })
  await page.getByRole('button', { name: 'New page', exact: true }).click()
  await page.getByTestId('new-page-starter-blank').click()
  await expect(page.getByLabel('Title', { exact: true })).toBeVisible({ timeout: 25000 })
  await page.getByLabel('Title', { exact: true }).fill(title)
}

/** Holds every block write until release; GETs go straight through, or the write is refused. */
async function holdWrites(page: Page, refusal?: string) {
  const writes: string[] = []
  let release: (() => void) | undefined
  const held = new Promise<void>((resolve) => {
    release = resolve
  })
  let onWire: (() => void) | undefined
  const sent = new Promise<void>((resolve) => {
    onWire = resolve
  })
  await page.route('**/api/pages/*/blocks*', async (route) => {
    if (route.request().method() === 'GET') {
      await route.continue()
      return
    }
    writes.push(route.request().postData() ?? '')
    onWire?.()
    await held
    if (refusal) {
      await route.fulfill({ status: 500, json: { error: refusal } })
      return
    }
    await route.continue()
  })
  return { writes, sent, release: () => release?.() }
}

test('a split keeps the row it opens and what is typed in it while the write is out', async ({
  page,
}) => {
  test.setTimeout(180_000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openPage(page, 'Split workspace', 'Split page')
  const surface = page.locator(`section[aria-label="${BLOCKS}"]`)

  // One saved line, through the first row, so the split starts from a settled block.
  await page.getByPlaceholder(START, { exact: true }).click()
  await page.keyboard.type('Kickoff notes')
  await page.keyboard.press('Enter')
  await expect(page.getByPlaceholder(START, { exact: true })).toHaveCount(0)
  await page.getByLabel('Title', { exact: true }).click()

  const { writes, sent, release } = await holdWrites(page)
  const first = surface.locator('textarea').first()
  await first.click()
  await page.keyboard.press('End')
  await page.keyboard.press('Enter')
  await sent

  // The new row is already there and holds the caret while the write is unanswered, and the surface
  // says that it is saving.
  await expect(surface.locator('textarea')).toHaveCount(2)
  await expect(surface.getByRole('status')).toHaveText(SAVING)
  await page.keyboard.type('Second line')
  const focused = page.locator('textarea:focus')
  await expect(focused).toHaveValue('Second line')
  await page.evaluate(() => {
    const el = document.activeElement as HTMLTextAreaElement | null
    if (el) el.dataset.split = 'new-row'
  })
  release()

  await expect(focused).toHaveAttribute('data-split', 'new-row')
  await expect(focused).toHaveValue('Second line')
  await expect(surface.getByRole('status')).toHaveCount(0)
  await expect(surface.locator('textarea')).toHaveCount(2)
  await expect(surface.locator('textarea').first()).toHaveValue('Kickoff notes')
  expect(writes.filter((body) => body.includes('"insert"'))).toHaveLength(1)

  await page.getByLabel('Title', { exact: true }).click()
  await page.reload({ waitUntil: 'domcontentloaded' })
  await expect(surface.locator('textarea')).toHaveCount(2)
  await expect(surface.locator('textarea').first()).toHaveValue('Kickoff notes')
  await expect(surface.locator('textarea').nth(1)).toHaveValue('Second line')
})

test('a merge keeps the text typed into the merged block while the write is out', async ({
  page,
}) => {
  test.setTimeout(180_000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openPage(page, 'Merge workspace', 'Merge page')
  const surface = page.locator(`section[aria-label="${BLOCKS}"]`)

  // Two saved lines, so the merge has a previous block to join.
  await page.getByPlaceholder(START, { exact: true }).click()
  await page.keyboard.type('Kickoff notes')
  await page.keyboard.press('Enter')
  await expect(page.getByPlaceholder(START, { exact: true })).toHaveCount(0)
  await page.keyboard.press('Enter')
  await expect(surface.locator('textarea')).toHaveCount(2)
  await page.keyboard.type('Second line')
  await page.getByLabel('Title', { exact: true }).click()
  await page.reload({ waitUntil: 'domcontentloaded' })
  await expect(surface.locator('textarea')).toHaveCount(2)
  await expect(surface.locator('textarea').nth(1)).toHaveValue('Second line')

  const { writes, sent, release } = await holdWrites(page)
  const second = surface.locator('textarea').nth(1)
  await second.click()
  await page.keyboard.press('Home')
  await page.keyboard.press('Backspace')
  await sent

  // The caret is in the block that will hold the joined text, before the answer arrives.
  const focused = page.locator('textarea:focus')
  await expect(focused).toHaveValue('Kickoff notesSecond line')
  await page.keyboard.type(' and more')
  await expect(focused).toHaveValue('Kickoff notesSecond line and more')
  await page.evaluate(() => {
    const el = document.activeElement as HTMLTextAreaElement | null
    if (el) el.dataset.merge = 'joined-row'
  })
  release()

  await expect(focused).toHaveAttribute('data-merge', 'joined-row')
  await expect(surface.locator('textarea')).toHaveCount(1)
  await expect(focused).toHaveValue('Kickoff notesSecond line and more')
  expect(writes.filter((body) => body.includes('"delete"'))).toHaveLength(1)

  await page.getByLabel('Title', { exact: true }).click()
  await page.reload({ waitUntil: 'domcontentloaded' })
  await expect(surface.locator('textarea')).toHaveCount(1)
  await expect(surface.locator('textarea')).toHaveValue('Kickoff notesSecond line and more')
})

test('a split sends what the row shows, not the last saved text', async ({ page }) => {
  test.setTimeout(180_000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openPage(page, 'Unblurred workspace', 'Unblurred page')
  const surface = page.locator(`section[aria-label="${BLOCKS}"]`)

  await page.getByPlaceholder(START, { exact: true }).click()
  await page.keyboard.type('Hello')
  await page.keyboard.press('Enter')
  await expect(page.getByPlaceholder(START, { exact: true })).toHaveCount(0)
  await page.getByLabel('Title', { exact: true }).click()

  // Typed into the row and not blurred: the row shows 'HeXYllo' while the server still has 'Hello'.
  const row = surface.locator('textarea').first()
  await row.click()
  await page.keyboard.press('Home')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.type('XY')
  await expect(row).toHaveValue('HeXYllo')

  const { writes, sent, release } = await holdWrites(page)
  await page.keyboard.press('Enter')
  await sent
  expect(writes[0]).toContain('HeXY')
  expect(writes[0]).toContain('llo')
  release()

  await expect(surface.locator('textarea')).toHaveCount(2)
  await expect(surface.locator('textarea').first()).toHaveValue('HeXY')
  await expect(surface.locator('textarea').nth(1)).toHaveValue('llo')

  await page.reload({ waitUntil: 'domcontentloaded' })
  await expect(surface.locator('textarea')).toHaveCount(2)
  await expect(surface.locator('textarea').first()).toHaveValue('HeXY')
  await expect(surface.locator('textarea').nth(1)).toHaveValue('llo')
})

test('a refused split keeps everything that was typed', async ({ page }) => {
  test.setTimeout(180_000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openPage(page, 'Refusal workspace', 'Refusal page')
  const surface = page.locator(`section[aria-label="${BLOCKS}"]`)

  await page.getByPlaceholder(START, { exact: true }).click()
  await page.keyboard.type('Kickoff notes')
  await page.keyboard.press('Enter')
  await expect(page.getByPlaceholder(START, { exact: true })).toHaveCount(0)
  await page.getByLabel('Title', { exact: true }).click()

  const { sent, release } = await holdWrites(page, 'The change was refused')
  const row = surface.locator('textarea').first()
  await row.click()
  await page.keyboard.press('End')
  await page.keyboard.press('Enter')
  await sent
  await expect(surface.locator('textarea')).toHaveCount(2)
  await page.keyboard.type(' and more')
  release()

  await expect(surface.locator('p[role="alert"]')).toContainText(
    `Couldn't save that change. ${s4En['s4.el.failure.recovery.server']!}`,
  )
  await expect(surface.locator('textarea')).toHaveCount(1)
  await expect(surface.locator('textarea')).toHaveValue('Kickoff notes and more')
  await expect(page.locator('textarea:focus')).toHaveValue('Kickoff notes and more')
})

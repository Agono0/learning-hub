import { expect, test, type Page } from '@playwright/test'

/**
 * The first Enter on an empty page saves block one through a request. Nothing the user types while
 * that request is out may be lost: the row they are typing in has to stay the same textarea, keep
 * its caret, and end up as block one. The insert answer is held open here on purpose, so the race is
 * reproduced rather than waited away.
 */

const BLOCKS = 'Page blocks'
const START = 'Start writing. Enter makes it the first block.'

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

test('keystrokes typed during the first block save are kept, with the row and its caret', async ({
  page,
}) => {
  test.setTimeout(180_000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openPage(page, 'Block race workspace', 'Race page')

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
    await route.continue()
  })

  const surface = page.locator(`section[aria-label="${BLOCKS}"]`)
  const draft = page.getByPlaceholder(START, { exact: true })
  await draft.click()
  await page.keyboard.type('Kickoff notes')
  await page.keyboard.press('Enter')
  await sent

  // The insert is on the wire and unanswered. These keystrokes land in the row that is saving.
  await page.keyboard.type(' and more')
  await expect(page.locator('textarea:focus')).toHaveValue('Kickoff notes and more')
  // Mark the element so the assertions after the answer can tell it was never replaced.
  await page.evaluate(() => {
    const el = document.activeElement as HTMLTextAreaElement | null
    if (el) el.dataset.race = 'same-row'
  })
  release?.()

  await expect(surface.locator('textarea')).toHaveCount(1)
  const row = page.locator('textarea:focus')
  await expect(row).toHaveAttribute('data-race', 'same-row')
  await expect(row).toHaveValue('Kickoff notes and more')
  expect(
    await page.evaluate(() => (document.activeElement as HTMLTextAreaElement).selectionStart),
  ).toBe('Kickoff notes and more'.length)

  // One insert, no duplicate block. The text typed after the block existed is saved by the ordinary
  // blur path, like any other edit, and the page keeps it.
  await page.getByLabel('Title', { exact: true }).click()
  await expect.poll(() => writes.length).toBe(2)
  expect(writes.filter((body) => body.includes('"insert"'))).toHaveLength(1)
  expect(writes[1]).toContain('"update"')
  expect(writes[1]).toContain('Kickoff notes and more')

  await page.reload({ waitUntil: 'domcontentloaded' })
  await expect(surface.locator('textarea')).toHaveCount(1)
  await expect(surface.locator('textarea')).toHaveValue('Kickoff notes and more')
})

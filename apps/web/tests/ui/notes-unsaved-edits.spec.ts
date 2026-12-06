import { expect, test, type Page } from '@playwright/test'

type Row = {
  id: number
  title: string
  content: string
  supertag: string | null
  fields: Record<string, string>
  status: string
  deckId: number | null
}
async function setup(page: Page) {
  const notes: Row[] = [1, 2].map((id) => ({
    id,
    title: `Note ${id}`,
    content: `Saved content ${id}`,
    supertag: null,
    fields: {},
    status: 'inbox',
    deckId: null,
  }))
  const saves: { id: number; body: Partial<Row> }[] = []
  let failSave = false,
    delay = 0,
    failDetail = false,
    created = 0
  await page.addInitScript(() => localStorage.setItem('lh-onboarding-dismissed', '1'))
  await page.route('**/api/embeddings/index', (route) =>
    route.fulfill({ json: { ok: true, found: false, hits: [] } }),
  )
  await page.route('**/api/related**', (route) =>
    route.fulfill({ json: { items: [], related: [] } }),
  )
  await page.route('**/api/notes*', async (route) => {
    if (route.request().method() === 'POST') {
      created++
      const note = { ...notes[0]!, id: created + 2, title: 'Untitled note', content: '' }
      notes.push(note)
      return route.fulfill({ json: { note } })
    }
    return route.fulfill({ json: { notes } })
  })
  await page.route('**/api/notes/*', async (route) => {
    const id = Number(new URL(route.request().url()).pathname.split('/').at(-1))
    const note = notes.find((row) => row.id === id)!
    if (route.request().method() === 'PATCH') {
      const body = route.request().postDataJSON() as Partial<Row>
      saves.push({ id, body })
      if (delay) await new Promise((resolve) => setTimeout(resolve, delay))
      if (failSave) return route.fulfill({ status: 503, json: { error: 'Fixture offline' } })
      Object.assign(note, body)
      return route.fulfill({ json: { ok: true } })
    }
    if (failDetail) return route.fulfill({ status: 404, json: { error: 'not found' } })
    return route.fulfill({
      json: {
        note,
        bullets: [],
        backlinks:
          id === 1
            ? [{ fromNoteId: 2, fromTitle: 'Backlink to Note 2', type: 'wiki', context: null }]
            : [],
      },
    })
  })
  const hydrated = page.waitForResponse(
    (response) => new URL(response.url()).pathname === '/api/notes',
  )
  await page.goto('/notes')
  await hydrated
  await page.getByRole('button', { name: 'Note 1', exact: true }).click()
  await expect(page.getByLabel('Note content', { exact: true })).toHaveValue('Saved content 1', {
    timeout: 30000,
  })
  return {
    notes,
    saves,
    created: () => created,
    failSave: (value: boolean) => {
      failSave = value
    },
    delay: (value: number) => {
      delay = value
    },
    failDetail: (value: boolean) => {
      failDetail = value
    },
  }
}

async function reconnectStaleDetail(page: Page, id: number, expectedStatus: number) {
  // The full app keeps fetched data fresh for five seconds. Reconnect refetches stale data.
  await page.waitForTimeout(5100)
  const response = page.waitForResponse(
    (result) =>
      new URL(result.url()).pathname === `/api/notes/${id}` && result.request().method() === 'GET',
  )
  await page.evaluate(() => window.dispatchEvent(new Event('offline')))
  await page.evaluate(() => window.dispatchEvent(new Event('online')))
  expect((await response).status()).toBe(expectedStatus)
}

test('note and backlink navigation offer Keep, Discard and Save choices', async ({ page }) => {
  const fixture = await setup(page)
  await page.getByLabel('Note content', { exact: true }).fill('Unsaved work')
  await page.getByRole('button', { name: 'Note 2', exact: true }).click()
  await expect(page.getByRole('alertdialog')).toContainText('Unsaved note changes')
  await page.getByRole('button', { name: 'Keep editing', exact: true }).click()
  await expect(page.getByLabel('Note content', { exact: true })).toHaveValue('Unsaved work')
  await page.getByRole('button', { name: /Backlink to Note 2/ }).click()
  await page.getByRole('button', { name: 'Save and continue', exact: true }).click()
  await expect(page.getByLabel('Note content', { exact: true })).toHaveValue('Saved content 2')
  expect(fixture.saves).toEqual([
    expect.objectContaining({ id: 1, body: expect.objectContaining({ content: 'Unsaved work' }) }),
  ])
  await page.getByLabel('Note content', { exact: true }).fill('Discard me')
  await page.getByRole('button', { name: 'Note 1', exact: true }).click()
  await page.getByRole('button', { name: 'Discard and continue', exact: true }).click()
  await expect(page.getByLabel('Note content', { exact: true })).toHaveValue('Unsaved work')
  expect(fixture.saves).toHaveLength(1)
})

test('failed Save and continue preserves edits and does not create until retry succeeds', async ({
  page,
}) => {
  const fixture = await setup(page)
  fixture.failSave(true)
  await page.getByLabel('Note title', { exact: true }).fill('Edited title')
  await page.getByRole('button', { name: 'New note', exact: true }).click()
  await page.getByRole('button', { name: 'Save and continue', exact: true }).click()
  await expect(page.getByRole('alertdialog')).toContainText("Couldn't save your note.")
  expect(fixture.created()).toBe(0)
  fixture.failSave(false)
  await page.getByRole('button', { name: 'Save and continue', exact: true }).click()
  await expect(page.getByLabel('Note title', { exact: true })).toHaveValue('Untitled note')
  expect(fixture.created()).toBe(1)
})

test('editing during save stays dirty and the request uses its captured snapshot', async ({
  page,
}) => {
  const fixture = await setup(page)
  fixture.delay(900)
  const content = page.getByLabel('Note content', { exact: true })
  await content.fill('Snapshot text')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await content.fill('Newer local text')
  await expect(page.getByText('Unsaved changes', { exact: true })).toBeVisible({ timeout: 10000 })
  expect(fixture.saves[0]?.body.content).toBe('Snapshot text')
  await expect(content).toHaveValue('Newer local text')
  await page.getByRole('button', { name: 'Note 2', exact: true }).click()
  await page.getByRole('button', { name: 'Discard and continue', exact: true }).click()
  await expect(content).toHaveValue('Saved content 2')
})

test('dirty background refresh does not erase edits; explicit reload accepts saved content', async ({
  page,
}) => {
  const fixture = await setup(page)
  await page.getByLabel('Note content', { exact: true }).fill('Keep local')
  fixture.notes[0]!.content = 'New saved elsewhere'
  await reconnectStaleDetail(page, 1, 200)
  await expect(
    page.getByText('Newer saved content was loaded in the background.', { exact: false }),
  ).toBeVisible({ timeout: 15000 })
  await expect(page.getByLabel('Note content', { exact: true })).toHaveValue('Keep local')
  await page
    .getByRole('button', { name: 'Discard edits and load saved content', exact: true })
    .click()
  await expect(page.getByLabel('Note content', { exact: true })).toHaveValue('New saved elsewhere')
})

test('late save cannot replace another note and detail failure has a retry boundary', async ({
  page,
}) => {
  const fixture = await setup(page)
  fixture.delay(900)
  await page.getByLabel('Note content', { exact: true }).fill('Save in flight')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await page.getByRole('button', { name: 'Note 2', exact: true }).click()
  await page.getByRole('button', { name: 'Discard and continue', exact: true }).click()
  await expect(page.getByLabel('Note content', { exact: true })).toHaveValue('Saved content 2')
  await page.waitForTimeout(1100)
  await expect(page.getByLabel('Note content', { exact: true })).toHaveValue('Saved content 2')
  fixture.failDetail(true)
  // Invalidating by reconnect exercises a current selection refresh error.
  await reconnectStaleDetail(page, 2, 404)
  await expect(page.getByText('Could not load this note', { exact: true })).toBeVisible({
    timeout: 30000,
  })
  await expect(page.getByLabel('Note content', { exact: true })).toHaveCount(0)
  fixture.failDetail(false)
  await page.getByRole('button', { name: 'Retry note', exact: true }).click()
  await expect(page.getByLabel('Note content', { exact: true })).toHaveValue('Saved content 2')
})

test('unload listener is present only while dirty', async ({ page }) => {
  await setup(page)
  const prevented = () =>
    page.evaluate(() => !window.dispatchEvent(new Event('beforeunload', { cancelable: true })))
  expect(await prevented()).toBe(false)
  await page.getByLabel('Note content', { exact: true }).fill('Dirty unload')
  expect(await prevented()).toBe(true)
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.getByText('Saved', { exact: true })).toBeVisible()
  expect(await prevented()).toBe(false)
})

for (const theme of ['light', 'dark']) {
  test(`narrow ${theme} edit decision stays readable and keyboard cancellable`, async ({
    page,
  }) => {
    await setup(page)
    await page.setViewportSize({ width: 390, height: 844 })
    await page.evaluate(
      (value) => document.documentElement.classList.toggle('dark', value === 'dark'),
      theme,
    )
    await page.getByLabel('Note content', { exact: true }).fill('Fixture unsaved note content')
    await page.getByRole('button', { name: 'Note 2', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Keep editing', exact: true })).toBeFocused()
    await page.waitForTimeout(500) // Capture settled dialog pixels, not its entrance animation.
    await page.screenshot({ path: `ui-screenshots/notes-unsaved-${theme}.png` })
    await page.keyboard.press('Escape')
    await expect(page.getByRole('alertdialog')).toHaveCount(0)
    await expect(page.getByLabel('Note content', { exact: true })).toHaveValue(
      'Fixture unsaved note content',
    )
  })
}

test('desktop editor snapshot keeps accessible labels and explicit save status', async ({
  page,
}) => {
  await setup(page)
  await page.setViewportSize({ width: 1280, height: 960 })
  await page.getByLabel('Note content', { exact: true }).fill('Desktop unsaved fixture')
  await expect(page.getByText('Unsaved changes', { exact: true })).toBeVisible()
  await page.screenshot({ path: 'ui-screenshots/notes-editor-desktop.png' })
})

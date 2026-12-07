import { addPageWorkspaceMember, createVerifiedSession, getOwnerActorId, initDb, issueMemberSession } from '@learning-hub/db'
import { chromium } from 'playwright'

const BASE = 'http://localhost:3000'
const db = await initDb({ path: process.env.LEARNING_HUB_DB! })
const ownerToken = createVerifiedSession({ actorId: getOwnerActorId({ db })!, kind: 'browser', deviceLabel: 's4' }, { db }).token
const created = await fetch(`${BASE}/api/workspaces`, {
  method: 'POST',
  headers: { cookie: `lh_session=${encodeURIComponent(ownerToken)}`, 'content-type': 'application/json', origin: BASE, 'sec-fetch-site': 'same-origin' },
  body: JSON.stringify({ action: 'create', name: 'Gamma' }),
})
const workspaceId = (await created.json()).workspace.id as string
const principalId = 'actor-shot-editor-4'
addPageWorkspaceMember({ workspaceId, principalId, role: 'editor' })
const token = issueMemberSession({ workspaceId, principalId }).token
const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--single-process'] })
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: 'light' })
await context.addCookies([{ name: 'lh_session', value: encodeURIComponent(token), domain: 'localhost', path: '/' }])
const page = await context.newPage()
page.setDefaultNavigationTimeout(90000)
await page.goto(`${BASE}/`, { waitUntil: 'commit' })
await page.waitForSelector('nav a[href="/courses"]', { timeout: 60000 })
await page.getByText('CREATE & ANALYZE', { exact: false }).first().click()
await page.waitForTimeout(1500)
await page.evaluate(() => {
  const link = Array.from(document.querySelectorAll('nav a')).find((a) => a.textContent?.trim() === 'What I can reach') as HTMLElement | undefined
  if (link) link.scrollIntoView({ block: 'center' })
})
await page.waitForTimeout(600)
await page.screenshot({ path: '/downloads/frame-1c-nav-editor-group-1280.png' })
const text = await page.evaluate(() => {
  const nav = document.querySelector('nav') as HTMLElement
  return nav ? nav.innerText.slice(0, 2500) : document.body.innerText.slice(0, 2000)
})
console.log('SIDEBAR TEXT:', JSON.stringify(text))
await browser.close()

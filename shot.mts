import { addPageWorkspaceMember, createVerifiedSession, getOwnerActorId, initDb, issueMemberSession, issuePairing, redeemPairing } from '@learning-hub/db'
import { chromium } from 'playwright'

const BASE = 'http://localhost:3000'
const db = await initDb({ path: process.env.LEARNING_HUB_DB! })

let ownerId = getOwnerActorId({ db })
if (!ownerId) {
  const issued = issuePairing({ owner: { mode: 'fresh' }, issuedVia: 'cli' }, { db })
  const redeemed = redeemPairing({ secret: issued.secret, kind: 'browser', deviceLabel: 'shot' }, { db })
  if (!redeemed.ok) throw new Error(`pairing refused: ${redeemed.refusal}`)
  ownerId = getOwnerActorId({ db })
}
const ownerToken = createVerifiedSession({ actorId: ownerId!, kind: 'browser', deviceLabel: 'shot' }, { db }).token
const ownerCookie = `lh_session=${encodeURIComponent(ownerToken)}`

const created = await fetch(`${BASE}/api/workspaces`, {
  method: 'POST',
  headers: { cookie: ownerCookie, 'content-type': 'application/json', origin: BASE, 'sec-fetch-site': 'same-origin' },
  body: JSON.stringify({ action: 'create', name: 'Alpha' }),
})
const createdBody = await created.json().catch(() => null)
console.log('workspace create', created.status, JSON.stringify(createdBody).slice(0, 300))
const workspaceId = (createdBody?.workspace?.id ?? createdBody?.id) as string | undefined
if (!workspaceId) throw new Error('no workspace id')

const principalId = 'actor-shot-editor'
addPageWorkspaceMember({ workspaceId, principalId, role: 'editor' })
const editorToken = issueMemberSession({ workspaceId, principalId }).token
console.log('editor session minted for', workspaceId)

const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: 'light' })
await context.addCookies([
  { name: 'lh_session', value: encodeURIComponent(editorToken), domain: 'localhost', path: '/' },
])
const page = await context.newPage()
const consoleLines: string[] = []
page.on('console', (m) => { if (m.type() === 'error') consoleLines.push(m.text().slice(0, 200)) })

await page.goto(`${BASE}/`, { waitUntil: 'commit', timeout: 90000 })
await page.waitForSelector('nav a[href="/courses"]', { timeout: 60000 }).catch(() => {})
await page.waitForTimeout(1200)
await page.screenshot({ path: '/downloads/frame-1-nav-editor-1280.png' })
const nav = await page.evaluate(() => {
  const hrefs = Array.from(document.querySelectorAll('a[href]')).map((a) => a.getAttribute('href'))
  return { hrefs: Array.from(new Set(hrefs)), title: document.title }
})
console.log('nav hrefs:', JSON.stringify(nav.hrefs))
console.log('has workspace-admin in nav:', nav.hrefs.includes('/workspace-admin'))
console.log('page title:', nav.title)

const t2 = Date.now()
await page.goto(`${BASE}/workspace-admin`, { waitUntil: 'commit', timeout: 90000 })
await page.waitForSelector('[data-testid="workspace-admin-not-offered"]', { timeout: 60000 }).catch(() => {})
await page.waitForFunction(() => /not available to your role|cannot be shown/i.test(document.body.innerText), undefined, { timeout: 20000 }).catch(() => {})
await page.waitForTimeout(1500)
console.log('admin route settle ms:', Date.now() - t2)
await page.screenshot({ path: '/downloads/frame-2-admin-refusal-editor-1280.png' })
const state = await page.evaluate(() => {
  const main = document.querySelector('main') ?? document.body
  const text = (main as HTMLElement).innerText.replace(/\n{2,}/g, '\n').trim()
  const retry = Array.from(document.querySelectorAll('button')).map((b) => (b as HTMLElement).innerText.trim())
  return { text: text.slice(0, 900), buttons: retry, testids: Array.from(document.querySelectorAll('[data-testid]')).map((e) => e.getAttribute('data-testid')).slice(0, 20) }
})
console.log('refusal text:', JSON.stringify(state.text))
console.log('buttons:', JSON.stringify(state.buttons))
console.log('testids:', JSON.stringify(state.testids))
console.log('console errors:', JSON.stringify(consoleLines.slice(0, 5)))
await browser.close()

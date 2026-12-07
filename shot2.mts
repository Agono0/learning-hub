import { addPageWorkspaceMember, createVerifiedSession, getOwnerActorId, initDb, issueMemberSession } from '@learning-hub/db'
import { chromium } from 'playwright'

const BASE = 'http://localhost:3000'
const db = await initDb({ path: process.env.LEARNING_HUB_DB! })
const ownerId = getOwnerActorId({ db })!
const ownerToken = createVerifiedSession({ actorId: ownerId, kind: 'browser', deviceLabel: 'shot2' }, { db }).token

const created = await fetch(`${BASE}/api/workspaces`, {
  method: 'POST',
  headers: { cookie: `lh_session=${encodeURIComponent(ownerToken)}`, 'content-type': 'application/json', origin: BASE, 'sec-fetch-site': 'same-origin' },
  body: JSON.stringify({ action: 'create', name: 'Beta' }),
})
const body = await created.json().catch(() => null)
const workspaceId = body?.workspace?.id as string
const principalId = 'actor-shot-editor-2'
addPageWorkspaceMember({ workspaceId, principalId, role: 'editor' })
const editorToken = issueMemberSession({ workspaceId, principalId }).token
console.log('workspace', workspaceId, 'status', created.status)

const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--single-process', '--js-flags=--max-old-space-size=384'] })
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: 'light' })
await context.addCookies([{ name: 'lh_session', value: encodeURIComponent(editorToken), domain: 'localhost', path: '/' }])
const page = await context.newPage()
page.setDefaultNavigationTimeout(90000)
const errors: string[] = []
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 160)) })

const t = Date.now()
await page.goto(`${BASE}/workspace-admin`, { waitUntil: 'commit' })
await page.waitForSelector('[data-testid="workspace-admin-not-offered"]', { timeout: 60000 }).then(() => console.log('callout seen')).catch((e) => console.log('callout wait failed', String(e).slice(0, 120)))
await page.waitForTimeout(800)
await page.screenshot({ path: '/downloads/frame-2-admin-refusal-editor-1280.png' })
console.log('settle ms', Date.now() - t)
const state = await page.evaluate(() => {
  const main = document.querySelector('main') ?? document.body
  return {
    text: (main as HTMLElement).innerText.replace(/\n{2,}/g, '\n').trim().slice(0, 700),
    buttons: Array.from(document.querySelectorAll('button')).map((b) => (b as HTMLElement).innerText.trim()).filter(Boolean),
    testids: Array.from(document.querySelectorAll('[data-testid]')).map((e) => e.getAttribute('data-testid')).slice(0, 15),
  }
})
console.log('refusal text:', JSON.stringify(state.text))
console.log('buttons:', JSON.stringify(state.buttons))
console.log('testids:', JSON.stringify(state.testids))
console.log('console errors:', JSON.stringify(errors.slice(0, 4)))
await browser.close()

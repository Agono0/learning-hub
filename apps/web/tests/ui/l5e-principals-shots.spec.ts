/**
 * Members screen and account identity (spec 11 PRM-101, PRM-106, PRM-107,
 * PRM-108): the members list with its seat count, the ceiling line and the
 * Pending state chip, and the account screen with the handle field, in EN and
 * AR, light and dark. Screenshots go to ui-screenshots/ for CI.
 */
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { expect, test, type APIRequestContext } from '@playwright/test'
import { LOOKS, applyLook, fitsViewport, prepare, shotPath } from './studios-shots-helpers'

/** Owner-session writes must look same-origin; the request context sends neither Origin nor Sec-Fetch-Site. */
const SAME_ORIGIN = { Origin: `http://localhost:${process.env.UI_SMOKE_PORT ?? 3100}` }

const TEXT = {
  en: {
    members: 'Members',
    pending: 'Pending',
    showRemoved: 'Show removed',
    ceiling: 'You can grant up to',
    handleLabel: 'Handle',
    emailLabel: 'Email address',
  },
  ar: {
    members: 'الأعضاء',
    pending: 'بانتظار القبول',
    showRemoved: 'إظهار المحذوفين',
    ceiling: 'يمكنك المنح حتى',
    handleLabel: 'المعرّف',
    emailLabel: 'البريد الإلكتروني',
  },
}

let sharedWorkspaceId = ''

/** One workspace per file: it holds the owner, one pending invite and the seat count. */
async function seed(request: APIRequestContext, stamp: string): Promise<string> {
  if (sharedWorkspaceId) return sharedWorkspaceId
  // The workspace is a tenant made by the paired owner (the same call the invite and audit specs make).
  // The invite route takes the owner's member id, not the account id, and the principals route returns it.
  const actorId = readFileSync(
    path.join(
      __dirname,
      '../../../../data/test-dbs',
      `ui-owner-${process.env.UI_SMOKE_PORT ?? 3100}.json.actor`,
    ),
    'utf8',
  ).trim()
  const wsRes = await request.post('/api/workspaces', {
    headers: SAME_ORIGIN,
    data: {
      action: 'create-tenant',
      name: `Principals ${stamp}`,
      creatorId: actorId,
      creatorEmail: 'owner@example.com',
    },
  })
  expect(
    wsRes.ok(),
    `workspaces create ${wsRes.status()} ${(await wsRes.text()).slice(0, 200)}`,
  ).toBeTruthy()
  const { workspaceId } = (await wsRes.json()) as { workspaceId: string }
  expect(workspaceId).toBeTruthy()
  const principals = await request.get(
    `/api/workspace/principals?workspaceId=${encodeURIComponent(workspaceId)}`,
  )
  expect(principals.ok(), `principals ${principals.status()}`).toBeTruthy()
  const { selfMemberId } = (await principals.json()) as { selfMemberId: string | null }
  expect(selfMemberId).toBeTruthy()

  // A pending invite is a principal row too (PRM-108 rule 1): it renders the
  // Pending chip instead of a role.
  const invite = await request.post('/api/workspaces/invites', {
    headers: SAME_ORIGIN,
    data: { workspaceId, actorId: selfMemberId, email: 'pending@shots.test', role: 'editor' },
  })
  expect(
    invite.ok(),
    `invite ${invite.status()} ${(await invite.text()).slice(0, 200)}`,
  ).toBeTruthy()
  sharedWorkspaceId = workspaceId
  return workspaceId
}

for (const look of LOOKS)
  test(`principals members ${look.theme}${look.rtl ? ' ar' : ' en'}`, async ({ page, request }) => {
    const t = look.rtl ? TEXT.ar : TEXT.en
    const stamp = `${Date.now()}-${look.theme}-${look.rtl ? 'ar' : 'en'}`
    const workspaceId = await seed(request, stamp)

    await page.setViewportSize({ width: 1280, height: 900 })
    await page.addInitScript(() => localStorage.setItem('lh-onboarding-dismissed', '1'))
    await prepare(page, look)
    await page.addInitScript((id) => {
      window.localStorage.setItem('pages-active-workspace', id)
    }, workspaceId)
    const diag: string[] = []
    page.on('console', (m) => diag.push(`console.${m.type()}: ${m.text().slice(0, 200)}`))
    page.on('pageerror', (e) => diag.push(`pageerror: ${String(e).slice(0, 200)}`))
    await page.goto('/workspace-members', { waitUntil: 'domcontentloaded' })
    await applyLook(page, look)

    try {
      await expect(page.getByRole('heading', { name: t.members, exact: true })).toBeVisible({
        timeout: 25000,
      })
    } catch (err) {
      const body = await page
        .locator('body')
        .innerText()
        .catch(() => '<no body>')
      throw new Error(
        `members heading missing. url=${page.url()} body=${body.slice(0, 400)} diag=${diag.slice(0, 15).join(' | ')}`,
        { cause: err },
      )
    }
    await expect(page.getByText(t.ceiling, { exact: false })).toBeVisible()
    await expect(page.getByRole('button', { name: t.showRemoved, exact: true })).toBeVisible()
    // The pending invite renders the state chip, never a role.
    await expect(page.locator('[data-principal-state="pending"]').first()).toBeVisible()
    expect(await fitsViewport(page)).toBeTruthy()

    await page.screenshot({ path: shotPath('l5e-principals', 'members', look), fullPage: true })
  })

for (const look of LOOKS)
  test(`principals account ${look.theme}${look.rtl ? ' ar' : ' en'}`, async ({ page, request }) => {
    const t = look.rtl ? TEXT.ar : TEXT.en
    const stamp = `${Date.now()}-acct-${look.theme}-${look.rtl ? 'ar' : 'en'}`
    const workspaceId = await seed(request, stamp)

    await page.setViewportSize({ width: 1280, height: 900 })
    await page.addInitScript(() => localStorage.setItem('lh-onboarding-dismissed', '1'))
    await prepare(page, look)
    await page.addInitScript((id) => {
      window.localStorage.setItem('pages-active-workspace', id)
    }, workspaceId)
    await page.goto('/settings/account', { waitUntil: 'domcontentloaded' })
    await applyLook(page, look)

    await expect(page.getByLabel(t.handleLabel, { exact: true })).toBeVisible({ timeout: 25000 })
    await expect(page.getByLabel(t.emailLabel, { exact: true })).toBeVisible()
    // PRM-101 Arabic note: the handle field stays LTR inside an RTL page.
    const dir = await page.getByLabel(t.handleLabel, { exact: true }).getAttribute('dir')
    expect(dir).toBe('ltr')
    expect(await fitsViewport(page)).toBeTruthy()

    await page.screenshot({ path: shotPath('l5e-principals', 'account', look), fullPage: true })
  })

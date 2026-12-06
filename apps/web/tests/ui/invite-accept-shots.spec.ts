/**
 * The invite link screen (L5d, spec 11 PRM-021) in English and Arabic (RTL),
 * dark and light. One workspace and one invite for the whole file, made
 * through the real routes as the paired owner.
 *
 * Screenshots go to ui-screenshots/l5d-invites/, which CI uploads as an artifact.
 */
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { test, expect } from '@playwright/test'

const OUT = 'ui-screenshots/l5d-invites'

test.describe.configure({ mode: 'serial' })

let inviteToken: string | null = null

for (const locale of ['en', 'ar'] as const) {
  for (const theme of ['dark', 'light'] as const) {
    test(`invite accept card (${locale}, ${theme})`, async ({ page, request, baseURL }) => {
      if (!inviteToken) {
        const origin = new URL(baseURL ?? 'http://localhost:3100').origin
        const actorId = readFileSync(
          path.join(
            __dirname,
            '../../../../data/test-dbs',
            `ui-owner-${process.env.UI_SMOKE_PORT ?? 3100}.json.actor`,
          ),
          'utf8',
        ).trim()
        const ws = await request.post('/api/workspaces', {
          data: {
            action: 'create-tenant',
            name: 'Invite shots',
            creatorId: actorId,
            creatorEmail: 'owner@example.com',
          },
          headers: { origin },
        })
        expect(ws.ok(), await ws.text()).toBeTruthy()
        const { workspaceId } = await ws.json()
        // The invite route takes the owner's member id, not the account id; the principals route returns it.
        const principals = await request.get(
          `/api/workspace/principals?workspaceId=${encodeURIComponent(workspaceId)}`,
        )
        expect(principals.ok(), await principals.text()).toBeTruthy()
        const { selfMemberId } = (await principals.json()) as { selfMemberId: string | null }
        expect(selfMemberId).toBeTruthy()
        const inv = await request.post('/api/workspaces/invites', {
          data: { workspaceId, actorId: selfMemberId, email: 'new@example.com', role: 'editor' },
          headers: { origin },
        })
        expect(inv.status(), await inv.text()).toBe(201)
        inviteToken = (await inv.json()).token as string
      }
      await page.addInitScript(
        ([l, th]) => {
          window.localStorage.setItem('lh-onboarding-dismissed', '1')
          window.localStorage.setItem('lh-theme', th)
          window.localStorage.setItem('language.locale', JSON.stringify(l))
        },
        [locale, theme],
      )
      await page.goto(`/invite/detail?token=${inviteToken}`)
      await expect(page.getByTestId('invite-state-acceptable')).toBeVisible({ timeout: 30_000 })
      await expect(
        page.getByRole('button', { name: locale === 'en' ? 'Accept invite' : 'قبول الدعوة' }),
      ).toBeVisible()
      if (locale === 'ar') await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
      await page.screenshot({ path: `${OUT}/invite-${locale}-${theme}.png`, fullPage: true })
    })
  }
}

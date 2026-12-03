/**
 * The billing screen at 360 and in Arabic, as real pixels (unit C5).
 *
 * The DOM tests under tests/dom/ prove behaviour with no layout engine. This is the other half: the
 * page in headless Chrome at a phone width and a desktop width, in both directions, with the overflow
 * measurement beside each shot. It uses the same harness as the other shots specs
 * (tests/ui/setup/with-test-server.mjs boots the app on an isolated DB clone and pairs an owner), so
 * what it photographs is the served app, not a mock of it.
 *
 * Run: npx playwright test billing-render-shots --project=chromium
 *
 * Not yet run to completion anywhere: the machine this was written on has 1993 MB of RAM and
 * `next dev` hangs at `Compiling /settings/billing`, so the first real run is owed to a box with room
 * for the compile. Everything below the boot is unverified until then.
 */
import { expect, test, type Page } from '@playwright/test'
import Database from 'better-sqlite3'
import { readdirSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fitsViewport, prepare } from './studios-shots-helpers'

const SAME_ORIGIN = { Origin: `http://localhost:${process.env.UI_SMOKE_PORT ?? 3100}` }
const OUT = '/downloads'

function cloneDbPath(): string {
  const dir = path.resolve(__dirname, '../../../../data/test-dbs')
  const files = readdirSync(dir)
    .filter((f) => f.startsWith('ui-smoke-') && f.endsWith('.db'))
    .map((f) => path.join(dir, f))
    .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)
  if (files.length === 0) throw new Error(`no clone db under ${dir}`)
  return files[0]!
}

function seedBilling(workspaceId: string) {
  const db = new Database(cloneDbPath())
  const now = new Date().toISOString()
  const day = now.slice(0, 10)
  db.prepare(
    `INSERT OR REPLACE INTO billing_profiles
       (workspace_id, currency, currency_exponent, period, plan_amount_minor, payment,
        provider_supports_pause, provider_max_pause_days, paused_until, last_currency_change_on,
        retention_years, retention_source_note, updated_at)
     VALUES (?, 'USD', 2, 'annual', 490000, ?, 1, 60, NULL, NULL, 7, 'Egyptian tax law, article 24', ?)`,
  ).run(workspaceId, JSON.stringify({ brand: 'Visa', last4: '4242', expiry: '04/28' }), now)
  const invoice = (id: string, number: string, seq: number, issuedAt: string, taxMinor: number) =>
    db
      .prepare(
        `INSERT OR REPLACE INTO billing_invoices
           (id, workspace_id, number, prefix, year, sequence, kind, status, issued_at, period_start,
            period_end, currency, currency_exponent, subtotal_minor, tax_rate_percent, tax_base_minor,
            tax_amount_minor, tax_assessed, tax_basis_note, lines, voided_at, void_reason, dispute)
         VALUES (?, ?, ?, 'INV', 2026, ?, 'invoice', 'issued', ?, ?, ?, 'USD', 2, 490000, 14, 490000,
                 ?, 1, '', ?, NULL, NULL, NULL)`,
      )
      .run(
        id,
        workspaceId,
        number,
        seq,
        issuedAt,
        issuedAt,
        issuedAt,
        taxMinor,
        JSON.stringify([
          {
            description: 'Annual plan, 5 seats',
            quantity: 5,
            unit: 'seat',
            amountMinor: 490000,
            period: 'annual',
          },
          {
            description: 'Onboarding workshop (one-off)',
            quantity: 1,
            unit: 'session',
            amountMinor: 150000,
            period: 'one-time',
          },
        ]),
      )
  invoice('inv-render-1', 'INV-2026-0001', 1, '2026-04-01', 68600)
  invoice('inv-render-2', 'INV-2026-0002', 2, '2026-05-01', 68600)
  db.prepare(
    `INSERT OR REPLACE INTO billing_quotes
       (id, workspace_id, number, plan, seats, period, currency, currency_exponent, lines, total_minor,
        priced_on, issued_on, expires_on, state, accepted_on, issued_by)
     VALUES (?, ?, 'QTE-2026-0007', 'team', 5, 'annual', 'USD', 2, ?, 640000, ?, ?, '2026-12-31', 'open', NULL, 'user-render'),
            (?, ?, 'QTE-2026-0003', 'team', 3, 'monthly', 'USD', 2, ?, 135000, ?, ?, '2026-06-30', 'accepted', '2026-05-02', 'user-render')`,
  ).run(
    'qte-render-1',
    workspaceId,
    JSON.stringify([
      { label: 'Team plan, 5 seats, annual', amountMinor: 490000 },
      { label: 'Onboarding workshop', amountMinor: 150000 },
    ]),
    day,
    day,
    'qte-render-2',
    workspaceId,
    JSON.stringify([{ label: 'Team plan, 3 seats, monthly', amountMinor: 135000 }]),
    day,
    day,
  )
  db.prepare(
    `INSERT OR REPLACE INTO billing_settlements
       (id, workspace_id, invoice_id, kind, method, settled_on, reference_note, actor_id, recorded_at)
     VALUES ('set-render-1', ?, 'inv-render-1', 'settlement', 'bank-transfer', '2026-04-08',
             'Bank transfer, reference 8891-22', 'user-render', ?)`,
  ).run(workspaceId, now)
  db.prepare(
    `INSERT OR REPLACE INTO billing_exemptions
       (id, workspace_id, kind, authority_id, evidence_ref, state, claimed_by, claimed_on, decided_on, decided_via)
     VALUES ('exe-render-1', ?, 'charity', 'EG-TAX-4432-0091', 'letter-2026-01.pdf', 'pending', 'user-render', '2026-05-04', NULL, NULL),
            ('exe-render-2', ?, 'education', 'EG-TAX-4432-0044', 'letter-2025-11.pdf', 'verified', 'user-render', '2025-11-02', '2025-11-20', 'manual-review')`,
  ).run(workspaceId, workspaceId)
  db.prepare(
    `INSERT OR REPLACE INTO billing_number_gaps
       (id, workspace_id, sequence, number, reason, recorded_on)
     VALUES ('gap-render-1', ?, 3, 'INV-2026-0003', 'rollback', '2026-05-02')`,
  ).run(workspaceId)
  db.close()
}

async function offenders(page: Page) {
  return page.evaluate(() => {
    const vw = window.innerWidth
    const out: { tag: string; cls: string; text: string; right: number; width: number }[] = []
    for (const el of Array.from(document.querySelectorAll('body *'))) {
      const r = el.getBoundingClientRect()
      if (r.width === 0 || r.height === 0) continue
      if (r.right > vw + 1 || r.left < -1) {
        const style = getComputedStyle(el)
        if (style.position === 'fixed' && style.visibility === 'hidden') continue
        out.push({
          tag: el.tagName.toLowerCase(),
          cls: (el.className || '').toString().slice(0, 120),
          text: (el.textContent || '').trim().slice(0, 80),
          right: Math.round(r.right),
          width: Math.round(r.width),
        })
      }
      if (out.length >= 40) break
    }
    return out
  })
}

const LOOKS_BILLING = [
  { name: 'en-360', width: 360, rtl: false },
  { name: 'ar-360', width: 360, rtl: true },
  { name: 'en-1440', width: 1440, rtl: false },
  { name: 'ar-1440', width: 1440, rtl: true },
]

test.describe('billing render shots', () => {
  test.setTimeout(300_000)

  test('shots at 360 and in Arabic', async ({ page, request }) => {
    const stamp = Date.now().toString(36)
    const wsRes = await request.post('/api/workspaces', {
      headers: SAME_ORIGIN,
      data: { action: 'create', name: `Billing Shots ${stamp}` },
    })
    expect(
      wsRes.ok(),
      `workspaces create ${wsRes.status()} ${(await wsRes.text()).slice(0, 300)}`,
    ).toBeTruthy()
    const ws = (await wsRes.json()) as { workspace?: { id: string }; id?: string }
    const workspaceId = ws.workspace?.id ?? ws.id!
    expect(workspaceId).toBeTruthy()
    seedBilling(workspaceId)

    const report: Record<string, unknown> = { workspaceId, looks: {}, consoleErrors: [] }
    page.on('console', (m) => {
      if (m.type() === 'error') (report.consoleErrors as string[]).push(m.text().slice(0, 300))
    })
    page.on('response', (r) => {
      if (r.url().includes('/api/billing/') && r.status() >= 400) {
        ;(report.consoleErrors as string[]).push(`${r.status()} ${r.url()}`)
      }
    })

    for (const look of LOOKS_BILLING) {
      await page.setViewportSize({ width: look.width, height: 900 })
      await prepare(page, { theme: 'light', rtl: look.rtl })
      await page.goto('/settings/billing', { waitUntil: 'domcontentloaded' })
      // No applyLook here on purpose: the app is supposed to set <html dir> from the stored
      // language itself, and forcing it would hide the case where it does not.
      // Wait for the section chrome rather than a fixed delay: the sections fetch after mount.
      await page
        .getByRole('heading', { name: look.rtl ? 'الخطة' : 'Plan' })
        .first()
        .waitFor({ timeout: 120_000 })
        .catch(() => {})
      await page.waitForLoadState('networkidle').catch(() => {})
      await page.waitForTimeout(1500)

      const fits = await fitsViewport(page)
      const bad = await offenders(page)
      const dir = await page.evaluate(() => document.documentElement.dir || '(none)')
      const lang = await page.evaluate(() => document.documentElement.lang || '(none)')
      report.looks[look.name] = { fits, dir, lang, offenders: bad }
      await page.screenshot({ path: `${OUT}/billing-${look.name}.png`, fullPage: true })
    }

    writeFileSync(`${OUT}/billing-render-report.json`, JSON.stringify(report, null, 2))
    console.log(JSON.stringify(report, null, 2).slice(0, 6000))
  })
})

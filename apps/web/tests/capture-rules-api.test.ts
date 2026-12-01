/**
 * /api/capture/rules against an isolated temp database (spec 17.25, RLS-001 and RLS-002;
 * migration 230).
 *
 * Migration 230 is registered by the integrator when this lands, so the test applies its DDL
 * directly, like the saved-searches test does for 229. Covers the route contract the pure and
 * repo tests cannot see: zod parsing, the 201/400/404 statuses with the stable `code` tag, the
 * preview query flag, and the undo round trip. CI only.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { OwnerRequest as Request } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-capture-rules-')), 'api.db')

let Collection: {
  GET: typeof import('@/server/handlers/capture/rules/route').GET
  POST: typeof import('@/server/handlers/capture/rules/route').POST
  PATCH: typeof import('@/server/handlers/capture/rules/route').PATCH
  DELETE: typeof import('@/server/handlers/capture/rules/route').DELETE
}
let Preview: { GET: typeof import('@/server/handlers/capture/rules/preview/route').GET }
let Undo: { POST: typeof import('@/server/handlers/capture/rules/undo/route').POST }

const req = (url: string, method: string, body?: unknown) =>
  new Request(`http://localhost${url}`, {
    method,
    headers: { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

beforeAll(async () => {
  const dbm = await import('@learning-hub/db')
  // Stand-in for the integrator's registration of migration 230 (idempotent, matches its DDL).
  const raw = dbm.getRawDb()
  raw.exec(`CREATE TABLE IF NOT EXISTS "capture_rules" (
    "id" INTEGER PRIMARY KEY AUTOINCREMENT,
    "rule_key" TEXT NOT NULL,
    "condition_type" TEXT NOT NULL,
    "condition_value" TEXT NOT NULL,
    "action_type" TEXT NOT NULL,
    "action_value" TEXT NOT NULL DEFAULT '',
    "enabled" INTEGER NOT NULL DEFAULT 1,
    "position" INTEGER NOT NULL DEFAULT 0,
    "created_at" TEXT NOT NULL,
    "updated_at" TEXT NOT NULL,
    "deleted_at" TEXT
  );`)
  // Like migration 230: drop the full index ensureSchema may have created (its DDL drops WHERE).
  raw.exec(`DROP INDEX IF EXISTS "capture_rules_rule_key_uq";`)
  raw.exec(
    `CREATE UNIQUE INDEX IF NOT EXISTS "capture_rules_rule_key_uq" ON "capture_rules" ("rule_key") WHERE "deleted_at" IS NULL;`,
  )
  raw.exec(`CREATE TABLE IF NOT EXISTS "capture_rule_log" (
    "id" INTEGER PRIMARY KEY AUTOINCREMENT,
    "capture_id" INTEGER NOT NULL,
    "rule_key" TEXT NOT NULL,
    "action_type" TEXT NOT NULL,
    "action_value" TEXT NOT NULL DEFAULT '',
    "tags_before" TEXT,
    "course_before" TEXT,
    "pinned_before" INTEGER,
    "applied_at" TEXT NOT NULL,
    "run_id" TEXT NOT NULL
  );`)
  raw.exec(
    `CREATE INDEX IF NOT EXISTS "capture_rule_log_capture_idx" ON "capture_rule_log" ("capture_id");`,
  )
  for (const ddl of [
    `ALTER TABLE "quick_captures" ADD COLUMN "pinned" INTEGER NOT NULL DEFAULT 0`,
    `ALTER TABLE "quick_captures" ADD COLUMN "course" TEXT`,
  ]) {
    try {
      raw.exec(ddl)
    } catch {
      // SQLite has no ADD COLUMN IF NOT EXISTS; a repeated run reports a duplicate column.
    }
  }
  Collection = await import('@/server/handlers/capture/rules/route')
  Preview = await import('@/server/handlers/capture/rules/preview/route')
  Undo = await import('@/server/handlers/capture/rules/undo/route')
})

describe('/api/capture/rules', () => {
  it('creates rules in run order and refuses a duplicate with the stable code', async () => {
    const created = await Collection.POST(
      req('/api/capture/rules', 'POST', {
        condition: { type: 'contains', value: 'biology' },
        action: { type: 'add-tag', value: 'bio' },
      }),
    )
    expect(created.status).toBe(201)
    const createdJson = await created.json()
    expect(createdJson.rule).toMatchObject({
      condition: { type: 'contains', value: 'biology' },
      action: { type: 'add-tag', value: 'bio' },
      enabled: true,
    })

    await Collection.POST(
      req('/api/capture/rules', 'POST', {
        condition: { type: 'source', value: 'example.edu' },
        action: { type: 'pin', value: '' },
      }),
    )
    const list = await (await Collection.GET(req('/api/capture/rules', 'GET'))).json()
    expect(list.rules.map((r: { condition: { value: string } }) => r.condition.value)).toEqual([
      'biology',
      'example.edu',
    ])
    expect(list.conflicts).toEqual([])

    const dup = await Collection.POST(
      req('/api/capture/rules', 'POST', {
        condition: { type: 'contains', value: 'Biology' },
        action: { type: 'add-tag', value: 'bio' },
      }),
    )
    expect(dup.status).toBe(400)
    expect(await dup.json()).toMatchObject({ code: 'duplicate' })

    const empty = await Collection.POST(
      req('/api/capture/rules', 'POST', {
        condition: { type: 'contains', value: '  ' },
        action: { type: 'add-tag', value: 'x' },
      }),
    )
    expect(empty.status).toBe(400)
    expect(await empty.json()).toMatchObject({ code: 'empty-value' })
  })

  it('pauses and resumes a rule by key, and 404s an unknown key', async () => {
    const list = await (await Collection.GET(req('/api/capture/rules', 'GET'))).json()
    const key = list.rules[0].id as string
    const paused = await Collection.PATCH(
      req('/api/capture/rules', 'PATCH', { ruleKey: key, enabled: false }),
    )
    expect(paused.status).toBe(200)
    const after = await (await Collection.GET(req('/api/capture/rules', 'GET'))).json()
    expect(after.rules[0].enabled).toBe(false)

    const missing = await Collection.PATCH(
      req('/api/capture/rules', 'PATCH', { ruleKey: 'rule_nope', enabled: true }),
    )
    expect(missing.status).toBe(404)
    expect(await missing.json()).toMatchObject({ code: 'not-found' })

    await Collection.PATCH(req('/api/capture/rules', 'PATCH', { ruleKey: key, enabled: true }))
  })

  it('previews rules over the newest captures without writing anything', async () => {
    const dbm = await import('@learning-hub/db')
    dbm.createQuickCapture({ text: 'mitochondria is the powerhouse of the cell' })
    dbm.createQuickCapture({ text: 'a biology lecture note' })
    const res = await Preview.GET(req('/api/capture/rules/preview?stopOnFirstMatch=0', 'GET'))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.captures.length).toBeGreaterThanOrEqual(2)
    const rules = await (await Collection.GET(req('/api/capture/rules', 'GET'))).json()
    const containsKey = rules.rules[0].id as string
    const hit = body.preview.find((h: { ruleId: string }) => h.ruleId === containsKey)
    expect(hit.captureIndexes.length).toBeGreaterThanOrEqual(1)
    // The dry run wrote nothing: the preview leaves no rule log behind.
    const dbmLog = await import('@learning-hub/db')
    expect(dbmLog.captureRulesRepo.listRuleLog()).toEqual([])
  })

  it('undoes exactly one run and then reports nothing left', async () => {
    const dbm = await import('@learning-hub/db')
    const capture = dbm.createQuickCapture({ text: 'more biology notes' })
    const run = dbm.captureRulesRepo.applyRulesToCapture(capture.id)
    expect(run.applied).toBeGreaterThanOrEqual(1)
    const list = await (await Collection.GET(req('/api/capture/rules', 'GET'))).json()
    const key = list.rules[0].id as string

    const undone = await Undo.POST(req('/api/capture/rules/undo', 'POST', { ruleKey: key }))
    expect(undone.status).toBe(200)
    const undoneJson = await undone.json()
    expect(undoneJson.reverted).toBeGreaterThanOrEqual(1)

    const again = await Undo.POST(req('/api/capture/rules/undo', 'POST', { ruleKey: key }))
    expect((await again.json()).reverted).toBe(0)
    const unknown = await Undo.POST(
      req('/api/capture/rules/undo', 'POST', { ruleKey: 'rule_nope' }),
    )
    expect((await unknown.json()).reverted).toBe(0)
  })

  it('deletes a rule by key and keeps the remaining list', async () => {
    const list = await (await Collection.GET(req('/api/capture/rules', 'GET'))).json()
    const key = list.rules[1].id as string
    const gone = await Collection.DELETE(req('/api/capture/rules', 'DELETE', { ruleKey: key }))
    expect(gone.status).toBe(200)
    const after = await (await Collection.GET(req('/api/capture/rules', 'GET'))).json()
    expect(after.rules.map((r: { id: string }) => r.id)).not.toContain(key)
  })
})

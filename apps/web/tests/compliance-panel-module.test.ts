/**
 * The compliance checklist screen and the module that owns the checklist (CPL-001 to CPL-003).
 *
 * The rules this test holds, because a screen that guesses is worse than no screen:
 *
 * - every item in the closed list is on the screen, in the module's order, and an item with no
 *   reading is `unknown`, never `on`;
 * - a reading's detail survives to the row, so `unknown` always carries its reason and `partial`
 *   its named gap;
 * - there is no score and no percentage anywhere in the payload;
 * - the export says what it is not, and is dated;
 * - every state the module can produce has a label in both locales, so an Arabic page never falls
 *   back to an English state name.
 */
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n'
import {
  CHECKLIST_ITEMS,
  CHECKLIST_NO_SCORE_NOTE,
  CHECKLIST_STATEMENT,
  ITEM_COPY,
  checklist,
  checklistSnapshot,
  controlState,
  type ControlReading,
  type ItemState,
} from '@learning-hub/core/admin/compliance'
import {
  ENFORCEMENT_WIRING,
  enforcementWired,
} from '@learning-hub/core/admin/enforcement-wiring.generated'
import { fileURLToPath } from 'node:url'

const WEB = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const en = createTranslator('en').t
const ar = createTranslator('ar').t

const STATES: ItemState[] = ['on', 'off', 'partial', 'unknown', 'unavailable']

function readings(state: ItemState): ControlReading[] {
  return CHECKLIST_ITEMS.map((item) => ({ item, state }))
}

describe('the checklist is the module, not a second copy', () => {
  it('shows every item in the module order and nothing else', () => {
    const body = checklist(readings('on'))
    expect(body.rows.map((row) => row.item)).toEqual([...CHECKLIST_ITEMS])
    expect(body.rows).toHaveLength(7)
  })

  it('keeps the module statement and says there is no score', () => {
    const body = checklist(readings('on'))
    expect(body.statement).toBe(CHECKLIST_STATEMENT)
    expect(body.noScoreNote).toBe(CHECKLIST_NO_SCORE_NOTE)
    expect(body.score).toBeNull()
    expect(JSON.stringify(body)).not.toMatch(/score"\s*:\s*\d/)
  })

  it('carries the module title, cost and screen for every item', () => {
    const body = checklist(readings('on'))
    for (const row of body.rows) {
      expect(row.title).toBe(ITEM_COPY[row.item].title)
      expect(row.cost).toBe(ITEM_COPY[row.item].cost)
      expect(row.action).toBe(`open ${ITEM_COPY[row.item].screen}`)
    }
  })
})

describe('a state nobody read is unknown, with its reason', () => {
  it('reports unknown for an item with no reading at all', () => {
    const body = checklist([])
    expect(body.rows.every((row) => row.state === 'unknown')).toBe(true)
    expect(body.rows.some((row) => row.state === 'on')).toBe(false)
  })

  it('keeps the reason a read failed on the row', () => {
    const body = checklist([
      { item: 'audit_log', state: 'unknown', detail: 'The audit_log read failed: no such table' },
    ])
    const row = body.rows.find((r) => r.item === 'audit_log')
    expect(row?.state).toBe('unknown')
    expect(row?.detail).toBe('The audit_log read failed: no such table')
  })

  it('keeps the named gap on a partial item', () => {
    const body = checklist([
      { item: 'region_pin', state: 'partial', detail: 'assigned at creation, not chosen' },
    ])
    expect(body.rows.find((r) => r.item === 'region_pin')?.detail).toBe(
      'assigned at creation, not chosen',
    )
  })

  it('names the plan an unavailable item needs', () => {
    const body = checklist([{ item: 'ip_allow_list', state: 'unavailable', planName: 'pro' }])
    const row = body.rows.find((r) => r.item === 'ip_allow_list')
    expect(row?.state).toBe('unavailable')
    expect(row?.detail).toContain('pro')
  })
})

describe('the export is dated and says what it is not', () => {
  it('writes a dated file that disclaims being an attestation', () => {
    const body = checklist(readings('off'))
    const at = '2026-12-03T04:52:00.000Z'
    const snapshot = checklistSnapshot({
      workspaceName: 'A workspace',
      at,
      rows: body.rows,
      versions: { agreement: '4' },
    })
    expect(snapshot.attestation).toBe(false)
    expect(snapshot.dated).toBe(at)
    expect(snapshot.filename).toBe('compliance-snapshot-2026-12-03.txt')
    expect(snapshot.body).toContain('A workspace')
    expect(snapshot.body).toContain(at)
    expect(snapshot.body).toContain('not an attestation')
    // The version travels with the item it belongs to.
    expect(snapshot.body).toMatch(/Data processing agreement: off \(version 4\)/)
  })
})

describe('every state the module can produce has a label in both locales', () => {
  it('translates the five states, and the screen chrome, in en and ar', () => {
    for (const state of STATES) {
      const key = `compliance.state.${state}`
      expect(en(key), key).not.toBe(key)
      expect(ar(key), key).not.toBe(key)
      expect(en(key)).not.toBe(ar(key))
    }
    for (const key of [
      'compliance.title',
      'compliance.subtitle',
      'compliance.statement.title',
      'compliance.cost.label',
      'compliance.open',
      'compliance.export.action',
      'compliance.export.hint',
      'compliance.readAt',
      'compliance.error.title',
      'compliance.error.body',
    ]) {
      expect(en(key), key).not.toBe(key)
      expect(ar(key), key).not.toBe(key)
    }
  })
})

describe('a stored policy is not an enforced one', () => {
  it('says on only when the policy exists and something reads it', () => {
    expect(controlState({ policyPresent: false, enforced: false })).toBe('off')
    expect(controlState({ policyPresent: false, enforced: true })).toBe('off')
    expect(controlState({ policyPresent: true, enforced: false })).toBe('partial')
    expect(controlState({ policyPresent: true, enforced: true })).toBe('on')
  })

  it('measures the wiring instead of remembering it', () => {
    // The generated file is stale if this recomputation disagrees with it. When someone wires the
    // enforcement, this test fails until the file is regenerated, and the screen then flips by
    // itself rather than waiting for a hand-edit.
    const root = resolve(WEB, '..', '..')
    const names = ENFORCEMENT_WIRING.map((row) => row.entryPoint)
    const found: Record<string, string[]> = Object.fromEntries(names.map((n) => [n, []]))

    const walk = (dir: string) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        if (entry.name === 'node_modules' || entry.name === '.next' || entry.name === 'tests')
          continue
        const full = join(dir, entry.name)
        if (entry.isDirectory()) {
          walk(full)
          continue
        }
        if (!entry.name.endsWith('.ts') && !entry.name.endsWith('.tsx')) continue
        if (entry.name.endsWith('.test.ts') || entry.name.endsWith('.test.tsx')) continue
        const text = readFileSync(full, 'utf8')
        for (const match of text.matchAll(/import\s+(?:type\s+)?\{([^}]*)\}\s*from\s*'[^']+'/g)) {
          const imported = match[1].split(',').map((n) =>
            n
              .trim()
              .replace(/^type\s+/, '')
              .split(/\s+as\s+/)[0]
              .trim(),
          )
          const rel = relative(root, full)
          // A component paints a policy; it does not guard a request, so only a request-path file
          // counts as enforcement (the same rule `scripts/enforcement-wiring.mjs` applies).
          const ui = /^apps\/web\/src\/(components|ui|hooks)\//.test(rel)
          const appOnly =
            rel.startsWith('apps/web/src/app/') && !rel.startsWith('apps/web/src/app/api/')
          if (ui || appOnly) continue
          for (const name of imported) {
            if (found[name]) found[name].push(rel)
          }
        }
      }
    }
    walk(join(root, 'apps'))
    walk(join(root, 'packages'))

    for (const row of ENFORCEMENT_WIRING) {
      const importers = found[row.entryPoint].filter((file) => file !== row.module).sort()
      expect(importers, `${row.entryPoint} importers`).toEqual([...row.importedBy].sort())
      expect(row.wired).toBe(importers.length > 0)
      expect(enforcementWired(row.item)).toBe(row.wired)
    }
  })

  it('names the enforcement export in the module that owns it', () => {
    const root = resolve(WEB, '..', '..')
    for (const row of ENFORCEMENT_WIRING) {
      const source = readFileSync(join(root, row.module), 'utf8')
      expect(source, `${row.module} exports ${row.entryPoint}`).toContain(
        `export function ${row.entryPoint}`,
      )
    }
  })
})

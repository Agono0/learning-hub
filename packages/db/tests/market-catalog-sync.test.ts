/** The market_items table and DEFAULT_MARKET_CATALOG must agree (spec 07/MKT-39100, MKT-39101). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { DEFAULT_MARKET_CATALOG } from '@learning-hub/core/world'
import { initDb, setDb, type LearningHubDB } from '../src/index'
import { marketItems } from '../src/schema'

let db: LearningHubDB
beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-market-')), 'm.db') })
  setDb(db)
})
afterAll(() => {
  try {
    ;(db as unknown as { close?: () => void }).close?.()
  } catch {
    /* ignore */
  }
})

describe('market catalog table vs code', () => {
  it('lists ids present in one and not the other, and rows that differ', () => {
    const rows = db.select().from(marketItems).all()
    const table = new Map(rows.map((r) => [r.id, r]))
    const code = new Map(DEFAULT_MARKET_CATALOG.map((i) => [i.id, i]))
    const missingInTable = [...code.keys()].filter((id) => !table.has(id))
    const missingInCode = [...table.keys()].filter((id) => !code.has(id))
    const differing: string[] = []
    for (const [id, item] of code) {
      const row = table.get(id)
      if (!row) continue
      if (
        row.category !== item.category ||
        row.priceCoins !== item.priceCoins ||
        row.rarity !== item.rarity ||
        row.name !== item.name
      ) {
        differing.push(id)
      }
    }
    expect({ missingInTable, missingInCode, differing }).toEqual({
      missingInTable: [],
      missingInCode: [],
      differing: [],
    })
  })
})

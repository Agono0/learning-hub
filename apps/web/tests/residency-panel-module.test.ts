/**
 * The residency screen and the module that owns the residency rules (DRS-001/002).
 *
 * The screen renders lists the module owns; this test is the link between them, so a list the module
 * grows cannot reach the screen as a missing key, and a region the module refuses cannot be shown as
 * available.
 */
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n'
import {
  RESIDENCY_COVERED,
  RESIDENCY_COVERED_IDS,
  RESIDENCY_EXCEPTIONS,
  assignedRegion,
  chooseRegion,
  residencyRow,
} from '@learning-hub/core/admin/residency'

const en = createTranslator('en').t
const ar = createTranslator('ar').t

describe('the residency screen speaks for the module', () => {
  it('has a sentence in both locales for every covered kind and every exception', () => {
    expect(RESIDENCY_COVERED_IDS).toHaveLength(RESIDENCY_COVERED.length)
    for (const id of RESIDENCY_COVERED_IDS) {
      expect(en(`residency.covered.${id}`)).not.toBe(`residency.covered.${id}`)
      expect(ar(`residency.covered.${id}`)).not.toBe(`residency.covered.${id}`)
    }
    for (const entry of RESIDENCY_EXCEPTIONS) {
      expect(en(`residency.exception.${entry.id}.what`)).not.toBe(
        `residency.exception.${entry.id}.what`,
      )
      expect(ar(`residency.exception.${entry.id}.why`)).not.toBe(
        `residency.exception.${entry.id}.why`,
      )
    }
  })

  it('refuses a region this deployment does not run, and names the ones it does', () => {
    const refused = chooseRegion({ region: 'mars-olympus', chosenOn: '2026-01-01' })
    expect(refused.ok).toBe(false)
    expect(refused.ok === false && refused.reason).toContain('eu-central')
  })

  it('labels a workspace from before regions as assigned, not chosen', () => {
    const record = assignedRegion({ measured: 'eu-central', assignedOn: '2025-01-01' })
    const row = residencyRow(record)
    expect(record.chosen).toBe(false)
    expect(row.line).toContain('assigned')
    expect(row.covered).toBe(RESIDENCY_COVERED)
    expect(row.exceptions).toHaveLength(RESIDENCY_EXCEPTIONS.length)
  })
})

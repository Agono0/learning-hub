import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/l1-editor-databases'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/l1-editor-databases.ar'
import { en as legacyEn } from '@learning-hub/core/i18n/catalogs/en'
import { ar as legacyAr } from '@learning-hub/core/i18n/catalogs/ar'

/**
 * Database chrome copy lives in the lane catalog, in both locales.
 *
 * Every key the database components ask for must exist in English and Arabic,
 * and the labels that used to be hardcoded stay out of the components.
 */

const here = dirname(fileURLToPath(import.meta.url))
const src = (rel: string) => readFileSync(join(resolve(here, '..'), rel), 'utf8')

const FILES = [
  'src/components/databases/DatabaseWorkspace.tsx',
  'src/components/databases/DatabaseTable.tsx',
  'src/components/databases/DatabaseBoard.tsx',
  'src/components/databases/DatabaseCellEditor.tsx',
  'src/components/databases/DatabaseList.tsx',
  'src/components/databases/DatabaseBulkActions.tsx',
]

describe('database chrome catalog', () => {
  it('defines every lane key in both locales', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(ar).sort())
    expect(Object.keys(en).length).toBeGreaterThan(0)
  })

  it('has no empty or untranslated-looking entries', () => {
    for (const [key, value] of Object.entries(en)) {
      expect(value.trim(), key).not.toBe('')
      expect(ar[key]!.trim(), key).not.toBe('')
    }
    // Arabic copy is Arabic, not a copy of the English string.
    const copied = Object.keys(en).filter((key) => ar[key] === en[key])
    expect(copied).toEqual([])
  })

  it('covers every key the database components ask for', () => {
    const used = new Set<string>()
    for (const file of FILES) {
      for (const match of src(file).matchAll(
        /\bt\(\s*'(database\.(?:workspace|board|cell)\.[A-Za-z.]+)'/g,
      )) {
        used.add(match[1]!)
      }
    }
    expect(used.size).toBeGreaterThan(20)
    // Lane keys plus the legacy catalog they sit beside: both are live.
    const catalogs = [en, legacyEn]
    for (const key of used) {
      expect(
        catalogs.some((c) => c[key]),
        `${key} in en`,
      ).toBe(true)
    }
    const keys = [...used]
    for (const key of keys.filter((k) => en[k])) expect(ar[key], `${key} in ar`).toBeTruthy()
    for (const key of keys.filter((k) => legacyEn[k]))
      expect(legacyAr[key], `${key} in legacy ar`).toBeTruthy()
  })

  it('leaves no hardcoded chrome label in the components', () => {
    const literals = [
      'Local workspace',
      'Choose a collection',
      'Choose workspace',
      'Choose collection',
      'Choose collection',
      'Database views',
      'View actions',
      'View layout',
      'Search this collection',
      'Row windows',
      'Previous rows',
      'Next rows',
      'Property name',
      'Property type',
      'Add property',
      'Add view',
      'Duplicate view',
      'Rename view',
      'Delete view',
      'New row',
      'New workspace',
      'New collection',
      'Rename collection',
      'Open collection page',
      'Database board',
      'Cell could not be saved',
      'Enter a finite number',
      'Enter a valid value',
      'Choose or create a collection to begin.',
    ]
    for (const file of FILES) {
      const source = src(file)
      for (const literal of literals) {
        expect(source.includes(literal), `${file}: ${literal}`).toBe(false)
      }
    }
  })
})

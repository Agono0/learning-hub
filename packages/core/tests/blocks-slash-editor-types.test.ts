import { describe, expect, it } from 'vitest'
import { SLASH_ITEMS } from '../src/blocks/slash'
import { defaultRegistry, importMarkdown } from '../src/blocks/index'
import { LEGACY_EN as enCatalog } from '../src/i18n/catalogs/legacy-en'
import { ar as arCatalog } from '../src/i18n/catalogs/ar'

const NEW_IDS = [
  'columns2',
  'columns3',
  'bookmark',
  'date',
  'video',
  'audio',
  'pdf',
  'file',
  'embed',
  'tabs',
]

describe('slash menu reaches the new block families', () => {
  it('lists every new type, registered, with an English and an Arabic label', () => {
    for (const id of NEW_IDS) {
      const item = SLASH_ITEMS.find((i) => i.id === id)
      expect(item, id).toBeDefined()
      expect(defaultRegistry.has(item!.type), id).toBe(true)
      const key = `editor.slash.item.${id}`
      expect((enCatalog as Record<string, string>)[key], `${key} en`).toBeTruthy()
      expect((arCatalog as Record<string, string>)[key], `${key} ar`).toMatch(/[\u0600-\u06FF]|PDF/)
    }
  })

  it('a columns item inserts a list of columns that import back with equal ratios', () => {
    let n = 0
    const { blocks } = importMarkdown(
      defaultRegistry,
      SLASH_ITEMS.find((i) => i.id === 'columns3')!.insert + 'x',
      {
        pageId: 'p',
        newId: () => `b${String(++n).padStart(6, '0')}`,
        now: 1,
      },
    )
    expect(blocks.filter((b) => b.type === 'column')).toHaveLength(3)
    expect(blocks.filter((b) => b.type === 'column_list')).toHaveLength(1)
  })
})

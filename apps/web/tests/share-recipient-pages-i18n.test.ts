/**
 * The recipient pages speak both languages, with plural forms, and render through the lane
 * instead of English literals (spec 52).
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/share-recipient-pages-S52'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/share-recipient-pages-S52.ar'
import { LANE_FILES } from '@learning-hub/core/i18n/catalogs/lanes/files'
import { COMPONENT_SHARE_LANES } from '../src/components/share/share-lanes'
import '../src/components/share/share-lane-catalogs'

const WEB = join(__dirname, '..')
const read = (p: string) => readFileSync(join(WEB, p), 'utf8')

describe('lane share-recipient-pages-S52', () => {
  it('is registered and named by the share surface', () => {
    expect(LANE_FILES['share-recipient-pages-S52']).toBeDefined()
    expect(COMPONENT_SHARE_LANES).toContain('share-recipient-pages-S52')
  })
  it('has an Arabic value for every English key and no extras', () => {
    expect(Object.keys(ar).sort()).toEqual(Object.keys(en).sort())
  })
  it('gives Arabic one, two, few and many different item counts', () => {
    const t = createTranslator('ar').t
    const forms = [1, 2, 3, 11].map((count) => t('sl52.join.itemCount', { count }))
    expect(new Set(forms).size).toBe(4)
  })
  it('gives English one and other', () => {
    const t = createTranslator('en').t
    expect(t('sl52.join.itemCount', { count: 1 })).toBe('1 item')
    expect(t('sl52.join.itemCount', { count: 5 })).toBe('5 items')
    expect(t('sl52.detail.andMore', { count: 1 })).toBe('…and 1 more')
  })
  it('fills params in both languages', () => {
    for (const l of ['en', 'ar']) {
      const t = createTranslator(l).t
      expect(t('sl52.detail.localVersion', { version: 3 })).toContain('3')
      expect(t('sl52.join.importedAs', { name: 'Deck X' })).toContain('Deck X')
      expect(t('sl52.detail.firstOf', { shown: 100, count: 150 })).toContain('150')
    }
  })
})

describe('the pages render through the lane', () => {
  it('has no English literals left in the detail page, join page or flow', () => {
    for (const f of [
      'app/shared/detail/page.tsx',
      'app/shared/join/page.tsx',
      'src/components/share/JoinFlow.tsx',
    ]) {
      const src = read(f)
      expect(src, f).not.toMatch(/>\s*Back to Shared Materials/)
      expect(src, f).not.toContain("'No channel id was given.'")
      expect(src, f).not.toContain('Join this channel')
      expect(src, f).not.toContain('hosted here<')
      expect(src, f).toContain('sl52.')
    }
  })
  it('takes its rules from the core module, not local copies', () => {
    const d = read('app/shared/detail/page.tsx')
    expect(d).toContain('share-channels/recipient-pages')
    expect(d).not.toContain('JSON.stringify(p.content)')
    expect(read('app/shared/join/page.tsx')).toContain('parseJoinLink')
  })
})

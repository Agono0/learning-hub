import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { SETTINGS_REGISTRY } from '@learning-hub/core'

/**
 * #3356: the reader opened with `unknown setting id: reader.fontScale` because it read four ids
 * through the registry-backed store that the registry never declared. Either the ids are
 * declared, or the reader must not read them through that store.
 */
const source = readFileSync(new URL('../src/ui/EpubReader.tsx', import.meta.url), 'utf8')
const keys = [...source.matchAll(/'(reader\.[A-Za-z]+)'/g)].map((m) => m[1] as string)

describe('EpubReader typography keys', () => {
  it('names the four keys', () => {
    expect(keys.sort()).toEqual(
      ['reader.fontScale', 'reader.lineHeight', 'reader.measure', 'reader.theme'].sort(),
    )
  })
  it('never reads an undeclared id through the registry-backed store', () => {
    const undeclared = keys.filter((k) => !SETTINGS_REGISTRY.has(k))
    if (undeclared.length === 0) return
    expect(source).not.toMatch(/\b(read|write)StoredSetting\s*\(/)
  })
})

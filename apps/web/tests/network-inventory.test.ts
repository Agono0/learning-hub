import { readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { NETWORK_CATEGORIES, NETWORK_INVENTORY, customBaseUrlRow, hostOf, rowForUrl } from '@learning-hub/core/permissions/network-inventory'
import { isBlocked } from '@learning-hub/core'
import { NetworkBlockedError, networkFetch, setNetworkGuard } from '@learning-hub/ai-adapters'
import { parseBlocked } from '../src/lib/network-policy'

const here = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(here, '../../..')

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === 'tests' || name === '.next') continue
    const p = join(dir, name)
    const st = statSync(p)
    if (st.isDirectory()) walk(p, out)
    else if (/\.(ts|tsx)$/.test(name)) out.push(p)
  }
  return out
}

describe('network inventory (PRM-057)', () => {
  it('lists a domain once, in a known category', () => {
    const seen = new Set<string>()
    for (const row of NETWORK_INVENTORY) {
      expect(seen.has(row.domain), row.domain).toBe(false)
      seen.add(row.domain)
      expect(NETWORK_CATEGORIES).toContain(row.category)
      expect(row.fields.length).toBeGreaterThan(0)
    }
  })

  it('every provider host in the source is in the inventory', () => {
    const files = [
      ...walk(join(ROOT, 'packages/ai-adapters/src')),
      ...walk(join(ROOT, 'packages/core/src/ai')),
    ]
    const hosts = new Set<string>()
    for (const file of files) {
      const text = readFileSync(file, 'utf8')
      for (const m of text.matchAll(/https:\/\/([a-z0-9.-]+\.(?:com|org|net|io|ai))/g)) {
        hosts.add(m[1].toLowerCase())
      }
    }
    const missing = [...hosts].filter((h) => !NETWORK_INVENTORY.some((row) => row.domain === h))
    expect(missing).toEqual([])
  })

  it('blocks a whole category, and leaves unlisted hosts alone', () => {
    expect(isBlocked('https://api.openai.com/v1/chat', ['ai'])).toBe(true)
    expect(isBlocked('https://api.openai.com/v1/chat', ['media'])).toBe(false)
    expect(isBlocked('https://example.invalid/x', ['ai'])).toBe(false)
  })

  it('adds a custom AI base URL as its own row', () => {
    const row = customBaseUrlRow('https://llm.internal.example:8080/v1')
    expect(row?.domain).toBe('llm.internal.example:8080')
    expect(row?.category).toBe('ai')
    expect(customBaseUrlRow('https://api.openai.com/v1')).toBeNull()
  })

  it('reads the host of a bare domain too', () => {
    expect(hostOf('api.openai.com')).toBe('api.openai.com')
    expect(rowForUrl('api.openai.com')?.category).toBe('ai')
  })

  it('refuses the call at the network layer, not only in the screen', async () => {
    setNetworkGuard((url) => isBlocked(url, ['ai']))
    await expect(networkFetch('https://api.openai.com/v1/chat')).rejects.toBeInstanceOf(
      NetworkBlockedError,
    )
    setNetworkGuard(null)
  })

  it('reads blocked categories from the stored setting', () => {
    expect(parseBlocked('ai,media')).toEqual(['ai', 'media'])
    expect(parseBlocked('ai,nonsense')).toEqual(['ai'])
    expect(parseBlocked('')).toEqual([])
    expect(parseBlocked(null)).toEqual([])
  })
})

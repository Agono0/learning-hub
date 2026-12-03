import { readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { pagePath } from '@/components/pages/PageSlugPanel'

/**
 * The published address is a person's own: `/p/<slug>` where the slug is what they typed or took
 * from the page title. So no screen of ours may sit beside `/p/[token]` as a static sibling - a
 * page titled "Canvas" would be served by our screen instead of their page.
 *
 * The rule that keeps it that way, and the one these tests pin: an internal prefix never sits
 * where a person's own content can land. Internal page screens live under `/pages/*`, which is
 * static-only; `/p/*` is the published address space and holds nothing but `[token]`.
 */

const appDir = fileURLToPath(new URL('..', import.meta.url))

function dirsIn(dir: string): string[] {
  try {
    return readdirSync(dir).filter((name) => statSync(join(dir, name)).isDirectory())
  } catch {
    return []
  }
}

function dynamicDirsUnder(dir: string): string[] {
  const found: string[] = []
  for (const name of dirsIn(dir)) {
    const child = join(dir, name)
    if (name.startsWith('[') && name.endsWith(']')) found.push(child.slice(appDir.length))
    found.push(...dynamicDirsUnder(child))
  }
  return found
}

describe('the published address space', () => {
  it('keeps a page titled canvas, print or designer at its own /p/<slug> address', () => {
    // The slug wins because there is no static screen to shadow it. If a screen is ever added
    // beside /p/[token], the next test fails and this one keeps documenting what must stay true.
    expect(pagePath('canvas', '7')).toBe('/p/canvas')
    expect(pagePath('print', '7')).toBe('/p/print')
    expect(pagePath('designer', '7')).toBe('/p/designer')
    expect(pagePath(null, '7')).toBe('/p/7')
  })

  it('has no static sibling beside /p/[token]', () => {
    const siblings = dirsIn(join(appDir, 'app/p')).filter((name) => name !== '[token]')
    expect(siblings).toEqual([])
  })

  it('keeps every dynamic segment out of /pages, so nothing of ours can land there', () => {
    expect(dynamicDirsUnder(join(appDir, 'app/pages'))).toEqual([])
  })
})

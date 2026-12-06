import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { checkOfflinePage } from '@learning-hub/core/platform/offline-page'
import { checkManifest, type WebAppManifest } from '@learning-hub/core/platform/manifest'
import { fileURLToPath } from 'node:url'

const WEB = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const root = join(WEB, 'public')

describe('the shipped offline page', () => {
  const html = readFileSync(join(root, 'offline.html'), 'utf8')

  it('passes every rule that can be read from the file', () => {
    expect(checkOfflinePage(html)).toEqual([])
  })

  it('carries English and Arabic blocks with their own language and direction', () => {
    expect(html).toMatch(/<section lang="en" dir="ltr">/)
    expect(html).toMatch(/<section lang="ar" dir="rtl">/)
  })

  it('states what still works offline in both languages', () => {
    expect(html).toContain('Pages you have already opened')
    expect(html).toContain('الصفحات التي فتحتها من قبل')
  })

  it('offers a retry button that reloads, in both blocks', () => {
    expect(html.match(/onclick="location\.reload\(\)"/g)).toHaveLength(2)
  })

  it('needs no other file', () => {
    expect(html).not.toMatch(/<script[\s>]/)
    expect(html).not.toMatch(/@font-face|fonts\.googleapis|src="http/)
  })
})

describe('the shipped manifest', () => {
  const manifest = JSON.parse(
    readFileSync(join(root, 'manifest.webmanifest'), 'utf8'),
  ) as WebAppManifest

  it('passes the install rules', () => {
    expect(checkManifest(manifest)).toEqual([])
  })

  it('keeps the standalone setup and the icons it had', () => {
    expect(manifest.display).toBe('standalone')
    expect(manifest.icons.map((icon) => icon.sizes)).toEqual(['192x192', '512x512', 'any'])
  })

  it('declares a language, a direction and two in-scope shortcuts', () => {
    expect(manifest.lang).toBe('en')
    expect(manifest.dir).toBe('ltr')
    expect(manifest.shortcuts).toHaveLength(2)
    expect(manifest.shortcuts?.every((s) => s.url.startsWith(manifest.scope))).toBe(true)
  })
})

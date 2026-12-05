import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { inflateSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { checkOfflinePage } from '@learning-hub/core/platform/offline-page'
import { checkManifest, type WebAppManifest } from '@learning-hub/core/platform/manifest'

const root = join(process.cwd(), 'public')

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
    expect(manifest.icons.map((icon) => icon.sizes)).toEqual([
      '192x192',
      '512x512',
      '192x192',
      '512x512',
      'any',
      'any',
    ])
  })

  it('declares a language, a direction and two in-scope shortcuts', () => {
    expect(manifest.lang).toBe('en')
    expect(manifest.dir).toBe('ltr')
    expect(manifest.shortcuts).toHaveLength(2)
    expect(manifest.shortcuts?.every((s) => s.url.startsWith(manifest.scope))).toBe(true)
  })
})

/**
 * The alpha byte at each corner of an 8-bit PNG, in the order top-left, top-right,
 * bottom-left, bottom-right. A colour type with no alpha channel reads as 255.
 */
function cornerAlpha(png: Buffer): number[] {
  const width = png.readUInt32BE(16)
  const height = png.readUInt32BE(20)
  const bitDepth = png.readUInt8(24)
  const colorType = png.readUInt8(25)
  if (bitDepth !== 8) throw new Error(`unsupported bit depth ${bitDepth}`)
  if (colorType === 2) return [255, 255, 255, 255]
  if (colorType !== 6) throw new Error(`unsupported colour type ${colorType}`)
  const parts: Buffer[] = []
  for (let offset = 8; offset < png.length; ) {
    const length = png.readUInt32BE(offset)
    const type = png.toString('ascii', offset + 4, offset + 8)
    if (type === 'IDAT') parts.push(png.subarray(offset + 8, offset + 8 + length))
    offset += 12 + length
  }
  const raw = inflateSync(Buffer.concat(parts))
  const stride = width * 4
  const rows: Buffer[] = []
  let previous = Buffer.alloc(stride)
  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (stride + 1)]
    const line = Buffer.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)))
    for (let i = 0; i < stride; i += 1) {
      const left = i >= 4 ? line[i - 4] : 0
      const up = previous[i]
      const upLeft = i >= 4 ? previous[i - 4] : 0
      if (filter === 1) line[i] = (line[i] + left) & 0xff
      else if (filter === 2) line[i] = (line[i] + up) & 0xff
      else if (filter === 3) line[i] = (line[i] + ((left + up) >> 1)) & 0xff
      else if (filter === 4) {
        const p = left + up - upLeft
        const pa = Math.abs(p - left)
        const pb = Math.abs(p - up)
        const pc = Math.abs(p - upLeft)
        const predictor = pa <= pb && pa <= pc ? left : pb <= pc ? up : upLeft
        line[i] = (line[i] + predictor) & 0xff
      }
    }
    rows.push(line)
    previous = line
  }
  const alphaAt = (x: number, y: number) => rows[y][x * 4 + 3]
  return [alphaAt(0, 0), alphaAt(width - 1, 0), alphaAt(0, height - 1), alphaAt(width - 1, height - 1)]
}

describe('the maskable icons', () => {
  const manifest = JSON.parse(
    readFileSync(join(root, 'manifest.webmanifest'), 'utf8'),
  ) as WebAppManifest
  const maskable = manifest.icons.filter((icon) => (icon.purpose ?? '').includes('maskable'))
  const fileOf = (icon: { src: string }) => join(root, icon.src.replace(/^\//, ''))

  it('names a file for every maskable entry, and declares the size it is', () => {
    expect(maskable.length).toBeGreaterThanOrEqual(2)
    for (const icon of maskable) {
      const bytes = readFileSync(fileOf(icon))
      expect(bytes.byteLength, icon.src).toBeGreaterThan(0)
      if (icon.type === 'image/png') {
        expect(`${bytes.readUInt32BE(16)}x${bytes.readUInt32BE(20)}`, icon.src).toBe(icon.sizes)
      }
    }
  })

  it('leaves no transparent corner on a maskable PNG', () => {
    // A launcher crops a maskable icon to its own shape. A rounded plate with
    // alpha corners is composited against whatever the launcher puts behind it,
    // so every corner has to be opaque.
    for (const icon of maskable.filter((entry) => entry.type === 'image/png')) {
      expect(cornerAlpha(readFileSync(fileOf(icon))), icon.src).toEqual([255, 255, 255, 255])
    }
  })

  it('draws the maskable SVG on a plate that fills the canvas', () => {
    const svg = readFileSync(join(root, 'icon-maskable.svg'), 'utf8')
    expect(svg).toMatch(/<rect width="512" height="512" fill="#[0-9a-f]{6}" \/>/)
    expect(svg).not.toMatch(/<rect[^>]*rx=/)
  })
})

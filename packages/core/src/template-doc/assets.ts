/**
 * Template assets (VTB-160). Images and short audio travel in the package so a
 * template works offline and cannot load from a remote server. This module
 * holds the pure rules: SVG sanitizing, size limits, alt text at publish, and
 * metadata stripping for JPEG and PNG.
 */
import type { TemplateAsset, TemplateDocument } from './schema'

export const ASSET_LIMITS = {
  maxImageBytes: 400 * 1024,
  maxPackageBytes: 8 * 1024 * 1024,
} as const

export interface AssetProblem {
  hash: string
  message: string
}

/** Problems with the asset table. `publish` adds the alt text rule. */
export function checkAssets(doc: TemplateDocument, mode: 'draft' | 'publish'): AssetProblem[] {
  const out: AssetProblem[] = []
  let total = 0
  for (const a of Object.values(doc.assets) as TemplateAsset[]) {
    total += a.bytes
    const isImage = a.mime.startsWith('image/')
    if (isImage && a.bytes > ASSET_LIMITS.maxImageBytes) {
      out.push({ hash: a.hash, message: `image is over ${ASSET_LIMITS.maxImageBytes / 1024} KB` })
    }
    if (mode === 'publish' && isImage && !a.decorative && !(a.alt && a.alt.trim())) {
      out.push({ hash: a.hash, message: 'needs alt text or a decorative flag before publish' })
    }
  }
  if (total > ASSET_LIMITS.maxPackageBytes) {
    out.push({
      hash: '',
      message: `assets total over ${ASSET_LIMITS.maxPackageBytes / (1024 * 1024)} MB`,
    })
  }
  return out
}

export type SvgResult = { ok: true; svg: string } | { ok: false; reason: string }

const FORBIDDEN_TAGS = [
  'script',
  'foreignobject',
  'iframe',
  'object',
  'embed',
  'audio',
  'video',
  'use',
  'image',
  'animate',
  'set',
  'style',
]

/**
 * Sanitize an SVG: reject script, event handlers, foreignObject, external
 * references and entity tricks. This is a rejecting checker, not a rewriting
 * one: a template asset that needs scrubbing is refused, so what ships is what
 * the creator saw. `style` is refused as well, since it can import and load.
 */
export function sanitizeSvg(svg: string): SvgResult {
  if (svg.length > ASSET_LIMITS.maxImageBytes) return { ok: false, reason: 'svg too large' }
  const lower = svg.toLowerCase()
  if (!/<svg[\s>]/.test(lower)) return { ok: false, reason: 'not an svg document' }
  if (lower.includes('<!entity') || lower.includes('<!doctype')) {
    return { ok: false, reason: 'doctype and entities are not allowed' }
  }
  if (lower.includes('<![cdata[')) return { ok: false, reason: 'cdata is not allowed' }
  for (const tag of FORBIDDEN_TAGS) {
    if (new RegExp(`<\\s*${tag}[\\s/>]`, 'i').test(svg)) {
      return { ok: false, reason: `<${tag}> is not allowed` }
    }
  }
  if (/\son[a-z]+\s*=/i.test(svg)) return { ok: false, reason: 'event handler attribute' }
  if (/javascript:|data:|vbscript:/i.test(svg)) return { ok: false, reason: 'script or data url' }
  const refs = [...svg.matchAll(/(?:xlink:)?href\s*=\s*["']([^"']*)["']/gi)]
  for (const m of refs) {
    if (!m[1].startsWith('#')) return { ok: false, reason: 'external reference' }
  }
  if (/url\(\s*["']?(?!#)/i.test(svg)) return { ok: false, reason: 'external url()' }
  if (/@import/i.test(svg)) return { ok: false, reason: '@import is not allowed' }
  return { ok: true, svg }
}

/** Remove EXIF, XMP, IPTC and comment segments from a JPEG. Keeps image data. */
export function stripJpegMetadata(bytes: Uint8Array): Uint8Array {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) throw new Error('not a JPEG')
  const out: number[] = [0xff, 0xd8]
  let i = 2
  while (i < bytes.length) {
    if (bytes[i] !== 0xff) throw new Error('bad JPEG marker')
    const marker = bytes[i + 1]
    if (marker === 0xd9) {
      out.push(0xff, 0xd9)
      return Uint8Array.from(out)
    }
    if (marker === 0xda) {
      for (let k = i; k < bytes.length; k++) out.push(bytes[k])
      return Uint8Array.from(out)
    }
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      out.push(0xff, marker)
      i += 2
      continue
    }
    const len = (bytes[i + 2] << 8) | bytes[i + 3]
    if (len < 2 || i + 2 + len > bytes.length) throw new Error('truncated JPEG segment')
    const drop = marker === 0xe1 || marker === 0xed || marker === 0xfe
    if (!drop) for (let k = i; k < i + 2 + len; k++) out.push(bytes[k])
    i += 2 + len
  }
  return Uint8Array.from(out)
}

const PNG_SIG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
const PNG_DROP = new Set(['eXIf', 'tEXt', 'iTXt', 'zTXt', 'tIME'])

/** Remove text, time and EXIF chunks from a PNG. Keeps every other chunk. */
export function stripPngMetadata(bytes: Uint8Array): Uint8Array {
  for (let k = 0; k < 8; k++) if (bytes[k] !== PNG_SIG[k]) throw new Error('not a PNG')
  const out: number[] = [...PNG_SIG]
  let i = 8
  while (i < bytes.length) {
    const len = ((bytes[i] << 24) | (bytes[i + 1] << 16) | (bytes[i + 2] << 8) | bytes[i + 3]) >>> 0
    const type = String.fromCharCode(bytes[i + 4], bytes[i + 5], bytes[i + 6], bytes[i + 7])
    const end = i + 12 + len
    if (end > bytes.length) throw new Error('truncated PNG chunk')
    if (!PNG_DROP.has(type)) for (let k = i; k < end; k++) out.push(bytes[k])
    i = end
    if (type === 'IEND') break
  }
  return Uint8Array.from(out)
}

/** SHA-256 hex of bytes, with the platform crypto (Web Crypto). */
export async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes as BufferSource)
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

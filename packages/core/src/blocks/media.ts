/**
 * Media blocks in the live-preview Markdown (BLK-050, BLK-052, BLK-054).
 *
 * Image: an own-line `![alt](src)`, optionally right under a carrier line that holds what
 * Markdown cannot say (`caption`, `width`, `align`, `href`). Video, audio, PDF and file blocks
 * are one carrier line each with the address in `props.src`:
 *   <!--lh:block {"type":"video","props":{"src":"assets/talk.mp4","startAt":90}}-->
 *
 * An address is either a web address (`http` or `https`) or a relative page asset path.
 * `data:`, `javascript:`, `file:`, `blob:`, protocol-relative and `..` paths are refused so a
 * block can never carry a script or reach outside the page's own assets. External addresses
 * load only after the reader allows that host once (BLK-050 acceptance, privacy default).
 */

export type MediaKind = 'image' | 'video' | 'audio' | 'pdf' | 'file'
export const MEDIA_CARRIER_TYPES: readonly MediaKind[] = ['video', 'audio', 'pdf', 'file']
/** BLK-054 default per file cap. */
export const FILE_MAX_BYTES = 50 * 1024 * 1024

export type MediaAlign = 'start' | 'center' | 'end'

export interface MediaCard {
  kind: MediaKind
  /** The checked address: a web address or a relative asset path. */
  src: string
  /** True for http and https; external images wait for host consent. */
  external: boolean
  /** Host of an external address, else an empty string. */
  host: string
  alt: string
  caption: string
  /** A pixel width, or `full`; null means natural size. */
  width: number | 'full' | null
  align: MediaAlign
  /** A checked web address the image links to, or null. */
  href: string | null
  startAt: number | null
  page: number | null
  name: string
  size: number | null
}

const CARRIER_RE = /^<!--lh:block (\{.*?\})-->(.*)$/
const IMAGE_RE = /^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)\s*$/

/** Check an address. Returns it trimmed when it is a web address or a safe relative path, else null. */
export function safeMediaSrc(raw: string): string | null {
  const text = raw.trim()
  if (text === '' || /[\s\u0000-\u001f]/.test(text)) return null
  if (/^[a-z][a-z0-9+.-]*:/i.test(text)) {
    try {
      const u = new URL(text)
      if (u.protocol !== 'http:' && u.protocol !== 'https:') return null
      if (u.hostname === '' || u.username !== '' || u.password !== '') return null
      return u.toString()
    } catch {
      return null
    }
  }
  if (text.startsWith('//') || text.startsWith('\\') || text.includes('\\')) return null
  const path = text.replace(/^\.\//, '').replace(/^\//, '')
  if (path === '' || path.split('/').some((seg) => seg === '..')) return null
  return path
}

export function isExternalSrc(src: string): boolean {
  return /^https?:\/\//i.test(src)
}

export function mediaHost(src: string): string {
  try {
    return isExternalSrc(src) ? new URL(src).hostname.toLowerCase() : ''
  } catch {
    return ''
  }
}

function carrierOf(
  line: string,
): { type: string; props: Record<string, unknown>; rest: string } | null {
  const m = CARRIER_RE.exec(line)
  if (!m) return null
  try {
    const o = JSON.parse(m[1]!) as { type?: unknown; props?: Record<string, unknown> }
    return typeof o.type === 'string' ? { type: o.type, props: o.props ?? {}, rest: m[2]! } : null
  } catch {
    return null
  }
}

export function isImageLine(line: string): boolean {
  return IMAGE_RE.test(line)
}

/**
 * Number of lines the media block starting at `lines[i]` takes, or 0 when none starts there:
 * an image carrier plus its image line is 2, an own-line image is 1, a media carrier is 1.
 */
export function mediaLineCount(lines: readonly string[], i: number): number {
  const line = lines[i] ?? ''
  if (isImageLine(line)) return 1
  const c = carrierOf(line)
  if (!c) return 0
  if (c.type === 'image') return isImageLine(lines[i + 1] ?? '') ? 2 : 0
  return (MEDIA_CARRIER_TYPES as readonly string[]).includes(c.type) ? 1 : 0
}

function num(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null
}

function str(v: unknown): string {
  return typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, 500) : ''
}

/** Parse a `media` segment. Null when the source holds no media block or its address is unsafe. */
export function parseMedia(source: string): MediaCard | null {
  const lines = source.replace(/\r\n?/g, '\n').split('\n')
  const count = mediaLineCount(lines, 0)
  if (count === 0) return null
  const first = carrierOf(lines[0]!)
  const props = first?.props ?? {}
  const kind: MediaKind = !first || first.type === 'image' ? 'image' : (first.type as MediaKind)
  let rawSrc: string
  let alt = ''
  if (kind === 'image') {
    const m = IMAGE_RE.exec(lines[count - 1]!)
    alt = m![1]!
    const propSrc = props.src
    rawSrc =
      typeof propSrc === 'string'
        ? propSrc
        : propSrc && typeof (propSrc as { url?: unknown }).url === 'string'
          ? (propSrc as { url: string }).url
          : m![2]!
    if (typeof props.alt === 'string' && alt === '') alt = props.alt
  } else {
    rawSrc = typeof props.src === 'string' ? props.src : ''
  }
  const src = safeMediaSrc(rawSrc)
  if (!src) return null
  const w = props.width
  const align = props.align === 'start' || props.align === 'end' ? props.align : 'center'
  const href = typeof props.href === 'string' ? safeMediaSrc(props.href) : null
  return {
    kind,
    src,
    external: isExternalSrc(src),
    host: mediaHost(src),
    alt: str(alt),
    caption: str(props.caption),
    width: w === 'full' ? 'full' : num(w) !== null && num(w)! > 0 ? Math.min(num(w)!, 4000) : null,
    align,
    href: href && isExternalSrc(href) ? href : null,
    startAt: num(props.startAt),
    page: num(props.page) !== null && num(props.page)! >= 1 ? Math.floor(num(props.page)!) : null,
    name: str(props.name) || src.split('/').pop()!.split('?')[0]!,
    size: num(props.size),
  }
}

/** BLK-050 acceptance: images with no alt text, for the page accessibility check. */
export function imagesMissingAlt(markdownSources: readonly string[]): number[] {
  const out: number[] = []
  markdownSources.forEach((s, i) => {
    const c = parseMedia(s)
    if (c && c.kind === 'image' && c.alt === '') out.push(i)
  })
  return out
}

/** One-time per-host consent list (BLK-050): pure helpers over a plain list of hosts. */
export function hostAllowed(allowed: readonly string[], host: string): boolean {
  return host === '' || allowed.includes(host.toLowerCase())
}

export function allowHost(allowed: readonly string[], host: string): string[] {
  const h = host.toLowerCase()
  return h === '' || allowed.includes(h) ? [...allowed] : [...allowed, h]
}

export function fileTooLarge(size: number, cap: number = FILE_MAX_BYTES): boolean {
  return Number.isFinite(size) && size > cap
}

/** `1.5 MB` style size; binary units, one decimal from KB up. */
export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return ''
  if (bytes < 1024) return `${Math.floor(bytes)} B`
  const units = ['KB', 'MB', 'GB']
  let v = bytes / 1024
  let u = 0
  while (v >= 1024 && u < units.length - 1) {
    v /= 1024
    u++
  }
  return `${v.toFixed(1)} ${units[u]}`
}

/**
 * The kind of a video, audio, PDF or file carrier that has no usable address yet (a slash item
 * writes one), or null. The live preview shows an address field for it instead of raw Markdown.
 */
export function emptyMediaKind(source: string): MediaKind | null {
  const first = source.replace(/\r\n?/g, '\n').split('\n')[0] ?? ''
  const c = carrierOf(first)
  if (!c || !(MEDIA_CARRIER_TYPES as readonly string[]).includes(c.type)) return null
  return safeMediaSrc(typeof c.props.src === 'string' ? c.props.src : '')
    ? null
    : (c.type as MediaKind)
}

/** Write an address into an empty media carrier, keeping its other props. Null when the address is unsafe. */
export function mediaCarrierWithSrc(source: string, rawSrc: string): string | null {
  const first = source.replace(/\r\n?/g, '\n').split('\n')[0] ?? ''
  const c = carrierOf(first)
  const src = safeMediaSrc(rawSrc)
  if (!c || !src || !(MEDIA_CARRIER_TYPES as readonly string[]).includes(c.type)) return null
  const json = JSON.stringify({ type: c.type, props: { ...c.props, src } }).replace(
    /-->/g,
    '--\\u003e',
  )
  return `<!--lh:block ${json}-->`
}

/**
 * Attachment kinds by file extension.
 *
 * The vault stores bytes under a name, and the name's extension decides how a page
 * shows them: images render inline, audio and video get a player, PDFs get an
 * embedded viewer link, everything else is a download link. Only extensions that
 * are safe to serve back are given a rendering type; the file route always sends
 * `nosniff` and a fixed content type taken from this table, never the one the
 * uploader claimed, so a renamed script can never be served as HTML.
 */
import { extensionOf } from './paths'

export type EmbedKind = 'image' | 'audio' | 'video' | 'pdf' | 'file'

const TABLE: Record<string, { mime: string; kind: EmbedKind }> = {
  png: { mime: 'image/png', kind: 'image' },
  jpg: { mime: 'image/jpeg', kind: 'image' },
  jpeg: { mime: 'image/jpeg', kind: 'image' },
  gif: { mime: 'image/gif', kind: 'image' },
  webp: { mime: 'image/webp', kind: 'image' },
  avif: { mime: 'image/avif', kind: 'image' },
  bmp: { mime: 'image/bmp', kind: 'image' },
  // SVG can carry script, so it is stored and downloadable but never rendered inline as markup.
  svg: { mime: 'image/svg+xml', kind: 'file' },
  mp3: { mime: 'audio/mpeg', kind: 'audio' },
  wav: { mime: 'audio/wav', kind: 'audio' },
  ogg: { mime: 'audio/ogg', kind: 'audio' },
  m4a: { mime: 'audio/mp4', kind: 'audio' },
  flac: { mime: 'audio/flac', kind: 'audio' },
  webm: { mime: 'video/webm', kind: 'video' },
  mp4: { mime: 'video/mp4', kind: 'video' },
  mov: { mime: 'video/quicktime', kind: 'video' },
  ogv: { mime: 'video/ogg', kind: 'video' },
  pdf: { mime: 'application/pdf', kind: 'pdf' },
  txt: { mime: 'text/plain', kind: 'file' },
  csv: { mime: 'text/csv', kind: 'file' },
  json: { mime: 'application/json', kind: 'file' },
  zip: { mime: 'application/zip', kind: 'file' },
}

/** Content type served for a file name. Unknown extensions are opaque bytes. */
export function mimeForName(name: string): string {
  return TABLE[extensionOf(name)]?.mime ?? 'application/octet-stream'
}

/** How a page should present a file of this name. */
export function embedKindForName(name: string): EmbedKind {
  return TABLE[extensionOf(name)]?.kind ?? 'file'
}

/** Types the browser may show inline. Everything else is forced to download. */
export function isInlineSafe(mime: string): boolean {
  return /^(image\/(png|jpeg|gif|webp|avif|bmp)|audio\/|video\/(webm|mp4|quicktime|ogg)|application\/pdf)/.test(
    mime,
  )
}

/** Files that are notes or canvases, not attachments. */
export function isVaultDocument(path: string): boolean {
  const ext = extensionOf(path)
  return ext === 'md' || ext === 'markdown' || ext === 'canvas'
}

/** Max bytes for one stored attachment (matches the route limit and the DB check). */
export const MAX_ATTACHMENT_BYTES = 12 * 1024 * 1024

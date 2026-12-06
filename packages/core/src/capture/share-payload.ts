/**
 * Shared payload intake (spec 17.03, SHR-001).
 *
 * Every path that receives content from another app — the mobile share target, a desktop drop, the
 * tray clipboard item — lands here first. The payload is normalised into one inbox item with the
 * fields the inbox already reads, so a share never invents a second shape. Nothing here touches the
 * network, the database or the operating system: the caller hands in what the platform reported and
 * gets back either the item to save or a refusal with a reason the UI can show.
 */

/** Longest title kept from a source app. The same 300 characters the clip preview uses. */
export const SHARE_MAX_TITLE = 300

/**
 * The longest text, address, file name and launcher name the handoff keeps. A share is a pointer
 * to something the sheet is about to save, not a document, and every one of these arrives from a
 * form field the caller controls, so each is cut to its own limit before it is stored.
 */
export const SHARE_MAX_TEXT = 4_000
export const SHARE_MAX_URL = 2_048
export const SHARE_MAX_FILE_NAME = 255
export const SHARE_MAX_APP = 100

/** A stored field cut to its limit. Null stays null: an absent field is not an empty one. */
export function capped(value: string | null, max: number): string | null {
  return value === null || value.length <= max ? value : value.slice(0, max)
}

export type ShareKind = 'link' | 'image' | 'file' | 'text'

/** What the operating system hands over, before anything is decided. */
export interface SharedPayload {
  text?: string | null
  url?: string | null
  title?: string | null
  mimeType?: string | null
  fileName?: string | null
  byteSize?: number | null
  thumbnailRef?: string | null
  sourceApp?: string | null
}

/** What the inbox stores. One shape for every source app (SHR-001 rule 1 to 3). */
export interface ShareItem {
  kind: ShareKind
  /** The url for a link, the text for a text item, the original name otherwise. */
  body: string
  title: string | null
  mimeType: string | null
  fileName: string | null
  byteSize: number | null
  thumbnailRef: string | null
  sourceApp: string | null
}

export type ShareRefusal = 'no-payload' | 'unsupported-mime'

/**
 * The minimum the share target declares (SHR-001 rule 6): one plain text type, one uri list, images
 * and any file. Nothing wider, because a wider list makes the sheet appear for content we cannot use.
 */
export const SHARE_MIME_TYPES = ['text/plain', 'text/uri-list', 'image/*', 'application/*'] as const

/** Whether a declared MIME type is one the share target accepts. Parameters such as charset are ignored. */
export function acceptsSharedMime(mimeType: string | null | undefined): boolean {
  if (typeof mimeType !== 'string') return false
  const mime = mimeType.toLowerCase().split(';')[0].trim()
  if (mime.length === 0) return false
  return SHARE_MIME_TYPES.some((allowed) =>
    allowed.endsWith('/*')
      ? mime.startsWith(allowed.slice(0, allowed.length - 1))
      : mime === allowed,
  )
}

function clean(value: string | null | undefined): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

function cutTitle(title: string): string {
  return title.length <= SHARE_MAX_TITLE ? title : title.slice(0, SHARE_MAX_TITLE)
}

/** True when the whole text is one http(s) address, which is what makes a share a link. */
export function isLoneUrl(text: string): boolean {
  const trimmed = text.trim()
  if (trimmed.length === 0 || /\s/.test(trimmed)) return false
  return /^https?:\/\/[^\s]+$/i.test(trimmed)
}

/**
 * Turn a shared payload into the item to save, or refuse it.
 *
 * A file wins over a url, an image wins over a file, and a url wins over text, because that is the
 * order of how specific the payload is. A text that is only a url becomes a link; a text with a url
 * inside it stays text (SHR-006 rule 4 keeps the url part of the text).
 */
export function shareToItem(
  payload: SharedPayload,
): { kind: 'save'; item: ShareItem } | { kind: 'refuse'; reason: ShareRefusal } {
  const text = clean(payload.text)
  const url = clean(payload.url)
  const fileName = clean(payload.fileName)
  const mimeType = clean(payload.mimeType)
  const title = clean(payload.title)
  const sourceApp = clean(payload.sourceApp)
  const byteSize =
    typeof payload.byteSize === 'number' && payload.byteSize >= 0 ? payload.byteSize : null
  const thumbnailRef = clean(payload.thumbnailRef)

  if (mimeType !== null && !acceptsSharedMime(mimeType)) {
    return { kind: 'refuse', reason: 'unsupported-mime' }
  }

  if (fileName !== null) {
    const isImage = mimeType !== null && mimeType.toLowerCase().startsWith('image/')
    return {
      kind: 'save',
      item: {
        kind: isImage ? 'image' : 'file',
        body: fileName,
        title: title === null ? null : cutTitle(title),
        mimeType,
        fileName,
        byteSize,
        thumbnailRef: isImage ? thumbnailRef : null,
        sourceApp,
      },
    }
  }

  if (url !== null) {
    return {
      kind: 'save',
      item: {
        kind: 'link',
        body: url,
        title: title === null ? null : cutTitle(title),
        mimeType,
        fileName: null,
        byteSize,
        thumbnailRef,
        sourceApp,
      },
    }
  }

  if (text !== null) {
    const link = isLoneUrl(text)
    return {
      kind: 'save',
      item: {
        kind: link ? 'link' : 'text',
        body: text,
        title: link && title !== null ? cutTitle(title) : null,
        mimeType,
        fileName: null,
        byteSize,
        thumbnailRef,
        sourceApp,
      },
    }
  }

  return { kind: 'refuse', reason: 'no-payload' }
}

/** The one line the sheet shows before saving (SHR-002 rule 4): the kind and the host or file name. */
export function shareSummaryLine(item: ShareItem): {
  template: 'capture.share.summary'
  kind: ShareKind
  detail: string
} {
  let detail = item.body
  if (item.kind === 'link') {
    const match = /^https?:\/\/([^/\s]+)/i.exec(item.body)
    detail = match === null ? item.body : match[1].toLowerCase()
  }
  return { template: 'capture.share.summary', kind: item.kind, detail }
}

/** The share target refuses a payload over 25 MB rather than holding it (SHR-010 rule 5). */
export const SHARE_MAX_BYTES = 25 * 1024 * 1024

/** The words every refusal of an oversize share uses, so the route and the sheet say the same thing. */
export function oversizeMessage(t: ShareTranslate, limitBytes: number = SHARE_MAX_BYTES): string {
  return t('cap.i18n.core.share.oversize', { limit: Math.round(limitBytes / (1024 * 1024)) })
}

/** The translator the share helpers take: `Translator['t']` fits. Keys live in cap-i18n-core. */
export type ShareTranslate = (key: string, params?: Record<string, string | number>) => string

/**
 * What the POST share target accepts as `files` (manifest `share_target.params.files[].accept`).
 * The same minimal list `acceptsSharedMime` checks, plus the extensions Android reports with no MIME.
 */
export const SHARE_FILE_ACCEPT: readonly string[] = [
  'image/*',
  'application/pdf',
  'application/*',
  'text/plain',
  '.pdf',
  '.docx',
  '.txt',
]

/** What the POST route keeps in the handoff container for one share. No bytes: those sit beside it. */
export interface ShareHandoffMeta {
  id: string
  /**
   * The random value the POST response set as the owner cookie, and the only thing that makes the
   * id a capability: GET and DELETE compare this before they answer. Never sent back to a client.
   */
  owner: string
  title: string | null
  text: string | null
  url: string | null
  fileName: string | null
  mimeType: string | null
  byteSize: number | null
  sourceApp: string | null
  /** Set when the route refused the payload before keeping it. */
  refused?: 'too-large' | 'unsupported-mime' | null
}

/** A handoff id the route minted: 32 hex characters, nothing else is ever looked up. */
export function isHandoffId(value: string | null | undefined): value is string {
  return typeof value === 'string' && /^[0-9a-f]{32}$/.test(value)
}

function field(params: URLSearchParams, key: string): string | null {
  const value = params.get(key)
  return value === null ? null : value
}

/**
 * The one builder both arrival paths use (CAP-9). The GET path reads the address fields; the POST
 * path reads the handoff meta the route wrote. Both produce the same `SharedPayload`, so
 * `shareToItem` is the only place a share becomes an item.
 */
export function buildSharePayload(
  params: URLSearchParams,
  handoff: ShareHandoffMeta | null = null,
): SharedPayload {
  if (handoff !== null) {
    return {
      text: handoff.text,
      url: handoff.url,
      title: handoff.title,
      mimeType: handoff.mimeType,
      fileName: handoff.fileName,
      byteSize: handoff.byteSize,
      sourceApp: handoff.sourceApp ?? field(params, 'app'),
    }
  }
  const bytes = field(params, 'bytes')
  const parsed = bytes === null ? null : Number(bytes)
  return {
    text: field(params, 'text'),
    url: field(params, 'url'),
    title: field(params, 'title'),
    mimeType: field(params, 'mime'),
    fileName: field(params, 'file'),
    byteSize: parsed === null || !Number.isFinite(parsed) ? null : parsed,
    sourceApp: field(params, 'app'),
  }
}

/** Human size for the sheet: "2.4 MB", "310 KB", "12 B". */
export function formatShareBytes(t: ShareTranslate, bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return t('cap.i18n.core.size.mb', { value: (bytes / (1024 * 1024)).toFixed(1) })
  }
  if (bytes >= 1024) return t('cap.i18n.core.size.kb', { value: Math.round(bytes / 1024) })
  return t('cap.i18n.core.size.b', { value: bytes })
}

/** The handoff container's size, one decimal for KB and MB: "1.5 KB", "20.0 MB". */
export function formatContainerSize(t: ShareTranslate, bytes: number): string {
  if (bytes < 1024) return t('cap.i18n.core.size.b', { value: bytes })
  if (bytes < 1024 * 1024) {
    return t('cap.i18n.core.size.kb', { value: (bytes / 1024).toFixed(1) })
  }
  return t('cap.i18n.core.size.mb', { value: (bytes / (1024 * 1024)).toFixed(1) })
}

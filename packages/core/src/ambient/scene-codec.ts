/**
 * Scene export and import format (AMB-800).
 *
 * A scene document already exists (`scene.ts`). This module wraps it in a
 * versioned envelope for sharing and adds the rules around media:
 *
 * - bundled assets and generated presets travel as references only;
 * - a user image travels inline only when the user opts in, capped at 2 MB;
 * - a larger image is swapped for a gradient built from its dominant colors;
 * - a video is never embedded: the poster frame stays and a note says so;
 * - the document is capped at 64 KB without attachments and 2.5 MB with;
 * - the share string never carries attachments and refuses above 8 KB;
 * - a round trip without attachments gives back an equal scene.
 *
 * Pure functions only. Encoding uses base64url over UTF-8 JSON so it works in
 * the browser, the worker and tests without Node's Buffer.
 */
import { SCENE_MAX_BYTES, SCENE_VERSION, validateScene, type Scene } from './scene'

export const SCENE_DOC_FORMAT = 'lh-scene' as const
/** An attached image, after encoding, may not exceed this. */
export const ATTACHMENT_MAX_BYTES = 2 * 1024 * 1024
/** Document cap with attachments. */
export const DOC_WITH_ATTACHMENTS_MAX_BYTES = 2.5 * 1024 * 1024
/** Share string cap. Above this the share string refuses to build. */
export const SHARE_STRING_MAX_BYTES = 8 * 1024

export interface SceneAssetRef {
  hash: string
  kind: 'image' | 'poster'
  /** Present only for an attached user image: base64 of the encoded bytes. */
  dataBase64?: string
  mime?: string
  bytes?: number
}

export interface SceneDocument {
  format: typeof SCENE_DOC_FORMAT
  version: typeof SCENE_VERSION
  scene: Scene
  assets: SceneAssetRef[]
}

export type ExportNote =
  | { kind: 'video-not-included'; posterHash: string }
  | { kind: 'image-too-large'; bytes: number }
  | { kind: 'image-not-attached'; hash: string }

export interface ExportOptions {
  /** Encoded bytes of the user's background image, keyed by asset hash. Only used when `attachImage` is true. */
  imageBytes?: { hash: string; mime: string; base64: string; bytes: number }
  attachImage?: boolean
  /** Dominant colors of the image, used when it is too large to attach. At least two. */
  dominantColors?: string[]
}

export interface ExportResult {
  ok: boolean
  doc?: SceneDocument
  notes: ExportNote[]
  errors: string[]
  /** UTF-8 size of the serialized document, base64 data included. */
  bytes: number
}

const size = (v: unknown) => new TextEncoder().encode(JSON.stringify(v)).length

/** Build the export document. Never throws: problems come back as errors and notes. */
export function exportScene(scene: Scene, opts: ExportOptions = {}): ExportResult {
  const notes: ExportNote[] = []
  let out: Scene = structuredClone(scene)
  const assets: SceneAssetRef[] = []

  const bg = out.background
  if (bg.kind === 'video') {
    // Rule 3: video is never attached. The poster frame replaces it.
    out = { ...out, background: { kind: 'image', assetHash: bg.posterHash, dim: 0, blur: 0 } }
    assets.push({ hash: bg.posterHash, kind: 'poster' })
    notes.push({ kind: 'video-not-included', posterHash: bg.posterHash })
  } else if (bg.kind === 'image') {
    const img = opts.imageBytes
    if (opts.attachImage && img && img.hash === bg.assetHash) {
      if (img.bytes > ATTACHMENT_MAX_BYTES) {
        // Rule 2: too big. Swap for a gradient from the dominant colors, keep the dim.
        const colors = (opts.dominantColors ?? []).filter(Boolean).slice(0, 8)
        const stops = (colors.length >= 2 ? colors : ['#0f172a', '#1e293b']).map((color, i, a) => ({
          color,
          at: a.length === 1 ? 0 : i / (a.length - 1),
        }))
        out = { ...out, background: { kind: 'gradient', angleDeg: 180, stops } }
        notes.push({ kind: 'image-too-large', bytes: img.bytes })
      } else {
        assets.push({
          hash: img.hash,
          kind: 'image',
          dataBase64: img.base64,
          mime: img.mime,
          bytes: img.bytes,
        })
      }
    } else {
      // Not attached: keep the reference. The receiver falls back to a plain gradient if it lacks the asset.
      assets.push({ hash: bg.assetHash, kind: 'image' })
      notes.push({ kind: 'image-not-attached', hash: bg.assetHash })
    }
  }

  const doc: SceneDocument = {
    format: SCENE_DOC_FORMAT,
    version: SCENE_VERSION,
    scene: out,
    assets,
  }
  const withData = assets.some((a) => a.dataBase64)
  const bytes = size(doc)
  const errors: string[] = []
  const v = validateScene(out)
  if (!v.ok) errors.push(...v.errors)
  // The 64 KB cap is for the document without its attachments (rule 5).
  const bare = size({ ...doc, assets: assets.map(({ dataBase64: _d, ...r }) => r) })
  if (bare > SCENE_MAX_BYTES)
    errors.push(`document exceeds ${SCENE_MAX_BYTES} bytes without attachments`)
  if (withData && bytes > DOC_WITH_ATTACHMENTS_MAX_BYTES) {
    errors.push(`document exceeds ${DOC_WITH_ATTACHMENTS_MAX_BYTES} bytes with attachments`)
  }
  return { ok: errors.length === 0, doc: errors.length ? undefined : doc, notes, errors, bytes }
}

/** Parse and validate an incoming document. Unknown formats and versions are refused with a plain reason. */
export function parseSceneDocument(input: unknown): {
  ok: boolean
  doc?: SceneDocument
  errors: string[]
} {
  if (typeof input !== 'object' || input === null)
    return { ok: false, errors: ['not a scene document'] }
  const d = input as Partial<SceneDocument>
  if (d.format !== SCENE_DOC_FORMAT) return { ok: false, errors: ['not a scene document'] }
  if (d.version !== SCENE_VERSION)
    return { ok: false, errors: [`unsupported version ${String(d.version)}`] }
  const v = validateScene(d.scene)
  if (!v.ok) return { ok: false, errors: v.errors }
  const assets = Array.isArray(d.assets) ? d.assets : []
  for (const a of assets) {
    if (typeof a?.hash !== 'string' || !/^[a-f0-9]{64}$/.test(a.hash))
      return { ok: false, errors: ['asset hash is invalid'] }
    if (a.dataBase64 !== undefined && (a.bytes ?? 0) > ATTACHMENT_MAX_BYTES) {
      return { ok: false, errors: ['attached image is over the 2 MB cap'] }
    }
  }
  return {
    ok: true,
    doc: { format: SCENE_DOC_FORMAT, version: SCENE_VERSION, scene: v.scene!, assets },
    errors: [],
  }
}

/* ---- share string ---- */

function toB64Url(s: string): string {
  const bytes = new TextEncoder().encode(s)
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
function fromB64Url(s: string): string {
  const pad = s.length % 4 === 0 ? '' : '='.repeat(4 - (s.length % 4))
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/') + pad)
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))
}

/** The attachment-free share string. Refuses above 8 KB of document (rule 6). */
export function buildShareString(
  scene: Scene,
): { ok: true; text: string } | { ok: false; reason: 'too-large'; bytes: number } {
  const r = exportScene(scene)
  if (!r.ok || !r.doc) return { ok: false, reason: 'too-large', bytes: r.bytes }
  const json = JSON.stringify({
    ...r.doc,
    assets: r.doc.assets.map(({ dataBase64: _d, mime: _m, bytes: _b, ...ref }) => ref),
  })
  const n = new TextEncoder().encode(json).length
  if (n > SHARE_STRING_MAX_BYTES) return { ok: false, reason: 'too-large', bytes: n }
  return { ok: true, text: toB64Url(json) }
}

/** Read a share string back. Any decoding fault is a plain refusal, never a throw. */
export function readShareString(text: string): {
  ok: boolean
  doc?: SceneDocument
  errors: string[]
} {
  try {
    if (text.length > SHARE_STRING_MAX_BYTES * 2)
      return { ok: false, errors: ['share string is too long'] }
    return parseSceneDocument(JSON.parse(fromB64Url(text.trim())))
  } catch {
    return { ok: false, errors: ['share string is damaged'] }
  }
}

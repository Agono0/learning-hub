/**
 * Browser client for /api/vault/*. Every call carries the workspace id, like the pages API.
 * Binary data always travels as base64 JSON so the same code works on the web, in the hub
 * worker and in the native shell (their request tunnels carry JSON only).
 */
import { apiDownload, apiGet, apiSend } from './transport'
import type { CanvasDoc } from '@learning-hub/core/vault/index'

export interface VaultFile {
  id: string
  name: string
  mime: string
  bytes: number
  createdAt: number
}
export interface VaultCanvas {
  id: string
  title: string
  doc: CanvasDoc
  createdAt: number
  updatedAt: number
}
export interface VaultRun {
  id: string
  createdAt: number
  undone: boolean
  pages: number
  overwritten: number
  files: number
  canvases: number
}
export interface VaultPreview {
  fingerprint: string
  summary: unknown
  links: unknown
  unresolved: { from?: string; target?: string }[]
  totalBytes: number
  pages: { id: string; path: string; title: string; action: string; placeholder: boolean }[]
  files: { name: string; path: string; bytes: number; referenced: boolean }[]
  canvases: { path: string; title: string; cards: number }[]
  issues: { path?: string; message?: string; reason?: string }[]
  skipped: unknown[]
}
export type OnExisting = 'skip' | 'overwrite' | 'copy'

const q = (workspaceId: string) => `workspaceId=${encodeURIComponent(workspaceId)}`
const url = (path: string, workspaceId: string, extra = '') =>
  `/api/vault/${path}?${q(workspaceId)}${extra}`

/** Bytes to base64 in chunks (a spread of a large array overflows the call stack). */
export function bytesToBase64(bytes: Uint8Array): string {
  let s = ''
  for (let i = 0; i < bytes.length; i += 0x8000)
    s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(s)
}

export interface VaultExportChoice {
  layout?: 'folders' | 'flat'
  /** `markdown` writes standard Markdown links instead of wikilinks. */
  links?: 'wikilink' | 'markdown'
  /** Export only this page and its descendants. */
  rootPageId?: string
  /** With rootPageId: false exports the page alone, without its descendants. */
  descendants?: boolean
}
export const downloadVault = (workspaceId: string, choice: VaultExportChoice = {}) =>
  apiDownload(
    url(
      'export',
      workspaceId,
      `${choice.layout === 'flat' ? '&layout=flat' : ''}${
        choice.links === 'markdown' ? '&links=markdown' : ''
      }${
        choice.rootPageId ? `&rootPageId=${encodeURIComponent(choice.rootPageId)}` : ''
      }${choice.rootPageId && choice.descendants === false ? '&descendants=0' : ''}`,
    ),
    'vault.zip',
  )
export const downloadCanvas = (workspaceId: string, id: string) =>
  apiDownload(url(`canvases/${encodeURIComponent(id)}/export`, workspaceId), 'canvas.canvas')

export function previewVault(
  workspaceId: string,
  archive: Uint8Array,
  onExisting: OnExisting,
  parentId: string | null,
) {
  return apiSend<{ committed: false; preview: VaultPreview }>(url('import', workspaceId), 'POST', {
    archiveBase64: bytesToBase64(archive),
    onExisting,
    parentId,
  })
}
export function commitVault(
  workspaceId: string,
  archive: Uint8Array,
  onExisting: OnExisting,
  parentId: string | null,
  fingerprint: string,
) {
  return apiSend<{
    committed: true
    result: Omit<VaultRun, 'createdAt' | 'undone' | 'pages'> & { created: number }
  }>(url('import', workspaceId), 'POST', {
    archiveBase64: bytesToBase64(archive),
    onExisting,
    parentId,
    fingerprint,
  })
}
export const listRuns = (w: string) => apiGet<{ runs: VaultRun[] }>(url('runs', w))
export const undoRun = (w: string, id: string, force = false) =>
  apiSend<unknown>(url(`runs/${encodeURIComponent(id)}`, w, force ? '&force=1' : ''), 'DELETE')

export interface VaultFileUsage {
  fileId: string
  pages: { id: string; title: string }[]
  canvases: { id: string; title: string }[]
}
export const listFiles = (w: string) => apiGet<{ files: VaultFile[] }>(url('files', w))
export const listFilesWithUsage = (w: string) =>
  apiGet<{ files: VaultFile[]; usage: VaultFileUsage[] }>(url('files', w, '&usage=1'))
export const renameFile = (w: string, id: string, name: string) =>
  apiSend<{ file: VaultFile }>(url(`files/${encodeURIComponent(id)}`, w), 'PATCH', { name })
export const uploadFile = (w: string, name: string, bytes: Uint8Array) =>
  apiSend<{ file: VaultFile }>(url('files', w), 'POST', { name, dataBase64: bytesToBase64(bytes) })
export const deleteFile = (w: string, id: string) =>
  apiSend<unknown>(url(`files/${encodeURIComponent(id)}`, w), 'DELETE')
export const readFile = (w: string, id: string) =>
  apiGet<{ id: string; name: string; mime: string; inline: boolean; dataBase64: string }>(
    url(`files/${encodeURIComponent(id)}`, w, '&encoding=base64'),
  )

export const listCanvases = (w: string) => apiGet<{ canvases: VaultCanvas[] }>(url('canvases', w))
export const getCanvas = (w: string, id: string) =>
  apiGet<{ canvas: VaultCanvas }>(url(`canvases/${encodeURIComponent(id)}`, w))
export const createCanvas = (w: string, body: { title?: string; layout?: 'tree' | 'grid' }) =>
  apiSend<{ canvas: VaultCanvas }>(url('canvases', w), 'POST', body)
export const saveCanvas = (w: string, id: string, body: { title?: string; doc?: CanvasDoc }) =>
  apiSend<{ canvas: VaultCanvas }>(url(`canvases/${encodeURIComponent(id)}`, w), 'PATCH', body)
export const deleteCanvas = (w: string, id: string) =>
  apiSend<unknown>(url(`canvases/${encodeURIComponent(id)}`, w), 'DELETE')
export const importCanvas = (w: string, text: string, title?: string) =>
  apiSend<{ canvas: VaultCanvas }>(url('canvases/import', w), 'POST', { text, title })

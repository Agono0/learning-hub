/**
 * The workspace's file store, as a database `files` cell sees it (#6388).
 *
 * A files cell holds `workspace_files.id` values. Both calls go through the route the vault already
 * uses (`/api/vault/files`), which scopes the list and the store to the caller's page scope, so a
 * cell can only ever name a file this workspace owns - the tenancy is the route's, not a check the
 * cell editor has to remember.
 *
 * The stored content type comes from the file's extension on the server, never from the upload, so
 * nothing here sends a mime type.
 */
import { apiGet, apiSend } from './transport'

/** One stored file, as much of it as a cell needs to render and to link. */
export interface WorkspaceFileView {
  id: string
  name: string
  mime: string
  bytes: number
}

/** The workspace's files, oldest first, as the store lists them. */
export function listWorkspaceFiles(): Promise<WorkspaceFileView[]> {
  return apiGet<{ files: WorkspaceFileView[] }>('/api/vault/files').then((answer) => answer.files)
}

/** Store one file and answer it, so a caller appends an id rather than a name. */
export function storeWorkspaceFile(name: string, dataBase64: string): Promise<WorkspaceFileView> {
  return apiSend<{ file: WorkspaceFileView }>('/api/vault/files', 'POST', {
    name,
    dataBase64,
  }).then((answer) => answer.file)
}

/**
 * The base64 payload the store takes, from the bytes of a picked file.
 *
 * `btoa` on a binary string is the one place a 12 MiB file can turn into a stack overflow, so the
 * bytes are walked in chunks and joined: the store's own ceiling stays the only limit.
 */
export function toBase64(bytes: Uint8Array): string {
  const CHUNK = 0x8000
  let binary = ''
  for (let at = 0; at < bytes.length; at += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(at, at + CHUNK))
  }
  return btoa(binary)
}

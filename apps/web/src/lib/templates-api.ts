/**
 * Client for the template store routes (spec 49). The studio keeps working from localStorage
 * when the API is unreachable (offline, or a runtime without the routes); when the API answers,
 * it is the store and localStorage stays a fast mirror. The first successful load uploads any
 * local-only drafts, releases and installed copies once, so nothing a learner made before the
 * server store existed is lost.
 */
import type { TemplateDocument } from '@learning-hub/core/template-doc'
import type { StoredDraft, StoredRelease } from '@learning-hub/core/template-editor'
import type {
  InstalledTemplate,
  MergeConflict,
  RecipientChoice,
  StoredInstall,
  UpdateRecord,
} from '@learning-hub/core/template-package'
import { apiGet, apiSend } from '@/lib/transport'

export const TEMPLATE_STORE_MIGRATED_KEY = 'learning-hub.template-store-migrated.v1'

interface DraftRecord {
  id: string
  title: string
  updatedAt: number
  doc: TemplateDocument
}
interface ReleaseRecord {
  templateId: string
  version: string
  hash: string
  createdAt: number
  doc: TemplateDocument
}
interface InstallRecord {
  id: string
  installedAt: number
  updatedAt: number
  install: InstalledTemplate
}
export interface ApplyUpdateResponse {
  ok: true
  applied: boolean
  install: InstalledTemplate
  conflicts: MergeConflict[]
  level: string
}

const toStoredRelease = (r: ReleaseRecord): StoredRelease => ({
  version: r.version,
  createdAt: r.createdAt,
  hash: r.hash,
  doc: r.doc,
})

export async function fetchServerDrafts(): Promise<StoredDraft[]> {
  const { drafts } = await apiGet<{ drafts: DraftRecord[] }>('/api/templates/drafts')
  return Promise.all(
    drafts.map(async (d) => {
      const { releases } = await apiGet<{ releases: ReleaseRecord[] }>(
        `/api/templates/releases?templateId=${encodeURIComponent(d.id)}`,
      )
      return {
        id: d.id,
        updatedAt: d.updatedAt,
        doc: d.doc,
        releases: releases.map(toStoredRelease),
      }
    }),
  )
}

export async function fetchServerInstalls(): Promise<StoredInstall[]> {
  const { installs } = await apiGet<{ installs: InstallRecord[] }>('/api/templates/installs')
  return Promise.all(
    installs.map(async (r) => {
      const { updates } = await apiGet<{ updates: UpdateRecord[] }>(
        `/api/templates/installs/updates?installId=${encodeURIComponent(r.id)}`,
      )
      return { id: r.id, installedAt: r.installedAt, install: r.install, updates }
    }),
  )
}

export function saveServerDraft(doc: TemplateDocument): Promise<unknown> {
  return apiSend('/api/templates/drafts', 'POST', { doc })
}

export function deleteServerDraft(id: string): Promise<unknown> {
  return apiSend(`/api/templates/drafts?id=${encodeURIComponent(id)}`, 'DELETE')
}

export function saveServerRelease(release: StoredRelease): Promise<unknown> {
  return apiSend('/api/templates/releases', 'POST', {
    doc: release.doc,
    version: release.version,
    createdAt: release.createdAt,
  })
}

/** Store when the creator confirmed rights on a saved release (VTB-430); set once on the server. */
export function confirmServerReleaseRights(release: StoredRelease, at: number): Promise<unknown> {
  return apiSend('/api/templates/releases', 'PUT', {
    templateId: release.doc.templateId,
    version: release.version,
    at,
  })
}

/**
 * Save an installed copy. A brand-new copy made by the install sheet passes `recipient` (the level
 * and the licence line as shown), so the server applies the install rules (VTB-440). Device sync
 * sends no recipient and keeps the old behaviour.
 */
export function saveServerInstall(
  id: string,
  install: InstalledTemplate,
  recipient?: RecipientChoice,
): Promise<unknown> {
  return apiSend(
    '/api/templates/installs',
    'POST',
    recipient ? { id, install, recipient } : { id, install },
  )
}

export function removeServerInstall(id: string): Promise<unknown> {
  return apiSend(`/api/templates/installs?id=${encodeURIComponent(id)}`, 'DELETE')
}

export function applyServerUpdate(
  installId: string,
  version: string,
): Promise<ApplyUpdateResponse> {
  return apiSend('/api/templates/installs/apply', 'POST', { installId, version })
}

/**
 * Fold the server store into what the learner did while it was loading. The load is async, so a
 * draft created or edited in the meantime exists only in memory: replacing the list with the
 * server's answer would drop it (the open editor vanishes under the user). Drafts whose object
 * differs from the mount-time snapshot (every edit builds a new object) win over the server copy
 * and are returned in `toUpload` so the caller can push them.
 */
export function mergeSyncedDrafts(
  synced: StoredDraft[],
  initial: readonly StoredDraft[],
  current: readonly StoredDraft[],
): { drafts: StoredDraft[]; toUpload: StoredDraft[] } {
  const toUpload = current.filter((d) => !initial.includes(d))
  if (toUpload.length === 0) return { drafts: synced, toUpload }
  const ids = new Set(toUpload.map((d) => d.id))
  // Keep the server's order, put the in-memory copy where the server copy was, append new ones.
  const drafts = synced.map((d) => (ids.has(d.id) ? toUpload.find((u) => u.id === d.id)! : d))
  for (const d of toUpload) if (!drafts.some((x) => x.id === d.id)) drafts.unshift(d)
  return { drafts, toUpload }
}

/**
 * Load the server store, uploading local-only data the first time. Throws when the API is
 * unreachable; the caller then stays on the local store.
 */
export async function syncTemplateStoreFromServer(local: {
  drafts: StoredDraft[]
  installs: StoredInstall[]
}): Promise<{ drafts: StoredDraft[]; installs: StoredInstall[]; migrated: number }> {
  let migrated = 0
  let migratedBefore = true
  try {
    migratedBefore = window.localStorage.getItem(TEMPLATE_STORE_MIGRATED_KEY) !== null
  } catch {
    migratedBefore = true
  }
  let drafts = await fetchServerDrafts()
  let installs = await fetchServerInstalls()
  if (!migratedBefore) {
    for (const d of local.drafts) {
      if (drafts.some((s) => s.id === d.id)) continue
      await saveServerDraft(d.doc)
      for (const r of d.releases ?? []) await saveServerRelease(r)
      migrated += 1
    }
    for (const i of local.installs) {
      if (installs.some((s) => s.id === i.id)) continue
      await saveServerInstall(i.id, i.install)
      migrated += 1
    }
    try {
      window.localStorage.setItem(TEMPLATE_STORE_MIGRATED_KEY, 'done')
    } catch {
      // a blocked store just migrates again next launch; the uploads are idempotent
    }
    if (migrated > 0) {
      drafts = await fetchServerDrafts()
      installs = await fetchServerInstalls()
    }
  }
  return { drafts, installs, migrated }
}

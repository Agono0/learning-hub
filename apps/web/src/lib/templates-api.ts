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

export function saveServerInstall(id: string, install: InstalledTemplate): Promise<unknown> {
  return apiSend('/api/templates/installs', 'POST', { id, install })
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

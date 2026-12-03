import { apiGet, apiSend } from './transport'
import type { Page, PageAnchors } from '@learning-hub/core/pages/index'
export interface WorkspaceSummary {
  id: string
  name: string
  /** Null while the workspace is live. The pages screen needs it to tell deleted from unavailable. */
  deletedAt: number | null
}
export interface StoredPageDetail {
  page: Page
  markdown: string
  bodyError: string | null
  legacyContent: string | null
  legacyNoteId: number | null
  backlinks: { sourcePageId: string; title: string }[]
}
/** Workspace scope travels on every page request; there is no implicit global fallback. */
export async function pagesRequest<T>(
  path: string,
  workspaceId?: string,
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' = 'GET',
  body?: unknown,
): Promise<T> {
  const url = new URL(`/api/${path}`, 'http://localhost')
  if (workspaceId) url.searchParams.set('workspaceId', workspaceId)
  const target = url.pathname + url.search
  return method === 'GET' ? apiGet<T>(target) : apiSend<T>(target, method, body)
}

export function searchPages(workspaceId: string, query: string) {
  return pagesRequest<{ pages: Page[] }>(`pages?q=${encodeURIComponent(query)}`, workspaceId)
}

export function fetchPageAnchors(workspaceId: string, pageId: string) {
  return pagesRequest<PageAnchors>(`pages/${encodeURIComponent(pageId)}/anchors`, workspaceId)
}

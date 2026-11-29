import type { Page } from '@learning-hub/core/pages/index'
export interface WorkspaceSummary {
  id: string
  name: string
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
  method = 'GET',
  body?: unknown,
): Promise<T> {
  const url = new URL(`/api/${path}`, window.location.origin)
  if (workspaceId) url.searchParams.set('workspaceId', workspaceId)
  const response = await fetch(url, {
    method,
    headers: body === undefined ? undefined : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const result = await response.json()
  if (!response.ok)
    throw new Error(typeof result.error === 'string' ? result.error : 'Page request failed')
  return result as T
}

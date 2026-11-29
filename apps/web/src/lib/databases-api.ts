import { apiGet, apiSend } from './transport'
export async function databaseRequest<T>(
  path: string,
  workspaceId: string,
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE' = 'GET',
  body?: unknown,
): Promise<T> {
  const url = new URL(`/api/${path}`, 'http://localhost')
  url.searchParams.set('workspaceId', workspaceId)
  return method === 'GET'
    ? apiGet<T>(url.pathname + url.search)
    : apiSend<T>(url.pathname + url.search, method, body)
}

export async function queryDatabaseDraft(
  databaseId: string,
  workspaceId: string,
  viewId: string,
  config: import('@learning-hub/core/databases/index').ViewConfig,
  options: { offset?: number; limit?: number; search?: string; locale?: 'en' | 'ar' } = {},
) {
  return databaseRequest<import('@learning-hub/core/databases/index').QueryResult>(
    `databases/${databaseId}/query`,
    workspaceId,
    'POST',
    { viewId, config, ...options },
  )
}

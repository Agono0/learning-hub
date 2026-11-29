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

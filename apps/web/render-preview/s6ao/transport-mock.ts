/** @/lib/transport for the S6-AO harness: the sweep's full stub surface, with apiGet/apiSend answered here. */
export * from '../sweep/stub-transport-full'
import { HubApiError } from '../sweep/stub-transport-full'
import { regions } from './fixtures'

function answer(path: string, params?: Record<string, unknown>): unknown {
  if (path.includes('/regions'))
    return { regions: regions.filter((r) => params?.note === '12' || !params?.note) }
  return {}
}

export async function apiGet<T>(path: string, params?: Record<string, unknown>): Promise<T> {
  return answer(path, params) as T
}
export async function apiSend<T>(path: string, _method?: string, body?: unknown): Promise<T> {
  return answer(path, body as Record<string, unknown>) as T
}
export async function apiUpload<T>(): Promise<T> {
  return {} as T
}
export { HubApiError }

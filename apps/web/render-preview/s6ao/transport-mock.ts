/**
 * The transport surface for the S6-AO harness: the full stub surface, with apiGet/apiSend answered by
 * the fixture table in ./fixtures. Every request the page makes is recorded on `window.__requests`,
 * so a run can report which endpoints the shell actually touched.
 */
export * from '../sweep/stub-transport-full'
import { HubApiError } from '../sweep/stub-transport-full'
import { answer } from './fixtures'

export async function apiGet<T>(path: string): Promise<T> {
  return (await answer(path, 'GET')) as T
}
export async function apiSend<T>(path: string, method: string, body?: unknown): Promise<T> {
  return (await answer(path, method, body)) as T
}
export async function apiUpload<T>(): Promise<T> {
  return {} as T
}
export { HubApiError }

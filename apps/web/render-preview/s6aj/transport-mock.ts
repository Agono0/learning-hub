/** @/lib/transport for the S6-AJ render harness: the full stub surface, with apiGet/apiSend answered by the entry's mock. */
export * from '../sweep/stub-transport-full'
import { HubApiError } from '../sweep/stub-transport-full'

type Mock = {
  get: (path: string) => unknown
  send: (path: string, method: string, body?: unknown) => unknown
}
const mock = (): Mock => (globalThis as unknown as { __mock: Mock }).__mock

export async function apiGet<T>(path: string, _params?: Record<string, string>): Promise<T> {
  return (await mock().get(path)) as T
}
export async function apiSend<T>(path: string, method: string, body?: unknown): Promise<T> {
  return (await mock().send(path, method, body)) as T
}
export async function apiUpload<T>(): Promise<T> {
  return {} as T
}
export { HubApiError }

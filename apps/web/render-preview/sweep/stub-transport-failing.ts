/**
 * The transport with every read refusing, for judging a page's load-failure state in a render.
 * Everything else comes from the full stub; only the reads are replaced, with a 503 the way the
 * real transport throws it. Use `--fail` on the sweep to pick this stub.
 */
import { HubApiError } from './stub-transport-full'

export * from './stub-transport-full'

export async function apiGet<T>(_path: string, _params?: Record<string, unknown>): Promise<T> {
  throw new HubApiError(503, 'unavailable')
}

export async function apiGetWithCache<T>(
  _path: string,
  _params?: Record<string, unknown>,
): Promise<T> {
  throw new HubApiError(503, 'unavailable')
}

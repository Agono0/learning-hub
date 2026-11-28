/** Node-only transport for share sync, with connect-time address pinning. */
import {
  createPinnedNodeFetch,
  type PinnedFetchOptions,
} from '@learning-hub/core/node/pinned-fetch'

export function createShareChannelFetch(options: PinnedFetchOptions = {}) {
  const pinned = createPinnedNodeFetch(options)
  return (input: string | URL | Request, init?: RequestInit): Promise<Response> =>
    pinned(input instanceof Request ? input.url : String(input), init)
}

let shared: ReturnType<typeof createShareChannelFetch> | undefined
export const shareChannelFetch = (
  input: string | URL | Request,
  init?: RequestInit,
): Promise<Response> => (shared ??= createShareChannelFetch())(input, init)

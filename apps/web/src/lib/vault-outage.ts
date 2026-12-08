/**
 * Which of the three ENC-433 cases a failed vault call is (spec 27).
 *
 * `errorCopy` in core owns the sentences and the next step; it cannot own the classification,
 * because the only thing that can tell a refusal from an outage is the transport error. Until now
 * nothing classified at all: `soft()` in the history client caught everything and answered null, and
 * the controller answered a boolean, so a person who was offline and a person the server refused saw
 * the same screen. This is the one place that reads the error and names the case.
 */
import type { OutageKind } from '@learning-hub/core/private-vault/errors'
import { HubApiError } from './transport'

/**
 * A 5xx or a 429 is the service having trouble; a 4xx is the service answering, which means it
 * refused. Anything that is not an HTTP answer at all is the network: `fetch` rejects with a
 * TypeError, an abort throws a DOMException, and neither carries a status.
 */
export function outageKindFor(error: unknown): OutageKind {
  if (error instanceof HubApiError) {
    if (error.status >= 500 || error.status === 429) return 'service'
    return 'refused'
  }
  return 'network'
}

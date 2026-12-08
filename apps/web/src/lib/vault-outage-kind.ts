/**
 * The ENC-433 case, decided from an HTTP status and nothing else.
 *
 * Kept free of imports so the decision can be executed on its own: the sentence a person reads for a
 * failure turns on this one mapping, and a mapping that has never been run is a guess. `outageKindFor`
 * in ./vault-outage turns a thrown error into the status this takes.
 */
export type OutageKindName = 'network' | 'service' | 'refused'

/**
 * A 5xx is the service having trouble, and so is a 429: the answer to both is to wait rather than to
 * contact support. Any other answered request is a refusal - the server answered and said no. No
 * status at all means the request never got an answer, which is the network.
 */
export function outageKindFromStatus(status: number | undefined): OutageKindName {
  if (status === undefined) return 'network'
  if (status >= 500 || status === 429) return 'service'
  return 'refused'
}

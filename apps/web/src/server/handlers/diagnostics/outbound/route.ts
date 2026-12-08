/**
 * GET /api/diagnostics/outbound - the outbound request path and what it validates
 * (`@learning-hub/core/node/pinned-fetch`, unit T6).
 *
 * The checks themselves run in the Node-only fetch, which no route may import. What this route can
 * do honestly is state the rules that fetch enforces and show the classifier's verdict on a fixed
 * set of addresses and URLs, computed by the same `classifyIp` and `checkHostUrl` the fetch uses.
 * Nothing here opens a socket and nothing resolves a name.
 */
import { checkHostUrl, classifyIp } from '@learning-hub/core/share-channels/host-policy'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'settings.workspace' } as const

/** Addresses chosen to cover every refusal class the fetch enforces, plus two public answers. */
const SAMPLE_ADDRESSES = [
  '127.0.0.1',
  '10.1.2.3',
  '192.168.0.5',
  '169.254.1.1',
  '::1',
  'fe80::1',
  '8.8.8.8',
  '2606:4700:4700::1111',
] as const

/** URLs chosen to cover the scheme, credential and literal-address refusals. */
const SAMPLE_URLS = [
  'http://127.0.0.1/admin',
  'http://localhost:3000/',
  'https://example.com/',
  'file:///etc/passwd',
  'https://user:pass@example.com/',
] as const

export function outboundPolicy() {
  return {
    rules: [
      'The hostname is resolved by our lookup and every returned address is checked; any private, loopback or link-local answer refuses the whole request.',
      'The socket opens to the validated address while the URL hostname stays in the Host header, TLS SNI and certificate check.',
      'Redirects are never followed: the 3xx comes back and the caller re-validates each hop.',
      'Compressed bodies are decompressed as a stream, so a byte cap applies to the decompressed size.',
      'Only GET and HEAD without a body are supported; there is no fallback to the global fetch on refusal or error.',
      'No keep-alive pooling: every request resolves and validates afresh.',
    ],
    // Catalog keys for the same rules, in the same order, so the page can show them in the reader's language.
    ruleKeys: [
      'outbound.rule.resolve',
      'outbound.rule.socket',
      'outbound.rule.redirects',
      'outbound.rule.decompress',
      'outbound.rule.methods',
      'outbound.rule.keepalive',
    ],
    addresses: SAMPLE_ADDRESSES.map((address) => ({
      address,
      verdict: classifyIp(address),
    })),
    urls: SAMPLE_URLS.map((url) => {
      const verdict = checkHostUrl(url)
      return { url, ok: verdict.ok, reason: verdict.ok ? null : verdict.reason }
    }),
  }
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'settings.workspace' })
  return Response.json(outboundPolicy())
})

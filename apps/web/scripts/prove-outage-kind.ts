import { outageKindFromStatus } from '../src/lib/vault-outage-kind.ts'

const cases: Array<[number | undefined, string, string]> = [
  [503, 'service', 'a 5xx is the service'],
  [429, 'service', 'a 429 is the service, not a refusal'],
  [403, 'refused', 'a 4xx the server answered is a refusal'],
  [undefined, 'network', 'no HTTP answer at all is the network'],
]
let failed = 0
for (const [status, want, why] of cases) {
  const got = outageKindFromStatus(status)
  if (got !== want) {
    failed += 1
    console.error(`FAIL ${why}: status ${String(status)} answered ${got}, expected ${want}`)
  } else {
    console.log(`ok   ${why}: status ${String(status)} -> ${got}`)
  }
}
process.exit(failed === 0 ? 0 : 1)

/**
 * Credential files must not be committable.
 *
 * The tree carries none today - `git ls-files` matches `.env.example` and nothing else of the
 * shape - so this is about the next one. `.gitignore` already covered the extension shapes
 * (`*.pem`, `*.key`, `*.p12`, `*.pfx`, `*.jks`, `*.keystore`, `key.properties`) and did not cover
 * the names a private key, a token store, a registry auth file or a service-account JSON actually
 * lands under. `git check-ignore` is the authority here rather than a second copy of the matching
 * rules, so this cannot drift from git's own reading of the file.
 */
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { describe, it } from 'node:test'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

/** The names a credential lands under. None is tracked, and none may become tracked. */
export const CREDENTIAL_SHAPES = [
  '.env',
  '.env.local',
  '.env.production',
  'id_rsa',
  'id_ed25519',
  'id_ecdsa',
  'id_dsa',
  '.netrc',
  '.npmrc',
  '.pypirc',
  '.pgpass',
  '.git-credentials',
  'key.pem',
  'secret.key',
  'cert.p12',
  'cert.pfx',
  'keystore.jks',
  'store.ppk',
  'key.properties',
  'service-account.json',
  'credentials.json',
]

/** The paths of `paths` that git does NOT ignore. `git check-ignore` answers 1 for those. */
export function notIgnored(paths, cwd = ROOT) {
  return paths.filter((path) => {
    try {
      execFileSync('git', ['check-ignore', '-q', '--', path], { cwd, stdio: 'ignore' })
      return false
    } catch {
      return true
    }
  })
}

describe('the credential shapes .gitignore has to cover', () => {
  it('ignores every one of them', () => {
    assert.deepEqual(notIgnored(CREDENTIAL_SHAPES), [])
  })

  it('reports a credential name no rule covers, so the assertion above can fail', () => {
    assert.deepEqual(notIgnored(['unlisted-token-store.xyz']), ['unlisted-token-store.xyz'])
  })

  it('does not report an ordinary source path, so a passing run is not a broken check', () => {
    assert.deepEqual(notIgnored(['apps/web/src/lib/api.ts', 'package.json']), [])
  })
})

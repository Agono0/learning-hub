/**
 * The PUBLIC allowlist (L5 default-deny). `withRoute` closes every route unless it says
 * `access: 'public'`. This test fails when a route becomes public without being listed here, or
 * when a listed route stops being public, so the set cannot grow silently. Each entry says why
 * the caller has no session.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = join(__dirname, '../src/server/handlers')

export const PUBLIC_ROUTES: Record<string, string> = {
  'f/[publicId]/route.ts': 'respondent loads a published form by its public id',
  'f/[publicId]/submit/route.ts': 'respondent submits; authorised by the public id and rate limits',
  'f/[publicId]/upload/route.ts': 'respondent file upload for a form',
  'forms/draft/[token]/route.ts': 'respondent draft, authorised by its random token',
  'forms/submission/[token]/route.ts': 'respondent edits their submission by token',
  'forms/submission/[token]/deletion-request/route.ts': 'respondent deletion request by token',
  'forms/uploads/[hash]/route.ts': 'content-addressed respondent upload',
  'auth/pair/route.ts': 'redeems a one-time pairing secret; there is no session yet',
  'auth/setup/route.ts': 'native first-run set-up; refuses anything but an in-process call itself',
  'telemetry/policy/route.ts': 'static policy text, no user data',
  'vault/log-policy/route.ts': 'static policy text, no user data',
  'vault/metadata-policy/route.ts': 'static policy text, no user data',
  'invites/accept/route.ts': 'invitee holds a one-time token, not a session',
}

function walk(dir: string, out: string[] = []): string[] {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n)
    if (statSync(p).isDirectory()) walk(p, out)
    else if (n === 'route.ts') out.push(p)
  }
  return out
}

describe('public route allowlist', () => {
  const files = walk(ROOT).map((p) => relative(ROOT, p))
  const publicNow = files.filter((f) =>
    /access:\s*'public'/.test(readFileSync(join(ROOT, f), 'utf8')),
  )
  it('matches the reviewed list exactly', () => {
    expect(publicNow.sort()).toEqual(Object.keys(PUBLIC_ROUTES).sort())
  })
  it('every route either uses withRoute or calls requirePrincipal itself', () => {
    for (const f of files) {
      const src = readFileSync(join(ROOT, f), 'utf8')
      expect(/withRoute\(|requirePrincipal\(/.test(src), f).toBe(true)
    }
  })
})

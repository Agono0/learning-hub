/**
 * The order rule: a handler asks who is calling before it reads the request.
 *
 * Eleven handlers answered an anonymous caller with 400 because they parsed a query or a body with a
 * required field before they consulted a principal, so anyone could read the parameter list of a
 * protected route by sending it nothing. Those eleven are fixed; the count of the rest is on the
 * record here, so the next one is measured rather than rediscovered one red suite at a time.
 *
 * Baseline first, the same shape as the seat ratchet: the handlers still to reorder are recorded in
 * `fixtures/parse-before-principal-baseline.json`, the test fails only on one that is not in it, and
 * each fix deletes its own entry.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'
import { scanParseOrder, type ParseOrderViolation } from './helpers/parse-order-scan'

const WEB = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const ROOT = join(WEB, 'src/server/handlers')

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p, out)
    else if (name.endsWith('.ts')) out.push(p)
  }
  return out
}

const files = Object.fromEntries(
  walk(ROOT).map((p) => [p.slice(ROOT.length + 1), readFileSync(p, 'utf8')]),
)

type BaselineEntry = { file: string; method: string }

const baseline: BaselineEntry[] = JSON.parse(
  readFileSync(join(WEB, 'tests/fixtures/parse-before-principal-baseline.json'), 'utf8'),
)

const key = (v: ParseOrderViolation | BaselineEntry) => `${v.file}:${v.method}`

it('no handler reads a query or a body before it consults a principal, beyond the baseline', () => {
  const known = new Set(baseline.map(key))
  const fresh = scanParseOrder(files).filter((v) => !known.has(key(v)))
  expect(
    fresh.map(key),
    'this handler parses the request before it asks who is calling - consult the principal first, then read the request',
  ).toEqual([])
})

it('the baseline is not stale: every entry still names a handler in the tree', () => {
  const found = new Set(scanParseOrder(files).map(key))
  const stale = baseline.filter((v) => !found.has(key(v)))
  expect(stale.map(key), 'these are fixed - delete them from the baseline').toEqual([])
})

it('says what the rule says: flags parse-then-consult, passes consult-then-parse', () => {
  const parseFirst = {
    'demo/route.ts': [
      'export const POST = withRoute(async (req: Request) => {',
      '  const body = await readJson(req, schema)',
      '  requirePrincipal(req)',
      '  return Response.json({ ok: true })',
      '})',
      '',
    ].join('\n'),
  }
  expect(scanParseOrder(parseFirst)).toHaveLength(1)

  const consultFirst = {
    'demo/route.ts': [
      'export const POST = withRoute(async (req: Request) => {',
      '  requirePrincipal(req)',
      '  const body = await readJson(req, schema)',
      '  return Response.json({ ok: true })',
      '})',
      '',
    ].join('\n'),
  }
  expect(scanParseOrder(consultFirst)).toHaveLength(0)

  // The social shape: the consult is the read's own argument, so it is evaluated first.
  const consultInArgument = {
    'demo/route.ts': [
      'export const POST = withRoute(async (req: Request) => {',
      '  const body = await readJson(await withSessionAlias(req), schema)',
      '  await bindCaller(req, body)',
      '  return Response.json({ ok: true })',
      '})',
      '',
    ].join('\n'),
  }
  expect(scanParseOrder(consultInArgument)).toHaveLength(0)

  // The same helper moved after the read is still a violation, so the widening is not a pass: the
  // name is what the scanner knows, the order is what it measures.
  const helperAfterParse = {
    'demo/route.ts': [
      'export const POST = withRoute(async (req: Request) => {',
      '  const body = await readJson(req, schema)',
      '  await withSessionAlias(req)',
      '  return Response.json({ ok: true })',
      '})',
      '',
    ].join('\n'),
  }
  expect(scanParseOrder(helperAfterParse)).toHaveLength(1)
})

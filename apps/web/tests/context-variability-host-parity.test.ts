/**
 * Host parity for context variability (SPR-702, SPR-703): the CLI and the MCP tools
 * now match the web route on tags, end by id, end with nothing open, goal noise,
 * audit time zone, and rejection of out-of-range audit days.
 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-ctxv-parity-')), 'c.db')

let tools: typeof import('../../mcp/src/tools/context-variability').contextVariabilityTools
let ctxv: typeof import('../../cli/src/commands/context-variability').contextVariabilityCommand
let db: typeof import('@learning-hub/db')

async function callTool(name: string, args: Record<string, unknown>) {
  const t = tools.find((x) => x.name === name)!
  const res = await t.handler(args)
  return JSON.parse((res.content[0] as { text: string }).text)
}
async function runCli(args: string[]) {
  const logs: string[] = []
  const errs: string[] = []
  vi.spyOn(console, 'log').mockImplementation((...a) => void logs.push(a.join(' ')))
  vi.spyOn(console, 'error').mockImplementation((...a) => void errs.push(a.join(' ')))
  process.exitCode = 0
  await ctxv(args)
  const code = process.exitCode
  process.exitCode = 0
  return { out: logs.join('\n'), err: errs.join('\n'), code }
}

beforeAll(async () => {
  tools = (await import('../../mcp/src/tools/context-variability')).contextVariabilityTools
  ctxv = (await import('../../cli/src/commands/context-variability')).contextVariabilityCommand
  db = await import('@learning-hub/db')
})
afterEach(() => vi.restoreAllMocks())

describe('ctxv CLI parity with the web route', () => {
  it('rejects out-of-range or non-numeric audit days instead of clamping', async () => {
    for (const bad of ['3', '999', 'abc', '']) {
      const r = await runCli(['audit', '--days', bad])
      expect(r.code, bad).toBe(1)
      expect(r.err).toContain('--days')
    }
    const ok = await runCli(['audit', '--days', '30', '--json'])
    expect(ok.code).toBe(0)
    expect(JSON.parse(ok.out).audit.windowDays).toBe(30)
  })
  it('accepts a time zone offset and rejects a bad one', async () => {
    expect((await runCli(['audit', '--tz', '120', '--json'])).code).toBe(0)
    const r = await runCli(['audit', '--tz', '900'])
    expect(r.code).toBe(1)
    expect(r.err).toContain('--tz')
  })
  it('stores tags, ends by id, and sets goal noise', async () => {
    const s = await runCli(['start', 'library', '--tags', 'exam, deep', '--json'])
    const started = JSON.parse(s.out)
    expect(started.session.tags).toEqual(['exam', 'deep'])
    const bad = await runCli(['end', '--id', 'x'])
    expect(bad.code).toBe(1)
    const e = await runCli(['end', '--id', String(started.session.id), '--json'])
    expect(e.code).toBe(0)
    expect(JSON.parse(e.out).session.endedAt).toBeTruthy()
    const g = await runCli(['goal', 'add', 'Final', 'hall', '9', '12', '--noise', 'loud', '--json'])
    expect(JSON.parse(g.out).goal.noise).toBe('loud')
  })
})

describe('ctxv MCP parity with the web route', () => {
  it('stores tags on start and ends by id', async () => {
    const s = await callTool('ctxv_session', { action: 'start', place: 'cafe', tags: ['x', 'y'] })
    expect(s.session.tags).toEqual(['x', 'y'])
    const e = await callTool('ctxv_session', { action: 'end', id: s.session.id })
    expect(e.ok).toBe(true)
    expect(e.session.endedAt).toBeTruthy()
  })
  it('answers ok:false when nothing is open, like the web 404', async () => {
    expect(db.getOpenContextSession()).toBeNull()
    const r = await callTool('ctxv_session', { action: 'end' })
    expect(r.ok).toBe(false)
    expect(r.error).toContain('No open session')
  })
})

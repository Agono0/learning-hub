/**
 * The web host's boot hook is the only thing that starts a tick in this process, and each tick is
 * off until its own switch says on.
 *
 * The bug this guards: the page trash purge and the automation and webhook sweeps lived in
 * `apps/server` and were started only by its `index.ts`, so a deployment that ran the web app alone
 * accepted the work and never did it. A second starter anywhere else would bring back the same
 * class of bug with a second switch name, so the switch names are counted, not just found.
 *
 * The hook itself has to be `src/instrumentation.ts`: Next ignores a root-level file once the app
 * has a src directory, and a root-level copy that started a sweep under the opposite default is
 * exactly what this repo had.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const here = (relative: string) => fileURLToPath(new URL(relative, import.meta.url))
const source = (relative: string) => readFileSync(here(relative), 'utf8')

const WEB_ROOT = here('..')

/** Every TypeScript file the web app ships, so "named in one place" is a count, not a hope. */
function webSources(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry)
    const stat = statSync(path)
    if (stat.isDirectory()) webSources(path, out)
    else if (entry.endsWith('.ts') || entry.endsWith('.tsx')) out.push(path)
  }
  return out
}

const sources = () => [
  ...webSources(join(WEB_ROOT, 'src')),
  ...webSources(join(WEB_ROOT, 'app')),
  ...['instrumentation.ts', 'middleware.ts']
    .map((name) => join(WEB_ROOT, name))
    .filter((path) => existsSync(path)),
]

const countOf = (needle: string) =>
  sources().filter((path) => readFileSync(path, 'utf8').includes(needle)).length

describe('the web host starts the ticks it owns', () => {
  it('has one instrumentation hook, the one Next loads', () => {
    expect(existsSync(join(WEB_ROOT, 'instrumentation.ts'))).toBe(false)
    expect(source('../src/instrumentation.ts')).toContain("import('./instrumentation-node')")
  })

  it('starts each tick only on its own switch, and every switch is off by default', () => {
    const node = source('../src/instrumentation-node.ts')
    expect(node).toContain("process.env.LH_PAGE_PURGE_TICK === 'on'")
    expect(node).toContain("process.env.LH_AUTOMATION_TICK === 'on'")
    expect(node).toContain("import('@learning-hub/db/page-purge-runtime')")
    expect(node).toContain("import('@learning-hub/db/automation-runtime')")
    // Nothing starts either one unless the variable is the exact string `on`.
    expect(node).not.toContain("LH_PAGE_PURGE_TICK === 'off'")
    expect(node).not.toContain("LH_AUTOMATION_TICK === 'off'")
  })

  it('names each switch in exactly one place in the web app', () => {
    expect(countOf('LH_PAGE_PURGE_TICK')).toBe(1)
    expect(countOf('LH_AUTOMATION_TICK')).toBe(1)
  })

  it("gives the automation runtime this host's own pinned sender, after it is registered", () => {
    const node = source('../src/instrumentation-node.ts')
    expect(node).toContain('setupAutomations({ send: pinnedWebhookSender })')
    expect(node.indexOf('setPinnedSender(')).toBeLessThan(node.indexOf('startHostTicks()'))
  })

  it('keeps the process-level crash capture in the hook Next calls', () => {
    const node = source('../src/instrumentation-node.ts')
    expect(node).toContain('installProcessCrashCapture()')
    expect(node).toContain("process.on('uncaughtExceptionMonitor'")
  })
})

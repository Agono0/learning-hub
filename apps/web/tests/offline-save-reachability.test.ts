import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { bannerMessage } from '@/lib/reachability'
import { en } from '../../../packages/core/src/i18n/catalogs/lanes/t4-reachability'

/**
 * The offline queue had a drain and no fill: `flushQueuedWrites`, `sendQueuedWrite` and
 * `usePendingWrites` were all wired into the settings section and the banner, and nothing ever
 * called `sendOrQueue`, so no save was ever queued. The banner meanwhile told people their saves
 * were kept.
 *
 * Two things have to stay true together, or the banner is a smaller lie than before:
 *  1. the page body save goes through the queue, and
 *  2. nothing else does, because a queued create can be replayed into a duplicate.
 */
const WEB = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (path: string) => readFileSync(join(WEB, path), 'utf8')

const WORKSPACE = 'src/components/pages/PageWorkspace.tsx'
const WRITES = 'src/lib/offline-writes.ts'

describe('the page save is the one write that survives a dead connection', () => {
  it('the page workspace queues its body save', () => {
    const source = read(WORKSPACE)
    expect(source).toContain("from '@/lib/offline-writes'")
    expect(source).toContain('sendOrQueue<')
    expect(source).toMatch(/sendOrQueue<[^>]*>\(\s*target,\s*'PATCH'/)
  })

  it('the queue is called from one place, and it is that PATCH', () => {
    const source = read(WORKSPACE)
    expect(source.split('sendOrQueue').length - 1).toBe(2) // the import and the one call
    expect(source).not.toMatch(/sendOrQueue<[^>]*>\([^)]*'POST'/)
  })

  it('a refusal is still thrown, not queued', () => {
    // A 4xx is a decision the server already made; queueing it would retry a rejected request.
    expect(read(WRITES)).toMatch(/if \(!isUnreachable\(err\)\) throw err/)
  })

  it('a queued save does not re-read the server body over the local edit', () => {
    const source = read(WORKSPACE)
    expect(source).toMatch(/if \(!queued\) await refresh\(workspaceId\)/)
    expect(source).toMatch(/if \(!queued\) setBodyRevision/)
  })

  it('the banner promises only what the queue keeps', () => {
    // `bannerMessage` names a catalog key rather than carrying the sentence, so the promise it makes
    // is now the words behind that key. The check follows the key the module actually returns.
    for (const state of ['offline', 'unreachable'] as const) {
      const line = bannerMessage(state, 0)
      expect(line, state).not.toBeNull()
      const text = en[line!.key] ?? ''
      expect(text, line!.key).toContain('Page saves are kept')
      expect(text, line!.key).not.toContain('. Saves are kept')
    }
  })
})

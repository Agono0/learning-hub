/**
 * The spec-honesty panel finds the generated lists wherever the process was started.
 *
 * The route resolves its artifact from the working directory. Next starts with `apps/web`, so the
 * app-relative path finds `<repo>/packages/core/.spec-honesty/artifact.json`; a runner started at the
 * repository root resolves the same segments to `/packages/...`, misses a file that is on disk, and
 * the panel answers `listsAvailable: false` - the answer it gives for a tree where the lists were
 * never written. Same class as the capacity console's 404 (PR #4708), with a quieter symptom.
 *
 * The artifact path is gitignored, so this plants one and removes it again.
 */
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { OwnerRequest } from './helpers/principal'

const repoRoot = new URL('../../../', import.meta.url).pathname
const appCwd = process.cwd()
const dir = join(repoRoot, 'packages', 'core', '.spec-honesty')
const artifactPath = join(dir, 'artifact.json')
const hadArtifact = existsSync(artifactPath)

afterAll(() => {
  process.chdir(appCwd)
  if (!hadArtifact) rmSync(dir, { recursive: true, force: true })
})

describe('GET /api/diagnostics/spec-honesty, started at the repository root', () => {
  it('reads the generated lists instead of reporting that none were written', async () => {
    mkdirSync(dir, { recursive: true })
    writeFileSync(
      artifactPath,
      JSON.stringify({
        measuredAt: '2026-12-06T00:00:00.000Z',
        commit: 'cwd-test',
        counts: { files: 1, citations: 0, dangling: 0, duplicates: 0, unpinned: 0 },
        dangling: [],
        duplicates: [],
        unpinned: [],
      }),
    )
    process.chdir(repoRoot)
    // Imported after the chdir: the route reads process.cwd() when its module evaluates.
    const { GET } = await import('@/server/handlers/diagnostics/spec-honesty/route')
    const res = await GET(new OwnerRequest('http://localhost/api/diagnostics/spec-honesty'))
    expect(res.status).toBe(200)
    const data = (await res.json()) as { listsAvailable: boolean; commit: string }
    expect(data.commit).toBe('cwd-test')
    expect(data.listsAvailable).toBe(true)
  })
})

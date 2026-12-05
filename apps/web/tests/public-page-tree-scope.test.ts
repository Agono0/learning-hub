/**
 * The public page route reads the workspace's page tree only when it can change the answer (#2385).
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const route = readFileSync(
  new URL('../src/server/handlers/public/pages/[token]/route.ts', import.meta.url),
  'utf8',
)

describe('the public page route', () => {
  it('reads the page tree only for a publication that carries down to its children', () => {
    expect(route).toContain('live.some((row) => row.includeChildren)')
    expect(route).toContain('? listStoredPages(record.workspaceId)')
    expect(route.split('listStoredPages(').length - 1).toBe(1)
  })

  it('still reads the live publications, because the addresses come from them', () => {
    expect(route).toContain('listLivePublishedPages(record.workspaceId, now)')
  })
})

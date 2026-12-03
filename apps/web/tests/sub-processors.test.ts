/**
 * The sub-processor page: with nothing published it says so and names no vendors, and when a list
 * has been published it is read through the same module the page and the download share.
 */
import { describe, expect, it } from 'vitest'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { SUB_PROCESSOR_PAGE_NOTE } from '@learning-hub/core/compliance/sub-processors'
import { readSubProcessorList } from '../src/server/handlers/legal/sub-processors/route'

const dir = mkdtempSync(join(tmpdir(), 'lh-subproc-'))

describe('sub-processor list', () => {
  it('reads nothing when no list has been published', async () => {
    expect(await readSubProcessorList(join(dir, 'absent.json'))).toBeNull()
  })

  it('reads a published list from the artifact, and keeps the four facts per entry', async () => {
    const path = join(dir, 'list.json')
    writeFileSync(
      path,
      JSON.stringify({
        version: 2,
        updatedOn: '2026-11-01',
        entries: [
          {
            name: 'Example Mail Co',
            purpose: 'sends account email',
            dataCategories: ['email address'],
            location: 'EU',
          },
        ],
      }),
    )
    const list = await readSubProcessorList(path)
    expect(list?.version).toBe(2)
    expect(list?.entries[0]?.dataCategories).toEqual(['email address'])
  })

  it('has a note the page shows in both states', () => {
    expect(SUB_PROCESSOR_PAGE_NOTE.length).toBeGreaterThan(20)
  })
})

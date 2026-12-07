/**
 * /api/support/* (spec 27.15, ENC-141 and ENC-148; spec 27.47, ENC-463 and ENC-464).
 *
 * What matters: the bundle answers with the sections the person ticked and names the ones this build
 * cannot fill instead of inventing them, titles stay out until their own checkbox, the crash preview
 * filters the stack and says what it never carries, and the log export is a text file that carries no
 * line it should not.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { OwnerRequest } from './helpers/principal'

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-support-test-')), 'support.db')
process.env.LEARNING_HUB_DB = tempDbFile

type BundleModule = typeof import('../src/server/handlers/support/bundle/route')
type CrashModule = typeof import('../src/server/handlers/support/crash-report/route')
type LogsModule = typeof import('../src/server/handlers/support/log-export/route')

let bundle: BundleModule
let crash: CrashModule
let logs: LogsModule

beforeAll(async () => {
  await import('@learning-hub/db')
  bundle = await import('../src/server/handlers/support/bundle/route')
  crash = await import('../src/server/handlers/support/crash-report/route')
  logs = await import('../src/server/handlers/support/log-export/route')
})

function post(url: string, body: unknown): OwnerRequest {
  return new OwnerRequest(url, {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'content-type': 'application/json' },
  })
}

describe('POST /api/support/bundle', () => {
  it('refuses an anonymous request', async () => {
    const res = await bundle.POST(
      new Request('http://localhost/api/support/bundle', {
        method: 'POST',
        body: JSON.stringify({ included: ['appVersion'], includeTitles: false }),
        headers: { 'content-type': 'application/json' },
      }),
    )
    expect(res.status).toBe(401)
  })

  it('answers the preview flags and the two files, saved locally', async () => {
    const res = await bundle.POST(
      post('http://localhost/api/support/bundle', {
        included: ['appVersion', 'platform'],
        includeTitles: false,
      }),
    )
    expect(res.status).toBe(200)
    const data = (await res.json()) as {
      ok: boolean
      preview: { showsEverySection: boolean; everySectionCanBeUnchecked: boolean }
      file: { files: string[]; savedLocally: boolean; uploadedAutomatically: boolean }
      shape: { sections: string[]; titlesIncluded: boolean; excluded: string[] }
    }
    expect(data.ok).toBe(true)
    expect(data.preview.showsEverySection).toBe(true)
    expect(data.preview.everySectionCanBeUnchecked).toBe(true)
    expect(data.file.files).toEqual(['bundle.json', 'summary.txt'])
    expect(data.file.savedLocally).toBe(true)
    expect(data.file.uploadedAutomatically).toBe(false)
    expect(data.shape.titlesIncluded).toBe(false)
    expect(data.shape.excluded).toContain('itemTitles')
  })

  it('fills only the sections the person ticked, and names the two it cannot fill', async () => {
    const res = await bundle.POST(
      post('http://localhost/api/support/bundle', {
        included: ['appVersion', 'ceremonyRecord'],
        includeTitles: false,
      }),
    )
    const data = (await res.json()) as {
      bundle: Record<string, unknown>
      unavailable: Array<{ section: string; reason: string }>
    }
    expect(Object.keys(data.bundle).sort()).toEqual(['appVersion', 'unavailable'])
    expect(data.unavailable.map((entry) => entry.section)).toEqual(['ceremonyRecord'])
    expect(data.unavailable[0]?.reason.length).toBeGreaterThan(10)
  })

  it('drops item titles from the left-out list only when the titles box is ticked', async () => {
    const res = await bundle.POST(
      post('http://localhost/api/support/bundle', {
        included: ['appVersion'],
        includeTitles: true,
      }),
    )
    const data = (await res.json()) as {
      shape: { titlesIncluded: boolean; excluded: string[]; titlesNeedTheSecondCheckbox: boolean }
    }
    expect(data.shape.titlesIncluded).toBe(true)
    expect(data.shape.excluded).not.toContain('itemTitles')
    expect(data.shape.excluded).toContain('itemIds')
    expect(data.shape.titlesNeedTheSecondCheckbox).toBe(true)
  })

  it('rejects a section the bundle does not have', async () => {
    const res = await bundle.POST(
      post('http://localhost/api/support/bundle', {
        included: ['passwords'],
        includeTitles: false,
      }),
    )
    expect(res.status).toBe(400)
  })
})

describe('POST /api/support/crash-report', () => {
  it('refuses an anonymous request', async () => {
    const res = await crash.POST(
      new Request('http://localhost/api/support/crash-report', {
        method: 'POST',
        body: JSON.stringify({ events: [], stack: [] }),
        headers: { 'content-type': 'application/json' },
      }),
    )
    expect(res.status).toBe(401)
  })

  it('filters the stack: a known item id and a long base64 run leave as placeholders', async () => {
    const itemId = 'itm_01HQ8Z3K4M5N6P7Q8R9S0T1V2W'
    const base64 = 'c2VjcmV0LXZhbHVlLXRoYXQtaXMtbG9uZy1lbm91Z2gtdG8tYmUtcmVkYWN0ZWQ='
    const res = await crash.POST(
      post('http://localhost/api/support/crash-report', {
        events: ['app.stopped'],
        stack: [`item=${itemId}`, `blob=${base64}`],
        known: { itemIds: [itemId] },
        consent: 'review',
      }),
    )
    expect(res.status).toBe(200)
    const data = (await res.json()) as {
      text: string
      report: { carriesASnapshot: boolean; carriesTheWorkspaceId: boolean }
      mode: 'review' | 'automatic' | 'off'
      decidedBy: string
    }
    expect(data.text).not.toContain(itemId)
    expect(data.text).not.toContain(base64)
    expect(data.text).toContain('[redacted:id]')
    expect(data.text).toContain('[redacted:base64]')
    expect(data.report.carriesASnapshot).toBe(false)
    expect(data.report.carriesTheWorkspaceId).toBe(false)
    // The route echoes the mode it was given. It makes no permission claim: the device setting is
    // what decides, and a value in the request body is not one.
    expect(data.mode).toBe('review')
    expect(data.decidedBy).toContain('device setting')
  })

  it('caps the report and drops from the middle so the last events survive', async () => {
    const filler = 'lorem ipsum dolor sit amet '.repeat(60)
    const stack = Array.from({ length: 200 }, (_, index) => `at frame${index} ${filler}`)
    const res = await crash.POST(
      post('http://localhost/api/support/crash-report', {
        events: ['app.stopped'],
        stack,
      }),
    )
    const data = (await res.json()) as {
      truncated: { lines: string[]; droppedFromTheMiddle: number; sizeBytes: number }
      capBytes: number
    }
    expect(data.truncated.droppedFromTheMiddle).toBeGreaterThan(0)
    expect(data.truncated.sizeBytes).toBeLessThanOrEqual(data.capBytes)
    expect(data.truncated.lines.at(-1)).toContain('frame199')
  })
})

describe('GET /api/support/log-export', () => {
  it('refuses an anonymous request', async () => {
    const res = await logs.GET(new Request('http://localhost/api/support/log-export'))
    expect(res.status).toBe(401)
  })

  it('answers a text file with the three header lines and no lines this build does not have', async () => {
    const res = await logs.GET(
      new OwnerRequest('http://localhost/api/support/log-export?device=laptop'),
    )
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('text/plain')
    expect(res.headers.get('content-disposition')).toContain('attachment')
    const text = await res.text()
    const lines = text.split('\n')
    expect(lines[0]).toMatch(/^version: /)
    expect(lines[1]).toMatch(/^platform: /)
    expect(lines[2]).toBe('device: laptop')
    expect(lines).toHaveLength(3)
    expect(res.headers.get('x-log-lines')).toBe('0')
    expect(res.headers.get('x-log-filtered-lines')).toBe('0')
  })
})

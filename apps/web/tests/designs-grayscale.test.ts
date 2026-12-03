/**
 * Meaning that must survive without hue (MKT-401): the advisory, and the mark's non colour emphasis.
 *
 * The advisory is read off the tokens the design renders, which is after the contrast pass: a
 * status colour the pass had to move lands where the pass put it, and two statuses that end up at
 * the same lightness are exactly the pair a reader cannot tell apart without hue.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'designs-grayscale-')), 'db.sqlite')

const URL_BASE = 'http://localhost/api/designs'

function post(body: unknown): Request {
  return new Request(URL_BASE, {
    method: 'POST',
    headers: { ...ownerHeaders(), 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
}

type Overrides = Record<string, string>

async function grayscale(light: Overrides, dark: Overrides = {}, marks?: { highlight: string }) {
  const api = await import('@/server/handlers/designs/route')
  const { BUILTIN_DESIGNS } = await import('@learning-hub/core/design-systems')
  const doc = {
    ...BUILTIN_DESIGNS[0],
    id: 'grayscale-check',
    overrides: { light, dark },
    ...(marks ? { marks } : {}),
  }
  const res = await api.POST(post({ action: 'grayscale', doc }))
  expect(res.status).toBe(200)
  return res.json()
}

describe('status colours without hue', () => {
  it('names the pair that is too close once both are gray, and never blocks', async () => {
    const body = await grayscale({
      '--status-success-text': '#1f7a3d',
      '--status-warning-text': '#1f7a3d',
    })
    const advisory = body.light.advisories.find(
      (a: { pair: [string, string] }) =>
        a.pair.includes('--status-success-text') && a.pair.includes('--status-warning-text'),
    )
    expect(advisory).toBeTruthy()
    expect(advisory.blocking).toBe(false)
    expect(advisory.key).toBe('design.grayscale.closeStatus')
    expect(advisory.distance).toBeLessThan(0.05)
  })

  it('says nothing when the four status colours keep four different lightnesses', async () => {
    // Four values the contrast pass leaves where they are, spread across the range a text colour
    // can occupy on a light surface. Nothing here should be reported.
    const body = await grayscale({
      '--status-success-text': '#000000',
      '--status-warning-text': '#2b2b2b',
      '--status-info-text': '#6d6d6d',
      '--danger-text': '#4a4a4a',
    })
    expect(body.light.advisories).toEqual([])
  })

  it('reports the collision the contrast pass itself creates', async () => {
    // #8c8c8c and #d9d9d9 are far apart as authored, but on a light surface both have to come
    // down to clear 4.5:1, and they land within 0.01 of each other. That is the case a reader
    // loses: two statuses that are the same shade once hue is gone.
    const body = await grayscale({
      '--status-warning-text': '#8c8c8c',
      '--status-info-text': '#d9d9d9',
    })
    const advisory = body.light.advisories.find(
      (a: { pair: [string, string] }) =>
        a.pair.includes('--status-warning-text') && a.pair.includes('--status-info-text'),
    )
    expect(advisory).toBeTruthy()
    expect(advisory.blocking).toBe(false)
  })
})

describe('a mark that cannot rely on hue', () => {
  it('offers the non colour emphasis when the highlight is too close to the text', async () => {
    const body = await grayscale({ '--text-body': '#111111' }, {}, { highlight: '#101010' })
    expect(body.mark.present).toBe(true)
    expect(body.mark.fails).toBe(true)
    expect(body.mark.options).toEqual(['underline', 'weight'])
  })

  it('offers nothing extra when the highlight already stands off the text', async () => {
    const body = await grayscale({ '--text-body': '#111111' }, {}, { highlight: '#fde68a' })
    expect(body.mark.fails).toBe(false)
    expect(body.mark.options).toEqual([])
  })
})

describe('the toggle', () => {
  it('is available in the editor, joins the preflight, and blocks nothing', async () => {
    const body = await grayscale({})
    expect(body.toggle).toEqual({ available: true, inPreflight: true, blocking: false })
  })
})

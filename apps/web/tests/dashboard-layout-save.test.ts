import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { LayoutDoc } from '@learning-hub/core/layout-engine'
import { createOrOverwrite, isLayoutConflict } from '../src/lib/dashboard-layout'

/** Issue 2199: Customize on the shipped dashboard must open, and saving over the leftover
 * `dashboard-default` row must not fail on the server's "already exists". */
const doc = { v: 1, id: 'dashboard-default', name: 'Dashboard', items: [] } as unknown as LayoutDoc
const saved = { doc, updatedAt: '2026-12-05T00:00:00.000Z' }
const conflict = (message: string) => Object.assign(new Error(message), { status: 409 })

describe('createOrOverwrite', () => {
  it('creates when the id is free', async () => {
    const calls: Array<Record<string, unknown>> = []
    const out = await createOrOverwrite(
      doc,
      async (body) => {
        calls.push(body)
        return saved
      },
      async () => null,
    )
    expect(out).toBe(saved)
    expect(calls.map((c) => c.action)).toEqual(['create'])
  })

  it('saves over the existing row with its stamp when the create is refused with a 409', async () => {
    const calls: Array<Record<string, unknown>> = []
    const out = await createOrOverwrite(
      doc,
      async (body) => {
        calls.push(body)
        if (body.action === 'create') throw conflict('whatever wording the server uses')
        return saved
      },
      async (id) => (id === 'dashboard-default' ? { updatedAt: 'stamp-1' } : null),
    )
    expect(out).toBe(saved)
    expect(calls.map((c) => c.action)).toEqual(['create', 'save'])
    expect(calls[1]).toMatchObject({ id: 'dashboard-default', expectedUpdatedAt: 'stamp-1' })
  })

  it('rethrows a 409 that finds no row under the id (the layout cap), without saving', async () => {
    const calls: string[] = []
    const cap = conflict('Too many layouts (limit 20). Remove one first.')
    await expect(
      createOrOverwrite(
        doc,
        async (body) => {
          calls.push(String(body.action))
          throw cap
        },
        async () => null,
      ),
    ).rejects.toBe(cap)
    expect(calls).toEqual(['create'])
  })

  it('does not treat a non-409 failure as a conflict', async () => {
    const boom = Object.assign(new Error('already exists, says the prose'), { status: 500 })
    await expect(
      createOrOverwrite(
        doc,
        async () => {
          throw boom
        },
        async () => ({ updatedAt: 'x' }),
      ),
    ).rejects.toBe(boom)
    expect(isLayoutConflict(boom)).toBe(false)
    expect(isLayoutConflict(conflict('x'))).toBe(true)
    expect(isLayoutConflict(null)).toBe(false)
  })
})

describe('Customize on the shipped dashboard', () => {
  const page = readFileSync(join(__dirname, '..', 'app', 'page.tsx'), 'utf8')
  const hook = readFileSync(join(__dirname, '..', 'src', 'lib', 'dashboard-layout.ts'), 'utf8')

  it('the editor mounts on `customizing` alone, from a document that is never null', () => {
    expect(page).toContain('{customizing ? (')
    expect(page).not.toContain('customizing && layout.doc')
    expect(page).toContain('initial={layout.editable}')
    expect(hook).toContain('editable: LayoutDoc')
    expect(hook).toContain('layoutFromLegacyOrder(order, widgets)')
  })

  it('neither save nor reset matches the server prose any more', () => {
    expect(hook).not.toMatch(/already exists/i.source.replace(/\\/g, '') && /test\(err\.message\)/)
    expect(hook).toContain('createOrOverwrite(')
  })
})

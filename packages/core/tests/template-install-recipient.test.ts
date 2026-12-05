import { describe, expect, it } from 'vitest'
import {
  installFromRelease,
  loadInstalls,
  planInstall,
  serializeInstalls,
  type StoredInstall,
} from '../src/template-package'
import type { TemplateDocument } from '../src/template-doc'

const id = (c: string) => c.repeat(21)
const R = id('r')
const A = id('a')

const release = (templateId = 't-one'): TemplateDocument =>
  ({
    schema: 1,
    templateId,
    title: 'Template one',
    pages: [{ id: 'p', title: 'P', root: R }],
    nodes: {
      [R]: { id: R, kind: 'stack', children: [A] },
      [A]: { id: A, kind: 'text', props: { text: 'hi' }, lock: 'input' },
    },
    breakpoints: [{ id: 'base', label: 'b', condition: { type: 'none' } }],
  }) as unknown as TemplateDocument

const ask = (recipient: unknown, existing: { id: string; templateId: string }[] = []) =>
  planInstall({ copyId: 'copy-new', templateId: 't-one', recipient, existing })

describe('planInstall (VTB-440 rules 2, 3, 7)', () => {
  it('refuses a request with no recipient choice', () => {
    expect(ask(undefined)).toEqual({ ok: false, code: 'recipient-required' })
    expect(ask('install')).toEqual({ ok: false, code: 'recipient-required' })
  })

  it('refuses a level that is not one of the three', () => {
    expect(ask({ level: 'admin', licence: null })).toEqual({ ok: false, code: 'bad-level' })
    expect(ask({ licence: null })).toEqual({ ok: false, code: 'bad-level' })
  })

  it('never installs for a view-only recipient', () => {
    expect(ask({ level: 'view', licence: null })).toEqual({ ok: false, code: 'view-only' })
  })

  it('refuses a second copy of the same template and names the copy that exists', () => {
    const plan = ask({ level: 'install', licence: null }, [{ id: 'copy-old', templateId: 't-one' }])
    expect(plan).toEqual({ ok: false, code: 'duplicate', existingId: 'copy-old' })
  })

  it('allows a copy of a different template on the same device', () => {
    const plan = ask({ level: 'install', licence: null }, [{ id: 'other', templateId: 't-two' }])
    expect(plan.ok).toBe(true)
  })

  it('does not count the copy itself as a duplicate of its own update', () => {
    const plan = planInstall({
      copyId: 'copy-old',
      templateId: 't-one',
      recipient: { level: 'install', licence: null },
      existing: [{ id: 'copy-old', templateId: 't-one' }],
    })
    expect(plan.ok).toBe(true)
  })

  it('accepts a stated licence and trims its free text', () => {
    expect(ask({ level: 'remix', licence: { kind: 'custom', text: '  own terms  ' } })).toEqual({
      ok: true,
      level: 'remix',
      licence: { kind: 'custom', text: 'own terms' },
    })
  })

  it('accepts no stated licence as null', () => {
    expect(ask({ level: 'install', licence: null })).toEqual({
      ok: true,
      level: 'install',
      licence: null,
    })
  })

  it('refuses a custom licence with no text and a licence whose text is too long', () => {
    expect(ask({ level: 'install', licence: { kind: 'custom', text: '' } })).toEqual({
      ok: false,
      code: 'licence-invalid',
      licenceCode: 'text-required',
    })
    expect(
      ask({ level: 'install', licence: { kind: 'share-with-credit', text: 'x'.repeat(201) } }),
    ).toEqual({ ok: false, code: 'licence-invalid', licenceCode: 'text-too-long' })
  })
})

describe('recipient on a stored install', () => {
  const mk = (recipient?: unknown): StoredInstall => {
    const install = installFromRelease(release(), '1.0.0')
    return {
      id: 'copy-1',
      installedAt: 1,
      updates: [],
      install: recipient === undefined ? install : { ...install, recipient: recipient as never },
    }
  }

  it('keeps the level and licence the recipient saw', () => {
    const back = loadInstalls(
      serializeInstalls([
        mk({ level: 'install', licence: { kind: 'share-with-credit', text: '' } }),
      ]),
    )
    expect(back.installs[0].install.recipient).toEqual({
      level: 'install',
      licence: { kind: 'share-with-credit', text: '' },
    })
  })

  it('drops a stored recipient whose level or licence no longer passes the rules', () => {
    const badLevel = loadInstalls(serializeInstalls([mk({ level: 'owner', licence: null })]))
    expect(badLevel.installs[0].install.recipient).toBeUndefined()
    const badLicence = loadInstalls(
      serializeInstalls([mk({ level: 'view', licence: { kind: 'custom', text: '' } })]),
    )
    expect(badLicence.installs[0].install.recipient).toBeUndefined()
    expect(badLicence.installs).toHaveLength(1)
  })

  it('leaves copies without a recipient as they were (device sync)', () => {
    const back = loadInstalls(serializeInstalls([mk()]))
    expect(back.installs[0].install.recipient).toBeUndefined()
  })
})

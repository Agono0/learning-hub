import { describe, expect, it, vi } from 'vitest'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  InstallSheet,
  type InstallSheetStatus,
} from '../src/components/template-runtime/InstallSheet'
import type { Licence, RecipientLevel } from '@learning-hub/core/template-package'

// The UI kit index also loads navigation and icon packages that this test does not need, so the
// two primitives the sheet uses are replaced by plain elements that keep their props.
vi.mock('@/ui', async () => {
  const React = await import('react')
  return {
    Button: ({ children, ...rest }: Record<string, unknown>) =>
      React.createElement('button', rest, children as React.ReactNode),
    Callout: ({ children, tone }: { children: React.ReactNode; tone?: string }) =>
      React.createElement('div', { 'data-tone': tone }, children),
  }
})

const en = createTranslator('en').t
const ar = createTranslator('ar').t

const render = (
  props: {
    title?: string
    level?: RecipientLevel
    licence?: Licence | null
    status?: InstallSheetStatus
    existingId?: string | null
    onOpenExisting?: (id: string) => void
  },
  t: typeof en,
) =>
  renderToString(
    React.createElement(InstallSheet, {
      title: props.title ?? 'Template one',
      level: props.level ?? 'install',
      licence: props.licence ?? null,
      status: props.status,
      existingId: props.existingId,
      onOpenExisting: props.onOpenExisting,
      onConfirm: () => {},
      onCancel: () => {},
      t,
    }),
  )

describe('InstallSheet in English (VTB-440 rules 1 to 3, 7)', () => {
  it('shows what installing creates and an install button when ready', () => {
    const html = render({}, en)
    expect(html).toContain(en('template.install.sheetTitle'))
    expect(html).toContain('Template one')
    expect(html).toContain(en('template.recipient.install'))
    expect(html).toContain(en('template.install.creates'))
    expect(html).toContain(en('template.install.confirm'))
    expect(html).toContain('data-status="idle"')
    // A panel in the studio's page flow, not an overlay: it is named, and it does not claim the
    // page behind it is gone, because nothing traps focus or makes the page inert.
    expect(html).toContain('aria-labelledby=')
    expect(html).not.toContain('role="dialog"')
    expect(html).not.toContain('aria-modal')
    expect(html).not.toContain(en('template.install.saveFailed'))
  })

  it('never offers to install for a view-only recipient', () => {
    const html = render({ level: 'view' }, en)
    expect(html).toContain(en('template.recipient.view'))
    expect(html).toContain(en('template.install.viewOnly'))
    expect(html).not.toContain(`>${en('template.install.confirm')}</button>`)
    expect(html).toContain(en('template.install.close'))
  })

  it('disables the install button while saving', () => {
    const html = render({ status: 'saving' }, en)
    expect(html).toContain(en('template.install.saving'))
    expect(html).toContain('aria-busy="true"')
    expect(html).toContain('disabled')
  })

  it('names the copy already on this device when it is a duplicate', () => {
    const html = render(
      { status: 'duplicate', existingId: 'copy-one', onOpenExisting: () => {} },
      en,
    )
    expect(html).toContain(en('template.install.duplicate'))
    expect(html).toContain(en('template.install.openExisting'))
    expect(html).not.toContain(`>${en('template.install.confirm')}</button>`)
  })

  it('shows a save failure as an error without a stack or raw text', () => {
    const html = render({ status: 'error' }, en)
    expect(html).toContain(en('template.install.saveFailed'))
    expect(html).toContain('data-status="error"')
    expect(html).toContain(en('template.install.confirm'))
  })

  it('shows the stated licence with its note, or says there is none', () => {
    const withLicence = render(
      { licence: { kind: 'share-with-credit', text: 'Credit the author' } },
      en,
    )
    expect(withLicence).toContain(en('template.licence.share-with-credit'))
    expect(withLicence).toContain(en('template.licence.note'))
    expect(withLicence).toContain('Credit the author')
    const none = render({ licence: null }, en)
    expect(none).toContain(en('template.install.noLicence'))
    expect(none).not.toContain(en('template.licence.note'))
  })
})

describe('InstallSheet in Arabic with right-to-left text (VTB-440)', () => {
  it('keeps the title and the stated text in automatic direction', () => {
    const html = render(
      { title: 'قالب المراجعة', licence: { kind: 'custom', text: 'شروطي الخاصة' } },
      ar,
    )
    expect(html).toContain(ar('template.install.sheetTitle'))
    expect(html).toContain('قالب المراجعة')
    expect(html).toContain('شروطي الخاصة')
    expect(html).toContain(ar('template.licence.custom'))
    expect(html).toContain('dir="auto"')
    expect(html).toContain(ar('template.install.confirm'))
  })

  it('has Arabic strings for every state', () => {
    for (const key of [
      'template.install.saving',
      'template.install.viewOnly',
      'template.install.duplicate',
      'template.install.openExisting',
      'template.install.saveFailed',
      'template.install.close',
      'template.install.noLicence',
    ]) {
      expect(ar(key)).not.toBe(key)
      expect(ar(key)).not.toBe(en(key))
    }
    const busy = render({ status: 'saving' }, ar)
    expect(busy).toContain(ar('template.install.saving'))
  })

  it('escapes markup in the template title', () => {
    const html = render({ title: '<img src=x onerror=alert(1)>' }, ar)
    expect(html).not.toContain('<img src=x')
    expect(html).toContain('&lt;img')
  })
})

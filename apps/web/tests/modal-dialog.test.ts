/**
 * Spec 16.76 UIC-001: the shared modal's dialog contract.
 *
 * The component already implements the alertdialog rules - a backdrop click does not dismiss a
 * confirmation unless the caller opts in, and the close label is caller-supplied - but nothing
 * pinned them, so a change to the guard would have passed the suite. These tests pin what the
 * component does today, including the two behaviours a mutation would otherwise free.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Modal } from '@/ui/Modal'
import { backdropDismisses } from '@/lib/control-a11y'
import { createTranslator } from '@learning-hub/core/i18n/index'
const en = createTranslator('en').t

const render = (props: Record<string, unknown>) =>
  renderToStaticMarkup(
    React.createElement(Modal, {
      open: true,
      onClose: () => {},
      title: 'Delete deck',
      ...props,
    } as never),
  )

describe('modal dialog semantics', () => {
  it('is a modal dialog named by its title', () => {
    const html = render({})
    expect(html).toContain('role="dialog"')
    expect(html).toContain('aria-modal="true"')
    expect(html).toMatch(/aria-labelledby="[^"]+"/)
  })

  it('renders an alertdialog when asked', () => {
    expect(render({ role: 'alertdialog' })).toContain('role="alertdialog"')
  })

  it('describes itself only when there is a description', () => {
    expect(render({})).not.toContain('aria-describedby')
    expect(render({ description: en('l7.wmg.delete.warn') })).toContain('aria-describedby')
  })

  it('uses the caller close label, so it can be translated', () => {
    expect(render({ closeLabel: 'إغلاق' })).toContain('aria-label="إغلاق"')
    expect(render({})).toContain('aria-label="Close dialog"')
  })

  it('renders nothing while closed', () => {
    expect(render({ open: false })).toBe('')
  })
})

describe('backdrop dismissal', () => {
  it('never dismisses an alertdialog unless the caller opts in', () => {
    expect(backdropDismisses('alertdialog')).toBe(false)
    expect(backdropDismisses('alertdialog', undefined)).toBe(false)
    expect(backdropDismisses('alertdialog', true)).toBe(true)
  })

  it('dismisses a plain dialog, and honours an explicit refusal', () => {
    expect(backdropDismisses('dialog')).toBe(true)
    expect(backdropDismisses('dialog', false)).toBe(false)
  })
})

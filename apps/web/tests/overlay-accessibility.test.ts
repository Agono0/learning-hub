import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Sheet } from '../src/ui/Sheet'
import { Modal } from '../src/ui/Modal'
import { Menu } from '../src/ui/Menu'
import { lockOverlayScroll, ownFocusTrap } from '../src/lib/overlay-lifecycle'
describe('overlay ownership', () => {
  it('locks until the final owner releases and makes cleanup idempotent', () => {
    const doc = { body: { style: { overflow: 'clip' } } } as unknown as Document
    const outer = lockOverlayScroll(doc),
      inner = lockOverlayScroll(doc)
    expect(doc.body.style.overflow).toBe('hidden')
    outer()
    outer()
    expect(doc.body.style.overflow).toBe('hidden')
    inner()
    expect(doc.body.style.overflow).toBe('clip')
  })
  it('only the top trap owns focus and restores ownership after nested cleanup', () => {
    const doc = {} as Document
    const outer = ownFocusTrap(doc),
      inner = ownFocusTrap(doc)
    expect(outer.isTop()).toBe(false)
    expect(inner.isTop()).toBe(true)
    inner.release()
    inner.release()
    expect(outer.isTop()).toBe(true)
    outer.release()
    expect(outer.isTop()).toBe(false)
  })
})
describe('overlay markup contracts', () => {
  it('binds a ReactNode sheet title and keeps backdrop out of the tab sequence', () => {
    const html = renderToStaticMarkup(
      React.createElement(Sheet, {
        open: true,
        onClose() {},
        title: React.createElement('span', null, 'عنوان'),
        children: 'Body',
        closeLabel: 'إغلاق',
        dir: 'rtl',
      }),
    )
    expect(html).toContain('aria-labelledby=')
    expect(html).toContain('عنوان')
    expect(html).toContain('aria-label="إغلاق"')
    expect(html).toContain('dir="rtl"')
    expect(html).not.toContain('sheet-backdrop absolute inset-0 bg-black/50" type="button"')
  })
  it('keeps modal name and localized close label in RTL', () => {
    const html = renderToStaticMarkup(
      React.createElement(Modal, {
        open: true,
        onClose() {},
        title: 'عنوان',
        closeLabel: 'إغلاق',
        dir: 'rtl',
      }),
    )
    expect(html).toContain('aria-modal="true"')
    expect(html).toContain('aria-label="إغلاق"')
    expect(html).toContain('dir="rtl"')
  })
  it('starts with collapsed named menu trigger and no live item actions', () => {
    const html = renderToStaticMarkup(
      React.createElement(Menu, { label: 'Actions', items: [], children: 'Open' }),
    )
    expect(html).toContain('aria-haspopup="menu"')
    expect(html).toContain('aria-expanded="false"')
    expect(html).not.toContain('role="menuitem"')
  })
})

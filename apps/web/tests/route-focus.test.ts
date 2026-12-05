import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { shouldMoveRouteFocus } from '../src/lib/route-focus'
import { Button } from '../src/ui/Button'
import { IconButton } from '../src/ui/IconButton'

const WEB = join(__dirname, '..')
const read = (rel: string) => readFileSync(join(WEB, rel), 'utf8')

describe('route change focus (16.53 TRF-003)', () => {
  it('moves focus when nothing or a link or button holds it', () => {
    expect(shouldMoveRouteFocus({ tag: '', editable: false, inOverlay: false })).toBe(true)
    expect(shouldMoveRouteFocus({ tag: 'a', editable: false, inOverlay: false })).toBe(true)
    expect(shouldMoveRouteFocus({ tag: 'button', editable: false, inOverlay: false })).toBe(true)
  })

  it('leaves focus alone in text entry, editable content and open overlays', () => {
    for (const tag of ['input', 'textarea', 'select'])
      expect(shouldMoveRouteFocus({ tag, editable: false, inOverlay: false })).toBe(false)
    expect(shouldMoveRouteFocus({ tag: 'div', editable: true, inOverlay: false })).toBe(false)
    expect(shouldMoveRouteFocus({ tag: 'button', editable: false, inOverlay: true })).toBe(false)
  })

  it('the shell mounts the focus leaf and a second skip link with a start-edge position', () => {
    const shell = read('src/components/AppShell.tsx')
    expect(shell).toContain('<RouteFocus />')
    expect(shell).toContain("<SkipToNavigation label={t('shell.skipNav')} />")
    expect(shell).not.toContain('focus-visible:left-4')
    const skipNav = shell.indexOf('<SkipToNavigation')
    const sidebar = shell.indexOf('<Sidebar')
    expect(skipNav).toBeGreaterThan(-1)
    expect(sidebar).toBeGreaterThan(-1)
    expect(skipNav).toBeLessThan(sidebar)
    expect(read('src/components/SkipToNavigation.tsx')).toContain('focus-visible:start-4')
  })

  it('the skip to navigation label exists in English and Arabic', () => {
    expect(createTranslator('en').t('shell.skipNav')).toBe('Skip to navigation')
    expect(createTranslator('ar').t('shell.skipNav')).not.toBe('shell.skipNav')
  })
})

describe('loading buttons keep focus (16.80 CTL-001 rule 5)', () => {
  it('Button while loading is aria-disabled and busy, not disabled', () => {
    const html = renderToStaticMarkup(React.createElement(Button, { loading: true }, 'Save'))
    expect(html).toContain('aria-disabled="true"')
    expect(html).toContain('aria-busy="true"')
    expect(html).not.toMatch(/\sdisabled(=|\s|>)/)
  })

  it('a really disabled Button is still disabled and not marked busy', () => {
    const html = renderToStaticMarkup(React.createElement(Button, { disabled: true }, 'Save'))
    expect(html).toMatch(/\sdisabled(=|\s|>)/)
    expect(html).not.toContain('aria-busy')
  })

  it('IconButton while loading is aria-disabled and busy, not disabled', () => {
    const html = renderToStaticMarkup(
      React.createElement(IconButton, { label: 'Refresh', loading: true }, 'x'),
    )
    expect(html).toContain('aria-disabled="true"')
    expect(html).toContain('aria-busy="true"')
    expect(html).not.toMatch(/\sdisabled(=|\s|>)/)
  })

  it('a loading button ignores clicks', () => {
    const el = Button({ loading: true, onClick: () => undefined, children: 'Save' })
    let prevented = false
    ;(el.props as { onClick: (e: { preventDefault: () => void }) => void }).onClick({
      preventDefault: () => {
        prevented = true
      },
    })
    expect(prevented).toBe(true)
  })
})

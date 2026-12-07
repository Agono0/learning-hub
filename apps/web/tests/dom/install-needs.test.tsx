/**
 * VTB-420 / VTB-440: what the install sheet shows about a release's needs, the content mapping the
 * learner fills in, and the update-the-app state that takes the install button away.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n'
import { en as publishEn } from '@learning-hub/core/i18n/catalogs/lanes/l11d-template-publish'
import { ar as publishAr } from '@learning-hub/core/i18n/catalogs/lanes/l11d-template-publish.ar'
import { en as builderEn } from '@learning-hub/core/i18n/catalogs/lanes/l11-template-builder'
import { ar as builderAr } from '@learning-hub/core/i18n/catalogs/lanes/l11-template-builder.ar'
import type { ReleaseNeeds } from '@learning-hub/core/template-package'
import { InstallSheet } from '@/components/template-runtime/InstallSheet'
import { NeedsMapping } from '@/components/template-runtime/NeedsMapping'
import { W } from '../helpers/template-words'

const catalogs = {
  en: { ...builderEn, ...publishEn },
  ar: { ...builderAr, ...publishAr },
}
const tEn = createTranslator('en', catalogs).t
const tAr = createTranslator('ar', catalogs).t
const word = (key: string) => publishEn[key] ?? builderEn[key]!

const needs = (over: Partial<ReleaseNeeds> = {}): ReleaseNeeds => ({
  appVersion: '0.1.0',
  widgets: [],
  dataSources: [],
  capabilities: [],
  content: [{ kind: W.deck, ref: 'biology' }],
  ...over,
})
const decks = [
  { id: 'deck-1', name: 'My biology' },
  { id: 'deck-2', name: 'My history' },
]

afterEach(cleanup)

describe('NeedsMapping', () => {
  it('stores a chosen deck, a skip as null, and removes the entry when unset', () => {
    const onChange = vi.fn()
    const { rerender } = render(
      <NeedsMapping
        content={needs().content}
        decks={decks}
        mapping={{}}
        onChange={onChange}
        t={tEn}
      />,
    )
    const select = screen.getByRole('combobox')
    fireEvent.change(select, { target: { value: 'deck-2' } })
    expect(onChange).toHaveBeenLastCalledWith({ 'deck:biology': 'deck-2' })
    fireEvent.change(select, { target: { value: '' } })
    expect(onChange).toHaveBeenLastCalledWith({ 'deck:biology': null })
    rerender(
      <NeedsMapping
        content={needs().content}
        decks={decks}
        mapping={{ 'deck:biology': 'deck-1' }}
        onChange={onChange}
        t={tEn}
      />,
    )
    fireEvent.change(screen.getByRole('combobox'), { target: { value: '__unset' } })
    expect(onChange).toHaveBeenLastCalledWith({})
  })

  it('says so when the learner has no decks, and renders nothing for a template with no content', () => {
    const { container, rerender } = render(
      <NeedsMapping
        content={needs().content}
        decks={[]}
        mapping={{}}
        onChange={() => {}}
        t={tEn}
      />,
    )
    expect(screen.getByText(word('l11d.map.noDecks'))).toBeTruthy()
    rerender(<NeedsMapping content={[]} decks={[]} mapping={{}} onChange={() => {}} t={tEn} />)
    expect(container.textContent).toBe('')
  })

  it('prints its title in Arabic', () => {
    render(
      <NeedsMapping
        content={needs().content}
        decks={decks}
        mapping={{}}
        onChange={() => {}}
        t={tAr}
      />,
    )
    expect(screen.getByText(publishAr['l11d.map.title']!)).toBeTruthy()
  })
})

describe('InstallSheet needs', () => {
  const base = {
    title: 'Template one',
    level: 'install' as const,
    licence: null,
    onConfirm: vi.fn(),
    onCancel: vi.fn(),
    t: tEn,
  }

  it('offers the mapping and the install button for a release the app can draw', () => {
    render(
      <InstallSheet
        {...base}
        needs={needs()}
        decks={decks}
        mapping={{}}
        onMappingChange={() => {}}
      />,
    )
    expect(screen.getByTestId('needs-mapping')).toBeTruthy()
    expect(screen.getByRole('button', { name: word('template.install.confirm') })).toBeTruthy()
  })

  it('draws what is being applied before the install button (#2584)', () => {
    render(
      <InstallSheet
        {...base}
        needs={needs()}
        decks={decks}
        mapping={{}}
        onMappingChange={() => {}}
        preview={<div data-testid="install-preview">the template</div>}
      />,
    )
    const preview = screen.getByTestId('install-preview')
    const confirm = screen.getByRole('button', { name: word('template.install.confirm') })
    // The point of the preview is that it is read before the write, so it comes before the button
    // in the document and not merely somewhere inside the sheet.
    expect(preview.compareDocumentPosition(confirm) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('shows update-the-app and no install button when the release needs a newer app', () => {
    render(
      <InstallSheet
        {...base}
        needs={needs({ appVersion: '99.0.0' })}
        decks={decks}
        mapping={{}}
        onMappingChange={() => {}}
      />,
    )
    expect(screen.getByTestId('install-update-app')).toBeTruthy()
    expect(screen.queryByTestId('needs-mapping')).toBeNull()
    expect(screen.queryByRole('button', { name: word('template.install.confirm') })).toBeNull()
  })
})

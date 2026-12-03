import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { defaultRegistry } from '@learning-hub/core/blocks/index'
import { ADDABLE_KIND_ORDER, addableKinds } from '@/components/pages/blocks/addable-kinds'
import { BlockKindPicker } from '@/components/pages/designer/BlockKindPicker'

const render = (element: React.ReactElement) => renderToStaticMarkup(element)

describe('the kinds the row surface offers', () => {
  it('offers only kinds a textarea row can actually edit', () => {
    const kinds = addableKinds()
    expect(kinds.length).toBeGreaterThan(0)
    for (const kind of kinds) {
      // A row edits the block's own words, so a kind without words is not offered.
      expect(defaultRegistry.get(kind.type)?.holdsText).toBe(true)
    }
    // The structured designer blocks keep their content in props: offering them here would open a
    // row with nothing to type in.
    for (const type of ['counter', 'links', 'date', 'steps']) {
      expect(kinds.map((k) => k.type)).not.toContain(type)
    }
  })

  it('keeps the order a person expects and skips a kind the registry does not hold', () => {
    expect(addableKinds().map((k) => k.type)).toEqual(
      ADDABLE_KIND_ORDER.filter((type) => defaultRegistry.get(type)?.holdsText === true),
    )
    expect(addableKinds().map((k) => k.type)[0]).toBe('paragraph')
  })

  it('carries a label and words to search for each kind', () => {
    for (const kind of addableKinds()) {
      expect(kind.label.length).toBeGreaterThan(0)
      expect(kind.description.length).toBeGreaterThan(0)
    }
  })
})

describe('the kind picker', () => {
  it('lists every kind it is given', () => {
    const choices = addableKinds().slice(0, 3)
    const html = render(
      React.createElement(BlockKindPicker, { choices, onAdd: async () => undefined }),
    )
    for (const choice of choices) expect(html).toContain(choice.label)
  })

  it('draws nothing to add when it is given nothing', () => {
    const html = render(
      React.createElement(BlockKindPicker, { choices: [], onAdd: async () => undefined }),
    )
    expect(html).not.toContain('data-kind')
  })
})

import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { TextField } from '../../src/ui/Field'

const h = React.createElement

describe('field errors are announced', () => {
  it('a field error is a live alert tied to the input, a hint is not', () => {
    const html = renderToStaticMarkup(
      h(TextField, { label: 'Title', error: 'Title cannot be empty', hint: 'Pick a name' }),
    )
    expect(html).toMatch(/<p id="[^"]+-error" role="alert"[^>]*>Title cannot be empty<\/p>/)
    expect(html).toMatch(/<p id="[^"]+-hint"(?![^>]*role=)[^>]*>Pick a name<\/p>/)
    expect(html).toContain('aria-invalid="true"')
  })

  it('no error renders no alert element', () => {
    expect(renderToStaticMarkup(h(TextField, { label: 'Title' }))).not.toContain('role="alert"')
  })
})

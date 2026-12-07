/**
 * #2584 section 10: "a test asserting a template change is previewable before it is applied."
 *
 * A template decides the look of every page in the workspace, and the install sheet is the last
 * screen before that happens. The preview exists in the studio; nothing asserted it, so a later
 * change could have removed it with every suite still green. Two checks: the sheet draws the
 * preview it is handed above its own confirm button, and the studio hands it the release's own
 * document rather than a description of one.
 */
import { readFileSync } from 'node:fs'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { createStarter } from '@learning-hub/core/template-editor'
import { InstallSheet } from '../src/components/template-runtime/InstallSheet'
import { TemplateRender } from '../src/components/template-runtime/TemplateRender'

const en = createTranslator('en').t

describe('a template is previewable before it is applied (#2584)', () => {
  it('draws the preview it is given above the confirm button', () => {
    const doc = createStarter('review-dashboard', 'My week')
    const preview = React.createElement(TemplateRender, { doc, width: 390, t: en })
    const html = renderToString(
      React.createElement(InstallSheet, {
        title: 'My week',
        level: 'install',
        licence: null,
        preview,
        onConfirm: () => {},
        onCancel: () => {},
        t: en,
      }),
    )

    // The button's own text, not the word "Install" anywhere on the sheet: the sheet's copy
    // already says "Installing creates..." above the preview.
    const previewAt = html.indexOf('Cards due today')
    const confirmAt = html.indexOf('>' + en('template.install.confirm') + '<')

    expect(previewAt).toBeGreaterThan(-1)
    expect(confirmAt).toBeGreaterThan(-1)
    expect(previewAt).toBeLessThan(confirmAt)
  })

  it('previews the release document itself, not a description of it', () => {
    const source = readFileSync(
      new URL('../src/components/template-studio/TemplateStudio.tsx', import.meta.url),
      'utf8',
    )

    // The preview is built from the pending install's own release document, through the same
    // renderer the editor's canvas uses, so it cannot drift from what installing will produce.
    expect(source).toMatch(/const installPreview = pendingInstall \? \(/)
    expect(source).toMatch(/<TemplateRender\s*\n\s*doc=\{pendingInstall\.release\.doc\}/)
    expect(source).toMatch(/preview=\{installPreview\}/)
  })
})

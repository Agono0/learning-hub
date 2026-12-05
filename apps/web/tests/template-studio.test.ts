import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { createStarter } from '@learning-hub/core/template-editor'
import { parseTemplateDocument } from '@learning-hub/core/template-doc'
import TemplatesPage from '../app/templates/page'
import { StarterPicker } from '../src/components/template-studio/TemplateStudio'
import { TemplateEditor } from '../src/components/template-studio/TemplateEditor'
import { TemplateRender, cssToStyle } from '../src/components/template-runtime/TemplateRender'

const en = createTranslator('en').t
const ar = createTranslator('ar').t

describe('/templates page', () => {
  it('server-renders the header and a loading state before drafts are read', () => {
    const html = renderToString(React.createElement(TemplatesPage))
    expect(html).toContain('Template builder')
    expect(html).toContain('Loading your drafts')
  })
  it('offers every starter', () => {
    const html = renderToString(React.createElement(StarterPicker, { t: en, onPick: () => {} }))
    expect(html).toContain('Blank page')
    expect(html).toContain('Review dashboard')
  })
})

describe('TemplateRender', () => {
  it('draws the review dashboard with an empty state, not a zero', () => {
    const doc = createStarter('review-dashboard', 'My week')
    const html = renderToString(React.createElement(TemplateRender, { doc, width: 390, t: en }))
    expect(html).toContain('My week')
    expect(html).toContain('Cards due today')
    expect(html).toContain('Your due cards show here once this template is installed.')
    expect(html).not.toContain('>0<')
  })
  it('hides a node at the size it is hidden on and shows it elsewhere', () => {
    const base = createStarter('review-dashboard', 'T')
    const callout = Object.values(base.nodes).find((n) => n.kind === 'callout')!
    const doc = {
      ...base,
      nodes: { ...base.nodes, [callout.id]: { ...callout, hidden: { tablet: true } } },
    }
    const phone = renderToString(React.createElement(TemplateRender, { doc, width: 390, t: en }))
    const tablet = renderToString(React.createElement(TemplateRender, { doc, width: 820, t: en }))
    expect(phone).toContain('Ten calm minutes')
    expect(tablet).not.toContain('Ten calm minutes')
  })
  it('keeps Arabic text direction automatic and escapes markup', () => {
    const base = createStarter('review-dashboard', 'T')
    const text = Object.values(base.nodes).find((n) => n.kind === 'text')!
    const r = parseTemplateDocument({
      ...base,
      nodes: { ...base.nodes, [text.id]: { ...text, props: { text: 'مرحبا <script>x</script>' } } },
    })
    if (!r.ok) throw new Error('bad doc')
    const html = renderToString(
      React.createElement(TemplateRender, { doc: r.doc, width: 390, t: ar }),
    )
    expect(html).toContain('dir="auto"')
    expect(html).not.toContain('<script>')
    expect(html).toContain('&lt;script&gt;')
    expect(html).toContain('مرحبا')
  })
  it('turns kebab-case declarations into style keys and drops custom properties', () => {
    expect(cssToStyle({ 'padding-inline-start': '4px', gap: '2px', '--x': '1' })).toEqual({
      paddingInlineStart: '4px',
      gap: '2px',
    })
  })
})

describe('TemplateEditor', () => {
  it('renders structure, preview and settings with no problems on a starter', () => {
    const doc = createStarter('review-dashboard', 'Editor test')
    const html = renderToString(
      React.createElement(TemplateEditor, { doc, t: en, onChange: () => {}, onBack: () => {} }),
    )
    for (const s of [
      'Structure',
      'Preview',
      'Settings',
      'Undo',
      'Redo',
      'No problems found',
      'role="tree"',
    ])
      expect(html).toContain(s)
    expect(html).toContain('Select a widget to change its settings.')
  })
  it('offers three width presets, zoom, direction and preview mode (VTB-220)', () => {
    const doc = createStarter('review-dashboard', 'Presets')
    const html = renderToString(
      React.createElement(TemplateEditor, { doc, t: en, onChange: () => {}, onBack: () => {} }),
    )
    expect(html).toContain('Desktop')
    expect(html).toContain('Zoom')
    expect(html).toContain('value="125"')
    expect(html).toContain('value="200"')
    expect(html).toContain('Follow template')
    expect(html).toContain('Preview mode')
    expect(html).toContain('data-testid="template-canvas-zoom"')
    expect(html).toContain('data-testid="template-preview-direction"')
    // Editing chrome is on until preview mode is switched on.
    expect(html).toContain('data-preview="off"')
    expect(html).toContain('data-testid="template-canvas"')
  })
  it('keeps zoom out of the document so switching it never dirties the draft', () => {
    const doc = createStarter('blank', 'Zoom')
    const html = renderToString(
      React.createElement(TemplateEditor, { doc, t: en, onChange: () => {}, onBack: () => {} }),
    )
    expect(html).toContain('zoom:100%')
    // The document itself carries no view state.
    expect(doc.nodes && Object.keys(doc.nodes).length).toBeGreaterThan(0)
    expect(JSON.stringify(doc)).not.toContain('zoom')
  })
  it('maps each preview width to its breakpoint and edits the field there (VTB-220 rule 1)', async () => {
    const { activeBreakpointId } = await import('@learning-hub/core/template-runtime/visibility')
    const { DEVICE_PREVIEW_WIDTHS } = await import('@learning-hub/core/template-doc/breakpoints')
    const { createHistory, execute, readStyleField, setStyleField, STYLE_FIELDS } =
      await import('@learning-hub/core/template-editor')
    const doc = createStarter('review-dashboard', 'Widths')
    expect(activeBreakpointId(doc, DEVICE_PREVIEW_WIDTHS.phone)).toBe('base')
    expect(activeBreakpointId(doc, DEVICE_PREVIEW_WIDTHS.tablet)).toBe('tablet')
    expect(activeBreakpointId(doc, DEVICE_PREVIEW_WIDTHS.desktop)).toBe('desktop')

    // A style edit made while the desktop preset is showing lands on desktop only.
    const id = Object.values(doc.nodes).find((n) => n.kind === 'text')!.id
    const field = STYLE_FIELDS.find((f) => f.property === 'font-size')!
    const r = execute(createHistory(doc), setStyleField(doc, id, field, 30, 'desktop'))
    if (!r.ok) throw new Error('command failed')
    const next = r.state.doc
    const wide = readStyleField(next, id, 'font-size', DEVICE_PREVIEW_WIDTHS.desktop, 'desktop')
    const phone = readStyleField(next, id, 'font-size', DEVICE_PREVIEW_WIDTHS.phone, 'base')
    expect(wide.effective).not.toEqual(phone.effective)
    expect(wide.source).toBe('local')
  })
  it('puts a search box over the navigator and names the empty result', async () => {
    const doc = createStarter('review-dashboard', 'Search')
    const html = renderToString(
      React.createElement(TemplateEditor, { doc, t: en, onChange: () => {}, onBack: () => {} }),
    )
    expect(html).toContain('data-testid="nav-search"')
    expect(html).toContain('Search the page')
    // The tree still lists every row while the box is empty.
    expect(html).toContain('role="tree"')
    expect(html).toContain('Ten calm minutes')
    expect(html).not.toContain('Nothing on this page matches.')
  })
  it('renders in Arabic with the translated chrome', () => {
    const doc = createStarter('blank', 'اختبار')
    const html = renderToString(
      React.createElement(TemplateEditor, { doc, t: ar, onChange: () => {}, onBack: () => {} }),
    )
    expect(html).toContain('البنية')
    expect(html).toContain('المعاينة')
    expect(html).toContain('أضف عنصرًا لتراه هنا.')
  })
})

describe('StyleSection', () => {
  it('lists every style group with the translated source state', async () => {
    const { StyleSection } = await import('../src/components/template-studio/StyleSection')
    const doc = createStarter('review-dashboard', 'S')
    const id = Object.values(doc.nodes).find((n) => n.kind === 'text')!.id
    const html = renderToString(
      React.createElement(StyleSection, {
        doc,
        nodeId: id,
        width: 390,
        breakpointId: 'base',
        sizeLabel: 'Phone',
        run: () => false,
        t: en,
      }),
    )
    for (const s of [
      'Spacing',
      'Text',
      'Color',
      'Look',
      'Not set',
      'Editing for Phone',
      'Text size',
    ])
      expect(html).toContain(s)
  })
})

describe('StyleSection sources and effective style (VTB-241)', () => {
  it('lists the layers in merge order, marks the edit target and offers a token', async () => {
    const { StyleSection } = await import('../src/components/template-studio/StyleSection')
    const { applyPatch, setStyleField, STYLE_FIELDS } =
      await import('@learning-hub/core/template-editor')
    const base = createStarter('review-dashboard', 'S')
    const id = Object.values(base.nodes).find((n) => n.kind === 'text')!.id
    const field = STYLE_FIELDS.find((f) => f.property === 'font-size')!
    const doc = applyPatch(base, setStyleField(base, id, field, 22, 'base').patch).doc
    const html = renderToString(
      React.createElement(StyleSection, {
        doc,
        nodeId: id,
        width: 390,
        breakpointId: 'base',
        sizeLabel: 'Phone',
        run: () => false,
        t: en,
      }),
    )
    expect(html).toContain('data-testid="style-sources"')
    expect(html).toContain('Style sources')
    expect(html).toContain('editing here')
    expect(html).toContain('Token name')
    expect(html).toContain('Make token')
    expect(html).toContain('Show effective style')
  })
  it('names the winning token layer in the effective style view', async () => {
    const { StyleSection } = await import('../src/components/template-studio/StyleSection')
    const { applyPatch, setStyleField, tokenizeLocalLayer, STYLE_FIELDS } =
      await import('@learning-hub/core/template-editor')
    const base = createStarter('review-dashboard', 'S')
    const id = Object.values(base.nodes).find((n) => n.kind === 'text')!.id
    const field = STYLE_FIELDS.find((f) => f.property === 'font-size')!
    const withLocal = applyPatch(base, setStyleField(base, id, field, 22, 'base').patch).doc
    const doc = applyPatch(withLocal, tokenizeLocalLayer(withLocal, id, 'Body').patch).doc
    // The source chip shows the token name, and no layer is the edit target any more.
    const html = renderToString(
      React.createElement(StyleSection, {
        doc,
        nodeId: id,
        width: 390,
        breakpointId: 'base',
        sizeLabel: 'Phone',
        run: () => false,
        t: en,
      }),
    )
    expect(html).toContain('>Body<')
    // The token layer is now the layer an edit goes to, and the field reads as set there.
    expect(html).toContain('editing here')
    expect(html).toContain('Set here')
    expect(html).toContain('data-testid="style-source"')
  })
  it('offers a unit select on length fields and a token picker once a token exists', async () => {
    const { StyleSection } = await import('../src/components/template-studio/StyleSection')
    const { applyPatch, setStyleField, tokenizeLocalLayer, STYLE_FIELDS } =
      await import('@learning-hub/core/template-editor')
    const base = createStarter('review-dashboard', 'S')
    const id = Object.values(base.nodes).find((n) => n.kind === 'text')!.id
    const field = STYLE_FIELDS.find((f) => f.property === 'font-size')!
    const withLocal = applyPatch(base, setStyleField(base, id, field, 22, 'base').patch).doc
    const doc = applyPatch(withLocal, tokenizeLocalLayer(withLocal, id, 'Body').patch).doc
    const html = renderToString(
      React.createElement(StyleSection, {
        doc,
        nodeId: id,
        width: 390,
        breakpointId: 'base',
        sizeLabel: 'Phone',
        run: () => false,
        t: en,
      }),
    )
    expect(html).toContain('data-testid="style-unit"')
    expect(html).toContain('data-testid="style-token"')
    expect(html).toContain('Use token')
    expect(html).toContain('>Body<')
  })
  it('shows the token a field points at instead of a number', async () => {
    const { StyleSection } = await import('../src/components/template-studio/StyleSection')
    const { applyPatch, setStyleFieldValue, tokenizeLocalLayer, setStyleField, STYLE_FIELDS } =
      await import('@learning-hub/core/template-editor')
    const base = createStarter('review-dashboard', 'S')
    const id = Object.values(base.nodes).find((n) => n.kind === 'text')!.id
    const field = STYLE_FIELDS.find((f) => f.property === 'font-size')!
    const withLocal = applyPatch(base, setStyleField(base, id, field, 22, 'base').patch).doc
    const withToken = applyPatch(withLocal, tokenizeLocalLayer(withLocal, id, 'Body').patch).doc
    const doc = applyPatch(
      withToken,
      setStyleFieldValue(withToken, id, field, { type: 'token', ref: 'Body' }, 'base').patch,
    ).doc
    const html = renderToString(
      React.createElement(StyleSection, {
        doc,
        nodeId: id,
        width: 390,
        breakpointId: 'base',
        sizeLabel: 'Phone',
        run: () => false,
        t: en,
      }),
    )
    expect(html).toContain('Token: Body')
  })
  it('speaks Arabic in the source bar', async () => {
    const { StyleSection } = await import('../src/components/template-studio/StyleSection')
    const base = createStarter('blank', 'S')
    const id = base.pages[0].root
    const html = renderToString(
      React.createElement(StyleSection, {
        doc: base,
        nodeId: id,
        width: 390,
        breakpointId: 'base',
        sizeLabel: 'هاتف',
        run: () => false,
        t: ar,
      }),
    )
    expect(html).toContain('مصادر التنسيق')
    expect(html).toContain('إظهار التنسيق الفعلي')
  })
})

describe('ReleasePanel', () => {
  it('suggests 1.0.0 for a first release and lists the history in Arabic and English', async () => {
    const { ReleasePanel } = await import('../src/components/template-studio/ReleasePanel')
    const doc = createStarter('review-dashboard', 'R')
    for (const t of [en, ar]) {
      const html = renderToString(
        React.createElement(ReleasePanel, {
          doc,
          releases: [],
          onRelease: () => {},
          onClose: () => {},
          t,
        }),
      )
      expect(html).toContain('1.0.0')
      expect(html).toContain(t('template.release.first'))
      expect(html).toContain(t('template.release.none'))
    }
  })
  it('shows the level, the changes and the next version after an edit', async () => {
    const { ReleasePanel } = await import('../src/components/template-studio/ReleasePanel')
    const old = createStarter('review-dashboard', 'R')
    const text = Object.values(old.nodes).find((n) => n.kind === 'text')!
    const doc = {
      ...old,
      nodes: { ...old.nodes, [text.id]: { ...text, props: { text: 'changed' } } },
    }
    const html = renderToString(
      React.createElement(ReleasePanel, {
        doc,
        releases: [{ version: '1.2.0', createdAt: 1, hash: 'h', doc: old }],
        onRelease: () => {},
        onClose: () => {},
        t: en,
      }),
    )
    expect(html).toContain('1.2.1')
    expect(html).toContain('patch')
    expect(html).toContain('1 change since the last release')
    expect(html).toContain('Setting changed')
  })
})

describe('InstalledPanel', () => {
  it('shows an empty state, then an update with its level once a newer release exists', async () => {
    const { InstalledPanel, pendingRelease } =
      await import('../src/components/template-studio/InstalledPanel')
    const { installFromRelease } = await import('@learning-hub/core/template-package')
    const empty = renderToString(
      React.createElement(InstalledPanel, { installs: [], drafts: [], onChange: () => {}, t: en }),
    )
    expect(empty).toContain('Nothing installed yet')
    const v1 = createStarter('review-dashboard', 'I')
    const text = Object.values(v1.nodes).find((n) => n.kind === 'text')!
    const v2 = { ...v1, nodes: { ...v1.nodes, [text.id]: { ...text, props: { text: 'new' } } } }
    const install = {
      id: v1.templateId,
      installedAt: 1,
      install: installFromRelease(v1, '1.0.0'),
      updates: [],
    }
    const draft = {
      id: v1.templateId,
      updatedAt: 2,
      doc: v2,
      releases: [
        { version: '1.0.1', createdAt: 2, hash: 'h', doc: v2 },
        { version: '1.0.0', createdAt: 1, hash: 'h', doc: v1 },
      ],
    }
    expect(pendingRelease(install, [draft])?.version).toBe('1.0.1')
    const html = renderToString(
      React.createElement(InstalledPanel, {
        installs: [install],
        drafts: [draft],
        onChange: () => {},
        t: ar,
      }),
    )
    expect(html).toContain(ar('template.install.available', { version: '1.0.1' }))
    expect(html).toContain(ar('template.install.review'))
    const upToDate = renderToString(
      React.createElement(InstalledPanel, {
        installs: [install],
        drafts: [{ ...draft, releases: [draft.releases[1]] }],
        onChange: () => {},
        t: en,
      }),
    )
    expect(upToDate).toContain('Up to date')
  })
})

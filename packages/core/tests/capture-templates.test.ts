/** Capture templates: apply, variables, preview, gallery, file, schema, blocks, defaults (17.04). */
import { describe, expect, it } from 'vitest'
import {
  applyTemplate,
  itemSurvivesTemplateRemoval,
  preselectedTemplate,
  templateBlockers,
  templatesForDestination,
  type CaptureTemplate,
} from '../src/capture/template-apply'
import {
  TEMPLATE_VARIABLES,
  isKnownVariable,
  missingFieldNote,
  renderTemplate,
  unknownVariables,
} from '../src/capture/template-vars'
import {
  PREVIEW_CHAR_LIMIT,
  SAMPLE_VALUES,
  previewBody,
  previewDebounce,
  previewDirection,
} from '../src/capture/template-preview'
import {
  galleryChangeReachesInstalled,
  installTemplate,
  refuseInstall,
  removeTemplate,
  updateAvailable,
  type GalleryEntry,
} from '../src/capture/template-gallery'
import {
  TEMPLATE_FILE_MAX_BYTES,
  TEMPLATE_FILE_VERSION,
  exportTemplate,
  fileTooLarge,
  importTemplate,
  nameCollision,
  renamedCopy,
  type TemplateFile,
} from '../src/capture/template-file'
import {
  applyBlocked,
  keepPreviousVersion,
  markedWithin,
  oneClickFix,
  schemaBreakage,
} from '../src/capture/template-schema'
import {
  blockModeDefault,
  chooseLiveBlock,
  existingItemsUnchanged,
  exportSnapshot,
  failedLiveBlock,
  liveBlock,
} from '../src/capture/template-blocks'
import {
  applyDefaults,
  bulkApplyPlan,
  defaultImpact,
  defaultsOnUpdate,
  orphanDefault,
} from '../src/capture/template-defaults'

const lecture: CaptureTemplate = {
  id: 't1',
  name: 'Lecture note',
  destinations: ['inbox', 'deck'],
  fields: [{ name: 'title', value: '{{title}}' }],
  requiredProperties: ['title'],
}

describe('a template fills gaps and never overwrites (TPL-001)', () => {
  it('offers only the templates the destination supports', () => {
    expect(templatesForDestination([lecture], 'inbox')).toHaveLength(1)
    expect(templatesForDestination([lecture], 'course')).toHaveLength(0)
  })

  it('fills an empty field and keeps a typed one', () => {
    const applied = applyTemplate([{ name: 'title', value: 'mine' }], lecture)
    expect(applied.filled).toEqual([])
    expect(applied.fields[0]?.value).toBe('mine')
    const filled = applyTemplate([], lecture)
    expect(filled.filled).toEqual(['title'])
  })

  it('blocks the save on a required property with no value', () => {
    expect(templateBlockers(lecture, {})).toEqual({ blocked: true, missing: ['title'] })
    expect(templateBlockers(lecture, { title: 'x' }).blocked).toBe(false)
  })

  it('preselects the last template and keeps an item after the template is removed', () => {
    expect(preselectedTemplate({ inbox: 't1' }, 'inbox')).toBe('t1')
    expect(preselectedTemplate({}, 'inbox')).toBeNull()
    expect(itemSurvivesTemplateRemoval({ templateId: 't1', fields: [] })).toEqual({
      keepsFields: true,
      keepsName: true,
      templateId: 't1',
    })
  })
})

describe('the variable list is closed (TPL-002)', () => {
  it('renders a known variable and leaves an unknown one visible', () => {
    expect(isKnownVariable('title')).toBe(true)
    expect(isKnownVariable('nope')).toBe(false)
    const rendered = renderTemplate('{{title}} / {{nope}}', { title: 'Chapter 3' })
    expect(rendered.text).toBe('Chapter 3 / {{nope}}')
    expect(rendered.unknown).toEqual(['nope'])
  })

  it('records a missing value instead of failing silently', () => {
    const rendered = renderTemplate('{{title}} {{date}}', { title: 'x' })
    expect(rendered.missing).toEqual(['date'])
    expect(missingFieldNote(rendered.missing).fields).toEqual(['date'])
  })

  it('points at an unknown variable by its position', () => {
    const found = unknownVariables('abc {{nope}}')
    expect(found).toEqual([{ name: 'nope', index: 4 }])
    expect(TEMPLATE_VARIABLES.length).toBe(8)
  })
})

describe('the preview is stable and debounced (TPL-006)', () => {
  it('uses fixed samples, so the same body previews the same way', () => {
    expect(previewBody('{{title}} on {{date}}')).toEqual({
      text: `${SAMPLE_VALUES.title} on ${SAMPLE_VALUES.date}`,
      cut: false,
      note: null,
    })
    const cut = previewBody('x'.repeat(PREVIEW_CHAR_LIMIT + 10))
    expect(cut.cut).toBe(true)
    expect(cut.note).toBe('capture.template.previewCut')
  })

  it('rebuilds at most every 200 ms', () => {
    expect(previewDebounce(0, 50)).toEqual({ render: false, waitMs: 150 })
    expect(previewDebounce(0, 250).render).toBe(true)
  })

  it('follows the interface direction unless the content direction is chosen', () => {
    expect(previewDirection('rtl', null)).toEqual({ direction: 'rtl', overridden: false })
    expect(previewDirection('rtl', 'ltr')).toEqual({ direction: 'ltr', overridden: true })
  })
})

describe('the gallery makes a copy (TPL-005)', () => {
  const entry: GalleryEntry = {
    id: 'g1',
    name: 'Lecture note',
    version: '1.0.0',
    body: '# {{title}}',
    variables: ['title'],
    paidDependency: null,
  }

  it('installs a copy with its source and version', () => {
    const installed = installTemplate(entry, 'gallery', 1000)
    expect(installed.copy).toBe(true)
    expect(installed.liveLink).toBe(false)
    expect(installed.template.version).toBe('1.0.0')
  })

  it('offers an update only when the version moved', () => {
    const installed = installTemplate(entry, 'gallery', 1000).template
    expect(updateAvailable(installed, entry).offered).toBe(false)
    const moved = { ...entry, version: '1.1.0', body: '# {{title}}!' }
    expect(updateAvailable(installed, moved)).toEqual({ offered: true, bodyChanged: true })
    expect(galleryChangeReachesInstalled(false)).toBe(false)
  })

  it('refuses a paid dependency and an unknown variable, and removing keeps items', () => {
    expect(refuseInstall({ ...entry, paidDependency: 'Pro' }, ['title']).reason).toBe(
      'capture.template.paidDependency',
    )
    expect(refuseInstall({ ...entry, variables: ['nope'] }, ['title']).reason).toBe(
      'capture.template.unknownVariable',
    )
    expect(refuseInstall(entry, ['title']).refused).toBe(false)
    expect(removeTemplate()).toEqual({ removesTemplate: true, removesItems: false })
  })
})

describe('a template travels as a file (TPL-008)', () => {
  const file: TemplateFile = {
    version: TEMPLATE_FILE_VERSION,
    schemaName: 'capture',
    name: 'Lecture note',
    body: '# {{title}}',
    properties: ['title', 'writer'],
    variables: ['title'],
  }

  it('names its schema and carries nothing about the person', () => {
    const exported = exportTemplate(
      { name: 'Lecture note', body: '# {{title}}', properties: ['title'], variables: ['title'] },
      'capture',
    )
    expect(exported.includesUserData).toBe(false)
    expect(exported.file.schemaName).toBe('capture')
    expect(JSON.stringify(exported.file)).not.toContain('@')
  })

  it('refuses a file over 1 MB', () => {
    expect(fileTooLarge(TEMPLATE_FILE_MAX_BYTES)).toEqual({
      refused: false,
      limitBytes: TEMPLATE_FILE_MAX_BYTES,
    })
    expect(fileTooLarge(TEMPLATE_FILE_MAX_BYTES + 1).refused).toBe(true)
  })

  it('reports the properties it could not map instead of dropping them', () => {
    const result = importTemplate(file, { schemaName: 'capture', properties: ['title'] })
    expect(result.accepted).toBe(true)
    expect(result.schemaMatches).toBe(true)
    expect(result.mapped).toEqual([{ from: 'title', to: 'title' }])
    expect(result.unmapped).toEqual(['writer'])
  })

  it('never overwrites a name, and offers a free one', () => {
    expect(nameCollision(file, ['Lecture note'])).toEqual({
      collision: true,
      choices: ['rename', 'replace'],
      written: false,
    })
    expect(renamedCopy('Lecture note', ['Lecture note', 'Lecture note (2)'])).toBe(
      'Lecture note (3)',
    )
  })
})

describe('a template that no longer matches its schema (TPL-007)', () => {
  const schema = { properties: ['title', 'author'], renames: { writer: 'author' } }

  it('remaps a rename and names what is missing', () => {
    expect(schemaBreakage(['title', 'writer', 'pages'], schema)).toEqual({
      missing: ['pages'],
      remapped: [{ from: 'writer', to: 'author' }],
    })
  })

  it('blocks rather than applying in part, and fixes in one click', () => {
    const blocked = applyBlocked({ missing: ['pages'] })
    expect(blocked.blocked).toBe(true)
    expect(blocked.template).toBe('capture.template.schemaBroken')
    const fixed = oneClickFix('# {{title}}\n\n{{pages}}\n\ntext', 'pages')
    expect(fixed.body).not.toContain('{{pages}}')
    expect(fixed.body.startsWith('# {{title}}')).toBe(true)
    expect(fixed.keptPrevious).toBe(true)
  })

  it('keeps the previous version for thirty days and marks within a second', () => {
    const day = 24 * 60 * 60 * 1000
    expect(keepPreviousVersion(0, 29 * day).kept).toBe(true)
    expect(keepPreviousVersion(0, 31 * day).kept).toBe(false)
    expect(markedWithin(1000)).toBe(true)
    expect(markedWithin(1001)).toBe(false)
  })
})

describe('dynamic blocks (TPL-004)', () => {
  it('expands once unless the person chose live, and labels it', () => {
    expect(blockModeDefault()).toBe('expand-once')
    expect(chooseLiveBlock(false)).toEqual({ mode: 'expand-once', labelled: false })
    expect(chooseLiveBlock(true)).toEqual({ mode: 'live', labelled: true })
  })

  it('stores the query and never the results', () => {
    const created = liveBlock('open tasks')
    expect(created.storesQuery).toBe(true)
    expect(created.storesResults).toBe(false)
    expect(created.block.lastResult).toBeNull()
  })

  it('shows a stale last result, and exports a snapshot', () => {
    expect(failedLiveBlock({ query: 'q', mode: 'live', lastResult: null }).template).toBe(
      'capture.template.blockFailed',
    )
    const withResult = failedLiveBlock({ query: 'q', mode: 'live', lastResult: '3 open' })
    expect(withResult).toEqual({
      shows: '3 open',
      stale: true,
      template: 'capture.template.blockStale',
    })
    expect(exportSnapshot({ query: 'q', mode: 'live', lastResult: '3 open' })).toEqual({
      text: '3 open',
      note: 'capture.template.blockSnapshot',
    })
    expect(existingItemsUnchanged()).toEqual({ changed: false })
  })
})

describe('defaults apply at creation only (TPL-003)', () => {
  const defaults = [{ property: 'topic', value: 'Biology' }]

  it('fills an empty value and leaves a set one alone', () => {
    expect(applyDefaults({}, defaults)).toEqual({
      values: { topic: 'Biology' },
      applied: ['topic'],
    })
    expect(applyDefaults({ topic: 'History' }, defaults).applied).toEqual([])
    expect(defaultsOnUpdate()).toBe(false)
  })

  it('says how many future rows change and never counts existing ones', () => {
    expect(defaultImpact('topic', 40)).toEqual({
      property: 'topic',
      affects: 'future-rows',
      futureRowsPerWeek: 40,
      existingRows: 0,
    })
  })

  it('previews a bulk apply with a count', () => {
    const plan = bulkApplyPlan(
      [
        { id: 'r1', values: {} },
        { id: 'r2', values: { topic: 'History' } },
      ],
      defaults,
    )
    expect(plan.count).toBe(1)
    expect(plan.preview[0]).toEqual({ id: 'r1', property: 'topic', from: '', to: 'Biology' })
  })

  it('clears a default pointing at a deleted option', () => {
    expect(orphanDefault({ property: 'topic', value: 'Biology' }, ['History'])).toEqual({
      cleared: true,
      warning: 'capture.template.orphanDefault',
      value: '',
    })
    expect(orphanDefault({ property: 'topic', value: 'History' }, ['History']).cleared).toBe(false)
  })
})

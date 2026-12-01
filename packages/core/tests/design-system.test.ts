/** @file packages/core/tests/design-system.test.ts — what a component has to document (MNT-001). */
import { describe, expect, it } from 'vitest'
import {
  DOC_SECTIONS,
  docProblems,
  docTemplate,
  enforcedRules,
  hasOwner,
  rtlExampleIsReal,
  type ComponentDoc,
} from '../src/maint/design-system'

const full: ComponentDoc = {
  component: 'Toggle',
  version: '1.2.0',
  sections: {
    purpose: 'A binary setting.',
    anatomy: 'A switch and a label.',
    keyboard: '- Space toggles\n- Tab reaches it',
    'screen-reader': 'Announces "Notifications: On".',
    states: 'On, off, disabled, busy.',
    rtl: 'Rendered right to left the switch sits on the right and the label to its left, mirrored.',
    examples: 'A settings row.',
    'version-notes': '1.2.0 added the busy state.',
    owner: 'Ahmed',
  },
}

describe('docProblems', () => {
  it('passes a complete document', () => {
    expect(docProblems(full)).toEqual([])
  })

  it('names every missing section', () => {
    const thin: ComponentDoc = { component: 'Toggle', version: '1.0.0', sections: { purpose: 'x' } }
    const problems = docProblems(thin)
    expect(problems).toContain('rtl')
    expect(problems).toContain('owner')
    expect(problems.length).toBe(DOC_SECTIONS.length - 1)
  })
})

describe('hasOwner', () => {
  it('needs a name', () => {
    expect(hasOwner(full)).toBe(true)
    expect(hasOwner({ ...full, sections: { ...full.sections, owner: '  ' } })).toBe(false)
  })
})

describe('rtlExampleIsReal', () => {
  it('is not satisfied by the word rtl alone', () => {
    expect(rtlExampleIsReal(full)).toBe(true)
    expect(rtlExampleIsReal({ ...full, sections: { ...full.sections, rtl: 'rtl' } })).toBe(false)
  })
})

describe('enforcedRules', () => {
  it('reads the keyboard rules out of the document', () => {
    expect(enforcedRules(full)).toEqual(['Space toggles', 'Tab reaches it'])
  })
})

describe('docTemplate', () => {
  it('starts a document with every section', () => {
    const template = docTemplate('Slider')
    expect(template).toContain('# Slider')
    for (const section of DOC_SECTIONS) expect(template).toContain(`## ${section}`)
  })
})

/**
 * The downgrade surface (spec 11 PRM-102 rules 3 and 5): the words it shows, in both locales.
 *
 * The component itself is a thin shell over `decideAccessChange`; what can be got wrong is the
 * sentence, and that a person is told their role changed *to* something rather than just that
 * something changed.
 */
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n'
import { decideAccessChange } from '@learning-hub/core/permissions/downgrade'
import { downgradeCopy, roleLabelKey } from '@/components/permissions/AccessDowngradeNotice'

const editor = { role: 'editor', level: 'edit' as const }
const viewer = { role: 'viewer', level: 'view' as const }
const en = createTranslator('en').t
const ar = createTranslator('ar').t

describe('the role words', () => {
  it('names every built-in role, and nothing it cannot name', () => {
    for (const role of ['owner', 'admin', 'editor', 'commenter', 'viewer']) {
      expect(roleLabelKey(role)).toBe(`l11.access.role.${role}`)
    }
    // A custom role is an id with no name in any catalog, so it is shown as it is.
    expect(roleLabelKey('role-01M8ABC')).toBeNull()
  })

  it('translates the role in both locales, so the sentence is never half English', () => {
    expect(en('l11.access.role.viewer')).toBe('viewer')
    expect(ar('l11.access.role.viewer')).toBe('قارئ')
    expect(ar('l11.access.role.viewer')).not.toBe(en('l11.access.role.viewer'))
  })
})

describe('the sentence a downgrade shows', () => {
  it('names the new role and says the page is read-only', () => {
    const change = decideAccessChange({ before: editor, after: viewer, editing: true })
    expect(downgradeCopy(change, en)).toEqual({
      title: 'Your role changed to viewer',
      body: 'This page is read-only now',
      tone: 'warning',
    })
  })

  it('reads as one sentence in Arabic, with the role in Arabic', () => {
    const change = decideAccessChange({ before: editor, after: viewer, editing: false })
    const copy = downgradeCopy(change, ar)
    expect(copy?.title).toContain('قارئ')
    expect(copy?.title).not.toContain('{role}')
  })

  it('shows a custom role id rather than an empty word', () => {
    const change = decideAccessChange({
      before: { role: 'editor', level: 'edit' },
      after: { role: 'role-01M8ABC', level: 'view' },
      editing: false,
    })
    expect(downgradeCopy(change, en)?.title).toBe('Your role changed to role-01M8ABC')
  })
})

describe('the sentence a removal shows', () => {
  it('does not name a role, because there is none left', () => {
    const change = decideAccessChange({ before: editor, after: null, editing: true })
    expect(downgradeCopy(change, en)).toEqual({
      title: 'You no longer have access to this workspace',
      body: 'This page is read-only now',
      tone: 'danger',
    })
  })
})

describe('when there is nothing to show', () => {
  it('says nothing for a first read, an upgrade, or the same level renamed', () => {
    expect(
      downgradeCopy(decideAccessChange({ before: null, after: viewer, editing: true }), en),
    ).toBeNull()
    expect(
      downgradeCopy(decideAccessChange({ before: viewer, after: editor, editing: true }), en),
    ).toBeNull()
    expect(
      downgradeCopy(
        decideAccessChange({
          before: { role: 'editor', level: 'edit' },
          after: { role: 'role-x', level: 'edit' },
          editing: true,
        }),
        en,
      ),
    ).toBeNull()
  })
})

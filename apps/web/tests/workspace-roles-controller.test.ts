/**
 * The custom roles screen's rules: a role is a base with capabilities removed, never added
 * (ADX-002 rule 2), the checklist comes from the catalog (rule 3), and the form says why it
 * cannot save before the request does.
 */
import { describe, expect, it } from 'vitest'
import {
  ROLE_CHOICES,
  availableGroups,
  baseCapabilities,
  builtinSummary,
  capabilityLabel,
  checklistFor,
  countCapabilities,
  draftProblem,
  effectiveCapabilities,
  initialDraft,
  removedFromBase,
  toggleCapability,
  withBaseRole,
} from '@/lib/workspace-roles-controller'

describe('draft', () => {
  it('starts as a copy of its base role', () => {
    const draft = initialDraft('editor')
    expect(draft.baseRole).toBe('editor')
    expect(draft.capabilities.sort()).toEqual(baseCapabilities('editor').sort())
    expect(draft.name).toBe('')
  })

  it('removes a capability but never adds one outside the base', () => {
    let draft = initialDraft('editor')
    draft = toggleCapability(draft, 'content.edit')
    expect(draft.capabilities).not.toContain('content.edit')
    draft = toggleCapability(draft, 'danger.delete-workspace')
    expect(draft.capabilities).not.toContain('danger.delete-workspace')
  })

  it('puts a removed capability back when toggled again', () => {
    let draft = initialDraft('commenter')
    draft = toggleCapability(draft, 'content.comment')
    expect(draft.capabilities).not.toContain('content.comment')
    draft = toggleCapability(draft, 'content.comment')
    expect(draft.capabilities).toContain('content.comment')
  })

  it('drops what a new base cannot hold when the base changes', () => {
    const editor = initialDraft('editor')
    const viewer = withBaseRole(editor, 'viewer')
    expect(viewer.baseRole).toBe('viewer')
    // The viewer base holds three: `reading.read` joined `content.read` when the catalog learned the
    // reader family's capability, and `vault.read` stays on the base because reading a vault the
    // workspace shares is the same reach as reading its content. `vault.write` and `session.manage`
    // do not: a reader who may not edit the workspace's content may not write its secrets, and the
    // session routes gate every focus-session record in the workspace with no owner predicate
    // (see packages/core/src/workspace/capabilities.ts).
    expect(viewer.capabilities).toEqual(['content.read', 'reading.read', 'vault.read'])
  })
})

describe('checklist', () => {
  it('covers the catalog and marks what the base allows', () => {
    const groups = checklistFor('viewer')
    const items = groups.flatMap((g) => g.items)
    expect(items.length).toBeGreaterThan(10)
    expect(items.find((i) => i.id === 'content.read')).toMatchObject({
      granted: true,
      available: true,
    })
    expect(items.find((i) => i.id === 'danger.delete-workspace')).toMatchObject({
      granted: false,
      available: false,
    })
  })

  it('offers nothing that has no label to read (#2736)', () => {
    // The five ids the catalog learned from routes that already asked for them, and that no role but
    // owner and admin holds, carry no label: no person is asked to grant `anki.sync`, so the screen
    // does not offer it. The rule is the label, not a list of ids to exclude, which is what keeps a
    // future capability off this screen until someone writes the words for it. `tutor.practice` left
    // this list when `editor` was given it (#6794): a role that holds a power the screen cannot show
    // is a power no admin can subtract.
    const listed = checklistFor('owner')
      .flatMap((g) => g.items)
      .map((i) => i.id)
    for (const id of [
      'anki.sync',
      'cognitive.metacognition',
      'devices.pair',
      'journal.privacy',
      'platform.intake',
    ]) {
      expect(listed).not.toContain(id)
    }
    expect(listed).toContain('tutor.practice')
    // And every row that IS offered has words on it.
    for (const group of checklistFor('owner'))
      for (const item of group.items) expect(item.label.length).toBeGreaterThan(0)
  })

  it('still holds those ids in the owner set, so nothing they gate changes (#2736)', () => {
    const owner = baseCapabilities('owner')
    expect(owner).toContain('anki.sync')
    expect(owner).toContain('devices.pair')
    expect(owner).toContain('tutor.practice')
  })

  it('hides areas a narrow role cannot reach at all', () => {
    const areas = availableGroups('viewer').map((g) => g.area)
    expect(areas).toEqual(['content'])
    expect(availableGroups('owner').length).toBeGreaterThan(1)
  })
})

describe('validation before the request', () => {
  const names = ['Copy editors']

  it('asks for a name', () => {
    expect(draftProblem({ ...initialDraft('editor'), name: '  ' }, names)).toBe('roles.error.name')
  })

  it('refuses a built-in name', () => {
    expect(draftProblem({ ...initialDraft('editor'), name: 'Admin' }, names)).toBe(
      'roles.error.builtin',
    )
  })

  it('refuses a name already used, ignoring case', () => {
    expect(draftProblem({ ...initialDraft('editor'), name: 'copy editors' }, names)).toBe(
      'roles.error.duplicate',
    )
  })

  it('refuses a role with nothing left', () => {
    expect(draftProblem({ name: 'Empty', baseRole: 'editor', capabilities: [] }, names)).toBe(
      'roles.error.none',
    )
  })

  it('accepts a named role with at least one capability', () => {
    expect(draftProblem({ ...initialDraft('editor'), name: 'Writers' }, names)).toBeNull()
  })
})

describe('stored roles', () => {
  it('says what a role removes from its base', () => {
    const removed = removedFromBase({ baseRole: 'editor', capabilities: ['content.read'] })
    expect(removed.map((r) => r.id)).toContain('content.edit')
    expect(removed.map((r) => r.id)).not.toContain('content.read')
  })

  it('narrows a stored set by the current base, so a removed capability grants nothing', () => {
    const role = { baseRole: 'viewer', capabilities: ['content.read', 'content.edit'] }
    expect(effectiveCapabilities(role)).toEqual(['content.read'])
    // One granted of the three the viewer base holds: `content.edit` is dropped because the base
    // does not hold it, and `reading.read` and `vault.read` are not in the stored list either, so
    // they grant nothing.
    expect(countCapabilities(role)).toEqual({ granted: 1, base: 3 })
  })

  it('ignores a role whose base is not a built-in any more', () => {
    expect(effectiveCapabilities({ baseRole: 'ghost', capabilities: ['content.read'] })).toEqual([])
  })
})

describe('built-in cards', () => {
  it('describes each built-in role from the catalog', () => {
    expect(ROLE_CHOICES).toHaveLength(5)
    const admin = builtinSummary('admin')
    expect(admin.count).toBe(admin.labels.length)
    expect(admin.labels).toContain(capabilityLabel('content.read'))
    expect(builtinSummary('owner').count).toBeGreaterThan(builtinSummary('viewer').count)
  })
})

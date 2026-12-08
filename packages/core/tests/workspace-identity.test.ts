import { describe, expect, it } from 'vitest'
import * as captureIdentity from '../src/workspace/identity'
import {
  NAME_VERSUS_SLUG_NOTE,
  WORKSPACE_ICON_FORMATS,
  WORKSPACE_ICON_MAX_BYTES,
  WORKSPACE_NAME_MAX,
  generatedMark,
  removeIcon,
  renameReach,
  renameWorkspace,
  showsOnRespondentPages,
  uploadIcon,
  type WorkspaceIdentity,
} from '../src/workspaces/identity'

const current: WorkspaceIdentity = { name: 'Atlas', slug: 'atlas-study', iconUrl: null }

describe('display name (WIC-001)', () => {
  it('accepts any script and trims and collapses spaces', () => {
    expect(captureIdentity.captureCheckDisplayName('  مساحة   العمل ')).toEqual({
      ok: true,
      name: 'مساحة العمل',
    })
    expect(captureIdentity.captureCheckDisplayName('研究チーム')).toEqual({
      ok: true,
      name: '研究チーム',
    })
  })
  it('refuses empty, control, forced-direction and over-long names', () => {
    expect(captureIdentity.captureCheckDisplayName('   ').ok).toBe(false)
    expect(captureIdentity.captureCheckDisplayName('a\u0000b').ok).toBe(false)
    expect(captureIdentity.captureCheckDisplayName('ab\u202Ecd').ok).toBe(false)
    expect(
      captureIdentity.captureCheckDisplayName('x'.repeat(captureIdentity.CAPTURE_DISPLAY_NAME_MAX))
        .ok,
    ).toBe(true)
    expect(
      captureIdentity.captureCheckDisplayName(
        'x'.repeat(captureIdentity.CAPTURE_DISPLAY_NAME_MAX + 1),
      ).ok,
    ).toBe(false)
    expect(captureIdentity.captureCheckDisplayName(42).ok).toBe(false)
  })
})

describe('generated mark (WIC-001 rule 4)', () => {
  it('uses the first letters of the first two words, upper-cased', () => {
    expect(captureIdentity.captureGeneratedMark('acme learning lab')).toEqual({
      text: 'AL',
      dir: 'ltr',
    })
    expect(captureIdentity.captureGeneratedMark('Acme')).toEqual({ text: 'A', dir: 'ltr' })
  })
  it('follows the name script and direction', () => {
    expect(captureIdentity.captureGeneratedMark('مساحة العمل')).toEqual({ text: 'مع', dir: 'rtl' })
  })
  it('skips leading punctuation and never returns an empty mark', () => {
    expect(captureIdentity.captureGeneratedMark('(the) lab').text).toBe('TL')
    expect(captureIdentity.captureGeneratedMark('***').text).toBe('\u2022')
  })
})

describe('identity (WIC-001 rule 2)', () => {
  it('keeps name and slug as separate fields with no icon', () => {
    expect(captureIdentity.captureWorkspaceIdentity({ name: 'Acme Lab', slug: 'acme' })).toEqual({
      displayName: 'Acme Lab',
      slug: 'acme',
      iconId: null,
      mark: { text: 'AL', dir: 'ltr' },
    })
  })
})

describe('a workspace display name and icon (WIC-001 to WIC-003)', () => {
  it('renames the workspace and leaves the slug alone', () => {
    const change = renameWorkspace({
      canRename: true,
      actorId: 'u1',
      at: '2026-06-01T09:00:00Z',
      current,
      name: '  Atlas Study  ',
    })
    if (!change.ok) throw new Error(change.reason)
    expect(change.identity.name).toBe('Atlas Study')
    expect(change.identity.slug).toBe('atlas-study')
    expect(change.notifiesMembers).toBe(false)
    expect(change.audit.fields).toEqual(['name'])
    expect(NAME_VERSUS_SLUG_NOTE).toContain('slug is the address')
  })

  it('refuses a rename from a caller without settings.workspace, and an empty or long name', () => {
    const base = { actorId: 'u1', at: '2026-06-01T09:00:00Z', current }
    const refused = renameWorkspace({ ...base, canRename: false, name: 'X' })
    expect(refused.ok).toBe(false)
    // The refusal names the capability rather than the owner, because the gate is what decides it.
    if (!refused.ok) expect(refused.reason).toContain('settings.workspace')
    expect(renameWorkspace({ ...base, canRename: true, name: '   ' }).ok).toBe(false)
    const tooLong = renameWorkspace({
      ...base,
      canRename: true,
      name: 'a'.repeat(WORKSPACE_NAME_MAX + 1),
    })
    expect(tooLong.ok).toBe(false)
  })

  it('generates a mark from the name when there is no icon', () => {
    expect(generatedMark('Atlas Study')).toBe('AS')
    expect(generatedMark('  ')).toBe('?')
  })

  it('accepts a square image in a stated format and stores the rendered sizes', () => {
    const upload = uploadIcon({
      canRename: true,
      actorId: 'u1',
      at: '2026-06-01T09:00:00Z',
      mimeType: 'image/png',
      bytes: 100_000,
      square: true,
      animated: false,
      iconUrl: '/assets/w1/icon.png',
    })
    if (!upload.ok) throw new Error(upload.reason)
    expect(upload.sizes).toEqual([32, 64, 256])
    expect(upload.firstFrameOnly).toBe(false)
    expect(upload.audit.fields).toEqual(['icon'])
  })

  it('rejects a format, a size or a shape it cannot serve, with the reason', () => {
    const base = {
      canRename: true,
      actorId: 'u1',
      at: '2026-06-01T09:00:00Z',
      bytes: 1000,
      square: true,
      animated: false,
      iconUrl: '/assets/w1/icon.gif',
    }
    const gif = uploadIcon({ ...base, mimeType: 'image/gif' })
    expect(gif.ok).toBe(false)
    if (gif.ok) throw new Error('expected a refusal')
    expect(gif.reason).toContain('image/png')
    const huge = uploadIcon({ ...base, mimeType: 'image/png', bytes: WORKSPACE_ICON_MAX_BYTES + 1 })
    expect(huge.ok).toBe(false)
    const oblong = uploadIcon({ ...base, mimeType: 'image/png', square: false })
    expect(oblong.ok).toBe(false)
    if (oblong.ok) throw new Error('expected a refusal')
    expect(oblong.reason).toContain('square')
    expect(WORKSPACE_ICON_FORMATS).toContain('image/webp')
  })

  it('renders an animation as its first frame and says so', () => {
    const upload = uploadIcon({
      canRename: true,
      actorId: 'u1',
      at: '2026-06-01T09:00:00Z',
      mimeType: 'image/webp',
      bytes: 5000,
      square: true,
      animated: true,
      iconUrl: '/assets/w1/icon.webp',
    })
    if (!upload.ok) throw new Error(upload.reason)
    expect(upload.firstFrameOnly).toBe(true)
    expect(upload.note).toContain('first frame')
  })

  it('restores the generated mark when the icon is removed, audited', () => {
    const removed = removeIcon({
      canRename: true,
      actorId: 'u1',
      at: '2026-06-01T09:00:00Z',
      current: { ...current, iconUrl: '/assets/w1/icon.png' },
    })
    if (!removed.ok) throw new Error(removed.reason)
    expect(removed.identity.iconUrl).toBeNull()
    expect(removed.mark).toBe('A')
    expect(removed.audit.action).toBe('workspace.identity.changed')
  })

  it('reaches live surfaces at once and rewrites nothing historical', () => {
    const reach = renameReach()
    expect(reach.liveSurfaces).toContain('workspace picker')
    expect(reach.historicalKeeps).toContain('issued invoices and documents')
    expect(reach.documentsRewritten).toBe(false)
    expect(showsOnRespondentPages()).toBe(false)
  })
})

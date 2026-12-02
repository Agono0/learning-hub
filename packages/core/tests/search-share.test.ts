import { describe, expect, it } from 'vitest'
import { createTranslator } from '../src/i18n/index'
import { senderNotice, shareLabel, shareOpenView, shareTarget } from '../src/search/share'

const ar = createTranslator('ar')

describe('sharing a search result (COL-434)', () => {
  it('links to the page at the block, never to the query (rule 1)', () => {
    const target = shareTarget({ pageId: 'p-1', blockId: 'b-7', canShare: true })
    expect(target.hidden).toBe(false)
    if (target.hidden) return
    expect(target.path).toBe('/pages/p-1#b-7')
    expect(target.path).not.toContain('q=')
    expect(target.path).not.toContain('search')
  })

  it('links to the page when the result is the whole page', () => {
    const target = shareTarget({ pageId: 'p-1', blockId: null, canShare: true })
    if (target.hidden) throw new Error('expected a target')
    expect(target.path).toBe('/pages/p-1')
    expect(target.path).not.toContain('#')
  })

  it('escapes ids rather than trusting them into a path', () => {
    const target = shareTarget({ pageId: 'p 1', blockId: 'b#2', canShare: true })
    if (target.hidden) throw new Error('expected a target')
    expect(target.path).toBe('/pages/p%201#b%232')
  })

  it('has no share action when the sender may read but not share (rule 5)', () => {
    expect(shareTarget({ pageId: 'p-1', blockId: 'b-7', canShare: false })).toEqual({
      hidden: true,
    })
  })

  it('decides access at open time, not at send time (rule 2)', () => {
    // Sending needs no evidence about the recipient at all; the open is what answers.
    const target = shareTarget({ pageId: 'p-1', blockId: 'b-7', canShare: true })
    expect(target.hidden).toBe(false)

    const opensNow = shareOpenView({
      canRead: true,
      pageExists: true,
      workspaceName: 'Algebra',
      workspaceAllowsRequest: true,
    })
    const blockedLater = shareOpenView({
      canRead: false,
      pageExists: true,
      workspaceName: 'Algebra',
      workspaceAllowsRequest: true,
    })
    expect(opensNow.state).toBe('opens')
    expect(blockedLater.state).toBe('needs-access')
  })

  it('names the workspace and offers the ordinary request when access is missing (rule 3)', () => {
    const view = shareOpenView({
      canRead: false,
      pageExists: true,
      workspaceName: 'Algebra',
      workspaceAllowsRequest: true,
    })
    expect(view).toMatchObject({
      state: 'needs-access',
      workspaceName: 'Algebra',
      requestAccess: true,
    })
    expect(ar.t(view.messageKey, { workspace: view.workspaceName ?? '' })).toContain('Algebra')
  })

  it('offers no request where the workspace does not allow one', () => {
    const view = shareOpenView({
      canRead: false,
      pageExists: true,
      workspaceName: 'Algebra',
      workspaceAllowsRequest: false,
    })
    expect(view.requestAccess).toBe(false)
  })

  it('says the page is gone rather than pretending it is a permission problem', () => {
    const view = shareOpenView({
      canRead: false,
      pageExists: false,
      workspaceName: 'Algebra',
      workspaceAllowsRequest: true,
    })
    expect(view.state).toBe('gone')
    expect(view.workspaceName).toBeNull()
  })

  it('tells the sender when the recipient could not open it (rule 4, rule 6)', () => {
    const blocked = shareOpenView({
      canRead: false,
      pageExists: true,
      workspaceName: 'Algebra',
      workspaceAllowsRequest: true,
    })
    const notice = senderNotice(blocked, 'Nour')
    expect(notice.notify).toBe(true)
    expect(notice.messageKey).toBe('collab.search.share.sender-blocked')
    expect(ar.t(notice.messageKey, { name: 'Nour' })).toContain('Nour')
  })

  it('stays quiet when the recipient opened it', () => {
    const opened = shareOpenView({
      canRead: true,
      pageExists: true,
      workspaceName: 'Algebra',
      workspaceAllowsRequest: true,
    })
    expect(senderNotice(opened, 'Nour').notify).toBe(false)
  })

  it('gives the clipboard a label with no path in it', () => {
    expect(shareLabel('Fractions: part/whole')).not.toContain('/')
    expect(shareLabel('كسور')).toContain('كسور')
    expect(shareLabel('')).toBe('shared result')
  })
})

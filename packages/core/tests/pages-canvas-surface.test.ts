import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import type { Block } from '../src/blocks/tree'
import { BUILTIN_SPECS } from '../src/blocks/specs'
import { buildPublicView } from '../src/pages/public-render'
import { counterProps, linkRowsProps, stepsProps } from '../src/blocks/designer-page'
import { counterView } from '../src/blocks/counter'
import { linkListView } from '../src/blocks/link-list'
import { stepPrintLines } from '../src/blocks/steps'
import {
  PAGE_BLOCK_BOX,
  PAGE_WIDTH_DEFAULT,
  PAGE_WIDTH_MAX,
  PAGE_WIDTH_MIN,
  activeStep,
  layoutWidth,
  normalizePageWidth,
} from '../src/pages/page-width'
import {
  directionChangeKeepsContent,
  detectDirection,
  iconMirrors,
  isolateBlock,
  logicalToPhysicalX,
  resolveDirection,
  staysLtr,
  timeAxisDirection,
} from '../src/pages/direction'
import {
  OUTLINE_MAX_DEPTH,
  hiddenUnder,
  outlineActive,
  outlineJump,
  outlinePanelView,
  pageOutline,
} from '../src/pages/outline-panel'
import { availablePageActions, DESIGNER_PAGE_ACTIONS } from '../src/pages/designer-menu'
import { DELETE_UNDO_MS, canUndoPageDelete, undoShareLeft } from '../src/pages/delete-page'
import { expandTemplate, usedTemplateTokens } from '../src/pages/template-tokens'
import {
  TAG_LIST_VIRTUALIZE_ABOVE,
  filterTags,
  isCleanupCandidate,
  shouldVirtualizeTagList,
  sortTags,
  tagListMode,
  tagTotal,
  visibleTagRow,
  type TagRow,
} from '../src/pages/tag-list'
import { SWITCH_EMPTY_LIMIT, rankSwitch, switchPath } from '../src/pages/switch-rank'
import {
  HUB_AUTO_MAX,
  canLinkHubTo,
  clearHubFlag,
  hubCandidates,
  hubCounts,
  hubsListing,
} from '../src/pages/hub'
import { HUB_STARTERS, applyStarter } from '../src/pages/hub-starters/index'
import {
  PRINT_SHORT_LINES,
  printLineCount,
  printSheetBlocks,
  printedBlock,
} from '../src/pages/print-sheet'
import {
  PAGE_EXPORT_VERSION,
  canSavePageFile,
  pageExportFile,
  pageExportName,
} from '../src/pages/export'
import {
  WIDGET_KIND,
  publicFooter,
  publicPayloadCheck,
  publicRender,
  shareToggle,
} from '../src/pages/public-view'
import {
  announcementFor,
  lockMessage,
  messageFor,
  messageIdForServerCode,
  planLimitMessage,
} from '../src/pages/permission-messages'
import { SHARE_LEVELS, levelRank, widerLevel } from '../src/pages/share-surface'
import { singleKeyAllowed, needsSingleKeySetting } from '../src/pages/shortcut-a11y'
// The page canvas imports the page rules through this barrel, so the barrel has to answer for them.
import * as pageRules from '../src/pages/index'

let seq = 0
function block(over: Partial<Block> = {}): Block {
  seq += 1
  return {
    id: over.id ?? `b${seq}`,
    pageId: over.pageId ?? 'page-1',
    parentId: over.parentId ?? null,
    type: over.type ?? 'paragraph',
    props: over.props ?? {},
    text: over.text ?? [{ t: 'words' }],
    position: over.position ?? `a${String(seq).padStart(3, '0')}`,
    createdAt: over.createdAt ?? 1,
    updatedAt: over.updatedAt ?? 1,
    deletedAt: over.deletedAt ?? null,
  }
}

describe('the page canvas column', () => {
  it('keeps a chosen width inside the range and falls back for a value that is not a number', () => {
    expect(normalizePageWidth(700)).toBe(700)
    expect(normalizePageWidth(10)).toBe(PAGE_WIDTH_MIN)
    expect(normalizePageWidth(5000)).toBe(PAGE_WIDTH_MAX)
    expect(normalizePageWidth('wide')).toBe(PAGE_WIDTH_DEFAULT)
    expect(normalizePageWidth(Number.NaN)).toBe(PAGE_WIDTH_DEFAULT)
  })

  it('lays the page out no wider than the window, so a narrow window never scrolls sideways', () => {
    expect(layoutWidth(1100, 900)).toBe(900)
    expect(layoutWidth(1100, 1400)).toBe(1100)
    expect(layoutWidth(800, 0)).toBe(800)
    // A window width is not always a whole number; the page still never exceeds it.
    expect(layoutWidth(800, 640.5)).toBe(640)
  })

  it('marks the step the width is on and leaves a custom width unmarked', () => {
    expect(activeStep(560)).toBe('narrow')
    expect(activeStep(800)).toBe('medium')
    expect(activeStep(1100)).toBe('wide')
    expect(activeStep(913)).toBeNull()
  })

  it('never scales a block: a wide block is cut at the page edge', () => {
    expect(PAGE_BLOCK_BOX).toEqual({ maxWidth: 'none', transform: 'none' })
  })
})

describe('the direction a page resolves to', () => {
  it('takes the page override, then the workspace default, then the content, then LTR', () => {
    expect(resolveDirection({ page: 'rtl', workspace: 'ltr', content: 'hello' })).toBe('rtl')
    expect(resolveDirection({ page: 'auto', workspace: 'rtl', content: 'hello' })).toBe('rtl')
    expect(resolveDirection({ page: 'auto', content: 'مرحبا بالعالم' })).toBe('rtl')
    expect(resolveDirection({ page: 'auto', content: 'hello world' })).toBe('ltr')
    expect(resolveDirection({})).toBe('ltr')
  })

  it('switches to RTL only when most letters are Arabic script', () => {
    expect(detectDirection('مرحبا hello there friend')).toBe('ltr')
    expect(detectDirection('مرحبا بكم في هذه الصفحة')).toBe('rtl')
    // Exactly at the line: three Arabic letters out of five is sixty percent, and the rule is "at least".
    expect(detectDirection('ابج de')).toBe('rtl')
  })

  it('mirrors geometry instead of rewriting stored positions', () => {
    expect(logicalToPhysicalX(0, 3, 'ltr')).toBe(0)
    expect(logicalToPhysicalX(0, 3, 'rtl')).toBe(9)
  })

  it('mirrors directional icons and leaves a clock alone', () => {
    expect(iconMirrors('back-arrow', 'rtl')).toBe(true)
    expect(iconMirrors('clock', 'rtl')).toBe(false)
    expect(iconMirrors('back-arrow', 'ltr')).toBe(false)
  })

  it('keeps a time axis LTR, isolates a block, and never touches content or order', () => {
    expect(timeAxisDirection()).toBe('ltr')
    expect(isolateBlock('abc')).toBe('\u2068abc\u2069')
    expect(staysLtr('url')).toBe(true)
    expect(staysLtr('prose')).toBe(false)
    const page = { blockOrder: ['a', 'b'], content: 'نص' }
    expect(directionChangeKeepsContent(page, 'rtl')).toEqual(page)
  })
})

describe('the outline beside the page', () => {
  const blocks = [
    block({ id: 'h1', type: 'heading', props: { level: 1 }, text: [{ t: 'One' }], position: 'a1' }),
    block({ id: 'p1', type: 'paragraph', text: [{ t: 'body' }], position: 'a2' }),
    block({ id: 'h2', type: 'heading', props: { level: 2 }, text: [{ t: 'Two' }], position: 'a3' }),
    block({
      id: 'h5',
      type: 'heading',
      props: { level: 6 },
      text: [{ t: 'Deep' }],
      position: 'a4',
    }),
    block({
      id: 'hidden',
      type: 'heading',
      props: { level: 2, hidden: true },
      text: [{ t: 'Hidden' }],
      position: 'a5',
    }),
  ]

  it('lists the headings the page holds, in page order, and nothing else', () => {
    expect(pageOutline(blocks).map((line) => line.id)).toEqual(['h1', 'h2', 'h5'])
    expect(pageOutline(blocks)[0]).toMatchObject({ text: 'One', level: 1, depth: 1 })
  })

  it('clamps a deep heading to the deepest level the panel indents to', () => {
    const deep = pageOutline(blocks).find((line) => line.id === 'h5')
    expect(deep).toMatchObject({ depth: OUTLINE_MAX_DEPTH, clamped: true })
  })

  it('shows no panel on a page with no headings, and never prints or counts it', () => {
    const empty = outlinePanelView({ blocks: [block({ type: 'paragraph' })] })
    expect(empty.shown).toBe(false)
    expect(empty.printed).toBe(false)
    expect(empty.counted).toBe(false)
    expect(outlinePanelView({ blocks, surface: 'print' }).shown).toBe(false)
  })

  it('jumps only to a heading that is still there', () => {
    const lines = pageOutline(blocks)
    expect(outlineJump(lines, 'h2')).toBe('h2')
    expect(outlineJump(lines, 'gone')).toBeNull()
    expect(outlineActive(lines, 'gone')).toBeNull()
  })

  it('hides exactly the deeper headings that follow a collapsed one', () => {
    const lines = pageOutline(blocks)
    expect(hiddenUnder(lines, 1)).toEqual(['h5'])
    expect(hiddenUnder(lines, 2)).toEqual([])
  })
})

describe('the page menu', () => {
  it('lists only the actions that are available, in the fixed order', () => {
    expect(availablePageActions({ rename: true, delete: true })).toEqual(['rename', 'delete'])
    expect(availablePageActions({})).toEqual([])
    expect(availablePageActions({ share: false, export: true })).toEqual(['export'])
  })

  it('has a closed set of page actions', () => {
    expect(DESIGNER_PAGE_ACTIONS).toEqual([
      'rename',
      'duplicate',
      'share',
      'archive',
      'export',
      'delete',
    ])
  })
})

describe('deleting a page with its ten second undo', () => {
  it('offers the undo inside the window and takes it away after', () => {
    expect(canUndoPageDelete(0)).toBe(true)
    expect(canUndoPageDelete(DELETE_UNDO_MS)).toBe(true)
    expect(canUndoPageDelete(DELETE_UNDO_MS + 1)).toBe(false)
    expect(canUndoPageDelete(-1)).toBe(false)
  })

  it('empties the undo bar as the seconds pass', () => {
    expect(undoShareLeft(0)).toBe(1)
    expect(undoShareLeft(DELETE_UNDO_MS / 2)).toBeCloseTo(0.5)
    expect(undoShareLeft(DELETE_UNDO_MS * 2)).toBe(0)
  })
})

describe('tokens in the text a person inserts', () => {
  const ctx = {
    now: Date.UTC(2026, 11, 3, 9, 5),
    timeZone: 'UTC',
    locale: 'en',
    title: 'Weekly plan',
    user: 'Sam',
    workspace: 'ws-1',
    uuid: () => 'fixed-uuid',
  }

  it('expands the built in tokens and lands the caret where the cursor token was', () => {
    const out = expandTemplate('{{title}} {{cursor}}on {{date:iso}}', ctx)
    expect(out.text).toBe('Weekly plan on 2026-12-03')
    expect(out.cursor).toBe('Weekly plan '.length)
    expect(out.warnings).toEqual([])
  })

  it('keeps an unknown token or a bad format as written and reports it', () => {
    const unknown = expandTemplate('hello {{nope}}', ctx)
    expect(unknown.text).toBe('hello {{nope}}')
    expect(unknown.warnings[0]).toMatchObject({ reason: 'unknown_token' })
    const bad = expandTemplate('{{date:yyyy}}', ctx)
    expect(bad.text).toBe('{{date:yyyy}}')
    expect(bad.warnings[0]).toMatchObject({ reason: 'bad_format' })
  })

  it('leaves fenced and inline code alone', () => {
    expect(expandTemplate('```\n{{title}}\n```', ctx).text).toBe('```\n{{title}}\n```')
    expect(expandTemplate('use `{{title}}` here', ctx).text).toBe('use `{{title}}` here')
  })

  it('reports which tokens the text uses, for the insert menu', () => {
    expect(usedTemplateTokens('{{title}} {{date:long}} {{title}}')).toEqual(['title', 'date'])
  })
})

describe('the tag list beside the canvas', () => {
  const rows: TagRow[] = [
    { name: 'beta', pages: 2, items: 0, lastUsedAt: 30 },
    { name: 'Alpha', pages: 1, items: 1, lastUsedAt: 10 },
    { name: 'gamma/one', pages: 0, items: 0, lastUsedAt: 0 },
  ]

  it('counts uses as pages plus other items', () => {
    expect(tagTotal(rows[1]!)).toBe(2)
  })

  it('sorts by name in code point order after case folding, by uses, or by last use', () => {
    expect(sortTags(rows, 'name').map((r) => r.name)).toEqual(['Alpha', 'beta', 'gamma/one'])
    expect(sortTags(rows, 'count').map((r) => r.name)).toEqual(['Alpha', 'beta', 'gamma/one'])
    expect(sortTags(rows, 'last-used').map((r) => r.name)).toEqual(['beta', 'Alpha', 'gamma/one'])
  })

  it('puts prefix matches before substring matches', () => {
    expect(filterTags(rows, 'ha').map((r) => r.name)).toEqual(['Alpha'])
    expect(filterTags(rows, 'et').map((r) => r.name)).toEqual(['beta'])
  })

  it('marks a tag nobody uses as a cleanup candidate', () => {
    expect(isCleanupCandidate(rows[2]!)).toBe(true)
    expect(isCleanupCandidate(rows[0]!)).toBe(false)
  })

  it('virtualizes a long list and shows manager actions only to an editor', () => {
    expect(shouldVirtualizeTagList(TAG_LIST_VIRTUALIZE_ABOVE)).toBe(false)
    expect(shouldVirtualizeTagList(TAG_LIST_VIRTUALIZE_ABOVE + 1)).toBe(true)
    expect(tagListMode(true)).toBe('manage')
    expect(tagListMode(false)).toBe('read-only')
  })

  it('counts only the pages the viewer may read', () => {
    const row = visibleTagRow(rows[0]!, ['p1', 'p2'], (id) => id === 'p1')
    expect(row.pages).toBe(1)
  })
})

describe('the quick switch over the page list', () => {
  const candidates = [
    {
      id: 'a',
      title: 'Alpha notes',
      parentTitles: ['Root', 'Mid', 'Leaf'],
      openedAt: 5,
      canRead: true,
    },
    { id: 'b', title: 'Beta alpha', parentTitles: [], openedAt: 9, canRead: true },
    { id: 'c', title: 'Hidden alpha', parentTitles: [], openedAt: 20, canRead: false },
  ]

  it('keeps the empty state to open tabs, favorites and recents, in that order', () => {
    const rows = rankSwitch(candidates, { tabs: ['b'], favorites: ['a'], recents: ['a', 'b'] }, '')
    expect(rows.map((r) => r.id)).toEqual(['b', 'a'])
    expect(rows.length).toBeLessThanOrEqual(SWITCH_EMPTY_LIMIT)
  })

  it('ranks a prefix match above a substring match and drops a page the person cannot read', () => {
    const rows = rankSwitch(candidates, { tabs: [], favorites: [], recents: [] }, 'alpha')
    expect(rows.map((r) => r.id)).toEqual(['a', 'b'])
  })

  it('boosts a favorite once and shows at most two parents', () => {
    const rows = rankSwitch(candidates, { tabs: [], favorites: ['b'], recents: [] }, 'alpha')
    // The prefix match stays first on its own score; the favorite's single boost lifts it above
    // every other substring match but never above a prefix.
    expect(rows[0]!.id).toBe('a')
    expect(rows[0]!.score).toBe(100)
    expect(rows[1]!.id).toBe('b')
    expect(rows[1]!.score).toBe(50 + 20)
    expect(switchPath(['Root', 'Mid', 'Leaf'])).toEqual(['\u2026', 'Mid', 'Leaf'])
    expect(switchPath(['Root'])).toEqual(['Root'])
  })
})

describe('the hub panel', () => {
  const hub = {
    id: 'hub-1',
    isHub: true,
    sections: [{ id: 's1', title: 'Overview', links: ['p1'] }],
  }

  it('never links a hub to itself', () => {
    expect(canLinkHubTo('hub-1', 'hub-1')).toBe(false)
    expect(canLinkHubTo('hub-1', 'p2')).toBe(true)
  })

  it('adds a starter after the sections the page already holds, with ids that do not clash', () => {
    const starter = HUB_STARTERS.en[0]!
    const next = applyStarter(hub, starter)
    expect(next.sections.length).toBe(1 + starter.sections.length)
    expect(next.sections[0]).toEqual(hub.sections[0])
    expect(new Set(next.sections.map((s) => s.id)).size).toBe(next.sections.length)
    expect(applyStarter(next, starter).sections.length).toBe(
      next.sections.length + starter.sections.length,
    )
  })

  it('lists the hubs that link a page, and counts pages once across sections', () => {
    expect(hubsListing('p1', [hub])).toEqual(['hub-1'])
    expect(hubCounts(hub)).toEqual({ pages: 1, sections: 1 })
  })

  it('offers candidates that are not already listed, not archived, and readable', () => {
    const matched = [
      { id: 'p1', title: 'Listed', updatedAt: '2026-12-01' },
      { id: 'p2', title: 'Free', updatedAt: '2026-12-02' },
      { id: 'p3', title: 'Archived', updatedAt: '2026-12-03', archived: true },
      { id: 'p4', title: 'Unreadable', updatedAt: '2026-12-03', readable: false },
    ]
    const page = hubCandidates(hub, matched)
    expect(page.items.map((p) => p.id)).toEqual(['p2'])
    expect(page.nextOffset).toBeNull()
  })

  it('caps an automatic section at the hub maximum', () => {
    const auto = {
      id: 'auto',
      title: 'Auto',
      links: [],
      automatic: { query: 'tag:study', sort: 'title' as const },
    }
    const matches = Array.from({ length: HUB_AUTO_MAX + 5 }, (_, i) => ({
      id: `m${i}`,
      title: `Page ${String(i).padStart(3, '0')}`,
      updatedAt: '2026-12-03',
    }))
    expect(hubCounts({ id: 'h', isHub: true, sections: [auto] }, { auto: matches }).pages).toBe(
      HUB_AUTO_MAX,
    )
  })

  it('turning the hub flag off keeps every section and link', () => {
    const cleared = clearHubFlag(hub)
    expect(cleared.isHub).toBe(false)
    expect(cleared.sections).toEqual(hub.sections)
    expect(cleared.sections).not.toBe(hub.sections)
  })
})

describe('the printed sheet', () => {
  const parent = block({ id: 'p', type: 'paragraph', text: [{ t: 'parent' }], position: 'a1' })
  const child = block({
    id: 'c',
    type: 'paragraph',
    parentId: 'p',
    text: [{ t: 'child' }],
    position: 'a1',
  })
  const hidden = block({
    id: 'h',
    props: { hidden: true },
    text: [{ t: 'hidden' }],
    position: 'a2',
  })
  const gone = block({ id: 'd', deletedAt: 5, text: [{ t: 'deleted' }], position: 'a3' })

  it('keeps a hidden or deleted block off paper', () => {
    expect(printedBlock(hidden)).toBe(false)
    expect(printedBlock(gone)).toBe(false)
    expect(printedBlock(parent)).toBe(true)
  })

  it('draws visible blocks in their own order with children under their parent', () => {
    const sheet = printSheetBlocks([parent, child, hidden, gone])
    expect(sheet.map((entry) => entry.block.id)).toEqual(['p'])
    expect(sheet[0]!.children.map((entry) => entry.block.id)).toEqual(['c'])
  })

  it('counts a block short enough to keep whole, and marks it', () => {
    expect(printLineCount('one line')).toBe(1)
    expect(printLineCount('')).toBe(1)
    expect(printSheetBlocks([parent])[0]!.short).toBe(true)
    expect(PRINT_SHORT_LINES).toBeGreaterThan(1)
  })
})

describe('exporting one page to a file', () => {
  const page = { id: 'page-1', title: 'Weekly / plan: draft' }

  it('names the file from the page words and drops path characters', () => {
    expect(pageExportName('Weekly / plan: draft')).toBe('Weekly - plan- draft.json')
    expect(pageExportName('   ')).toBe('page.json')
  })

  it('writes only this page blocks, with its own name and version', () => {
    const mine = block({ pageId: 'page-1' })
    const other = block({ pageId: 'page-2' })
    const file = pageExportFile(page, [mine, other])
    const parsed = JSON.parse(file.text) as { version: number; blocks: { id: string }[] }
    expect(file.name).toBe('Weekly - plan- draft.json')
    expect(parsed.version).toBe(PAGE_EXPORT_VERSION)
    expect(parsed.blocks.map((b) => b.id)).toEqual([mine.id])
    expect(canSavePageFile(file)).toBe(true)
  })

  it('refuses a file that carries nothing', () => {
    expect(canSavePageFile({ name: 'page.json', text: '' })).toBe(false)
  })
})

describe('what a public visitor sees', () => {
  it('hides a personal widget on the live page and draws a placeholder only in the edit preview', () => {
    const live = publicRender([{ id: 'dueCounts' }, { id: 'quote' }], 'live')
    expect(live.visible.map((w) => w.id)).toEqual(['quote'])
    expect(live.hidden).toEqual(['dueCounts'])
    const preview = publicRender([{ id: 'dueCounts' }], 'edit-preview')
    expect(preview.visible[0]).toMatchObject({ id: 'dueCounts', placeholder: true })
  })

  it('shows a shared widget only with the visitor own read grant', () => {
    expect(publicRender([{ id: 'databaseView' }], 'live').visible).toEqual([])
    expect(
      publicRender([{ id: 'databaseView', readable: true }], 'live').visible.map((w) => w.id),
    ).toEqual(['databaseView'])
  })

  it('refuses a payload that carries an id or a count instead of rendering it', () => {
    expect(publicPayloadCheck({ title: 'ok' })).toEqual({ ok: true })
    const bad = publicPayloadCheck({ title: 'ok', databaseId: 'db-1' })
    expect(bad.ok).toBe(false)
    expect(bad.ok === false && bad.leaks).toEqual(['databaseId'])
    expect(WIDGET_KIND.streak).toBe('personal')
  })

  it('states who shared the page and when it was updated', () => {
    expect(publicFooter('Sam', 5)).toMatchObject({ sharedBy: 'Sam', updatedAt: 5 })
  })

  it('turning sharing off restores the stored layout', () => {
    expect(shareToggle(['a', 'b'], false)).toEqual({ shared: false, layout: ['a', 'b'] })
  })
})

describe('the refusal a visitor or a member reads', () => {
  it('names the action, the reason and the next step', () => {
    const message = messageFor({ id: 'page.denied.view' })
    expect(message.action).toBe('Open this page')
    expect(message.reason.length).toBeGreaterThan(0)
    expect(message.nextStep.length).toBeGreaterThan(0)
  })

  it('never names a person the viewer cannot see', () => {
    expect(lockMessage({ lock: 'full', viewerCanSeeOwner: false }).nextStep).toContain('a manager')
    expect(
      lockMessage({ lock: 'full', viewerCanSeeOwner: true, ownerName: 'Sam' }).nextStep,
    ).toContain('Sam')
    expect(
      lockMessage({ lock: 'partial', viewerCanSeeOwner: false, language: 'ar' }).nextStep,
    ).toContain('أحد المديرين')
  })

  it('maps a server refusal to the same message as the client check', () => {
    expect(messageIdForServerCode('no_edit')).toBe('page.denied.edit')
    expect(messageIdForServerCode('page_locked_full')).toBe('page.locked.full')
    expect(messageIdForServerCode('whatever')).toBeNull()
  })

  it('names the plan limit and points at the plan page', () => {
    const message = planLimitMessage({ limit: 3 })
    expect(message.reason).toContain('3')
    expect(message.planHref).toBe('/settings/plan')
  })

  it('announces politely or at once, never by colour alone', () => {
    const polite = announcementFor(messageFor({ id: 'page.denied.view' }))
    expect(polite.politeness).toBe('polite')
    const loud = announcementFor(lockMessage({ lock: 'full', viewerCanSeeOwner: false }))
    expect(loud.politeness).toBe('assertive')
  })
})

describe('the share row', () => {
  it('orders the levels from widest to narrowest and widens to the wider one', () => {
    expect(SHARE_LEVELS.length).toBeGreaterThan(1)
    expect(levelRank('view')).toBeLessThan(levelRank('full'))
    expect(widerLevel('view', 'comment')).toBe('comment')
  })
})

describe('single key shortcuts', () => {
  it('acts only in a selection or a list, only with the setting on, never while composing', () => {
    expect(singleKeyAllowed({ settingOn: true, focus: 'list' })).toBe(true)
    expect(singleKeyAllowed({ settingOn: true, focus: 'selection' })).toBe(true)
    expect(singleKeyAllowed({ settingOn: true, focus: 'text-field' })).toBe(false)
    expect(singleKeyAllowed({ settingOn: true, focus: 'list', composing: true })).toBe(false)
    expect(singleKeyAllowed({ settingOn: false, focus: 'list' })).toBe(false)
  })

  it('asks for the setting only for a chord with no modifier and one printable key', () => {
    expect(needsSingleKeySetting('j')).toBe(true)
    expect(needsSingleKeySetting('Mod+k')).toBe(false)
  })
})

describe('the pages barrel the canvas imports', () => {
  // Each of these functions is exercised against its own module import elsewhere in this file. What
  // the barrel adds is the re-export, and a re-export is the one thing a `typeof` check cannot tell
  // apart from a stub: a barrel that drops an entry, or shadows it with a placeholder, leaves every
  // behaviour test above green while the canvas calls something else. Identity against the module
  // import is the property the canvas actually depends on.
  it('hands out the same functions the behaviour tests exercise', () => {
    expect(pageRules.expandTemplate).toBe(expandTemplate)
    expect(pageRules.rankSwitch).toBe(rankSwitch)
    expect(pageRules.outlinePanelView).toBe(outlinePanelView)
    expect(pageRules.printSheetBlocks).toBe(printSheetBlocks)
    expect(pageRules.availablePageActions).toBe(availablePageActions)
    expect(pageRules.applyStarter).toBe(applyStarter)
    expect(pageRules.messageFor).toBe(messageFor)
    expect(pageRules.publicRender).toBe(publicRender)
  })

  it('answers for a page with no blocks the way the canvas shows it', () => {
    // An empty page: no outline lines, no panel, nothing to say about it. Called through the
    // barrel, because that is the object the canvas imports.
    expect(pageRules.outlinePanelView({ blocks: [] })).toMatchObject({
      lines: [],
      shown: false,
      notice: null,
    })
    expect(pageRules.printSheetBlocks([])).toEqual([])
  })

  it('lands the caret where a cursor token sits, through the barrel', () => {
    const out = pageRules.expandTemplate('Hello {{title}}{{cursor}}', {
      now: Date.UTC(2026, 11, 3, 9, 5),
      timeZone: 'UTC',
      locale: 'en',
      title: 'Weekly plan',
    })
    expect(out.text).toBe('Hello Weekly plan')
    expect(out.cursor).toBe('Hello Weekly plan'.length)
  })
})

describe('the block kinds a page reaches on paper and on the public link', () => {
  const here = dirname(fileURLToPath(import.meta.url))
  const reader = readFileSync(
    resolve(here, '../../../apps/web/src/components/public/Reader.tsx'),
    'utf8',
  )
  const paper = readFileSync(
    resolve(here, '../../../apps/web/src/components/pages/PrintBlocks.tsx'),
    'utf8',
  )
  const kinds = BUILTIN_SPECS.map((spec) => spec.type).filter((type) => type !== 'paragraph')

  it('names every kind a page can hold in both renderers, so none falls back by accident', () => {
    for (const type of kinds) {
      expect(reader, `the public reader has no branch for ${type}`).toContain(
        `block.type === '${type}'`,
      )
      expect(paper, `the printed sheet has no branch for ${type}`).toContain(`case '${type}':`)
    }
    expect(kinds).toHaveLength(29)
  })

  it('keeps the plain paragraph as the one kind drawn by the fallback', () => {
    expect(reader).not.toContain("block.type === 'paragraph'")
    expect(paper).not.toContain("case 'paragraph':")
  })
})

describe('a counter, a steps block and a link list read the same off the canvas', () => {
  const counterBlock = {
    id: 'c1',
    type: 'counter',
    props: { value: 7, label: 'Cups', top: null },
  } as unknown as Block

  it('draws the counter number and the label the person typed', () => {
    const view = counterView(counterProps(counterBlock), 'en')
    expect(view.text).toBe('7')
    expect(view.label).toBe('Cups')
  })

  it('keeps each step in its own place number and leaves an empty step off the sheet', () => {
    const block = {
      id: 's1',
      type: 'steps',
      props: {
        steps: [
          { text: 'Boil water', done: true },
          { text: '   ', done: false },
          { text: 'Add tea', done: false },
        ],
      },
    } as unknown as Block
    const lines = stepPrintLines(stepsProps(block), 'en')
    expect(lines.map((line) => [line.number, line.text, line.done])).toEqual([
      ['1', 'Boil water', true],
      ['3', 'Add tea', false],
    ])
  })

  it('keeps a link row name and address and opens only a web address', () => {
    const block = {
      id: 'l1',
      type: 'links',
      props: {
        rows: [
          { name: 'Docs', address: 'https://example.com/docs', touched: true },
          { name: '', address: 'not a link', touched: true },
        ],
      },
    } as unknown as Block
    const view = linkListView(linkRowsProps(block))
    expect(view.rows.map((row) => [row.label, row.href])).toEqual([
      ['Docs', 'https://example.com/docs'],
      ['not a link', null],
    ])
  })
})

describe('a page whose content is a list, read by a visitor', () => {
  const view = (blocks: unknown[]) =>
    buildPublicView({
      token: 'ABCDEFGHJKMNPQRSTVWXYZ0123',
      page: { id: 'page-1', title: 'Page', icon: null, cover: null, properties: {} },
      blocks: blocks as never,
      publishedTokens: new Map(),
    })

  // Each row gets its own position. A tree orders by position and then by block id (BLK-004, so two
  // devices that pick the same key converge), so a fixture that gives every row the same key is
  // testing the tie-break rather than the order it lists them in.
  const POSITIONS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l', 'm', 'n', 'o', 'p']
  let nextPosition = 0
  const row = (type: string, props: Record<string, unknown>) => ({
    id: `b-${type}`,
    parentId: null,
    type,
    props,
    text: [],
    position: POSITIONS[nextPosition++]!,
  })

  it('carries a table, a flashcard, a step list and a link list to the visitor', () => {
    const page = view([
      row('table', {
        headerRow: true,
        cells: [
          ['Bean', 'Grams'],
          ['Ethiopia', 18],
        ],
      }),
      row('flashcard', { cards: [{ id: 'c1', front: 'Ratio?', back: 'One to sixteen' }] }),
      row('steps', {
        steps: [
          { text: 'Boil', done: true },
          { text: 'Add', done: false },
        ],
      }),
      row('links', { rows: [{ name: 'Roaster', address: 'https://example.com/r' }] }),
    ])
    const [table, flashcard, steps, links] = page.blocks
    expect(table!.props.cells).toEqual([
      ['Bean', 'Grams'],
      ['Ethiopia', 18],
    ])
    expect(flashcard!.props.cards).toEqual([{ id: 'c1', front: 'Ratio?', back: 'One to sixteen' }])
    expect(steps!.props.steps).toEqual([
      { text: 'Boil', done: true },
      { text: 'Add', done: false },
    ])
    expect(links!.props.rows).toEqual([{ name: 'Roaster', address: 'https://example.com/r' }])
  })

  it('leaves an address that belongs to this install behind, even inside a list', () => {
    const page = view([
      row('links', { rows: [{ name: 'Local', address: '/files/secret.png' }] }),
      row('flashcard', { cards: [{ front: 'Kept', back: 'file:///etc/passwd' }] }),
    ])
    expect(page.blocks[0]!.props.rows).toEqual([{ name: 'Local' }])
    expect(page.blocks[1]!.props.cards).toEqual([{ front: 'Kept' }])
  })

  it('keeps a file id and a private mark out of a visitor list', () => {
    const page = view([
      row('flashcard', { cards: [{ front: 'A', fileId: 'file_1', private: true }] }),
    ])
    expect(page.blocks[0]!.props.cards).toEqual([{ front: 'A' }])
  })

  it('keeps a top level object out, the way it always has', () => {
    const page = view([row('callout', { person: { principalId: 'user_1' }, tone: 'info' })])
    expect(page.blocks[0]!.props).toEqual({ tone: 'info' })
  })

  it('orders two blocks that share a position by id, the way two devices converge', () => {
    const shared = (id: string, text: string) => ({
      id,
      parentId: null,
      type: 'paragraph',
      props: {},
      text: [{ t: text }],
      position: 'a',
    })
    const page = view([shared('b-second', 'second'), shared('a-first', 'first')])
    expect(page.blocks.map((block) => block.id)).toEqual(['a-first', 'b-second'])
  })
})

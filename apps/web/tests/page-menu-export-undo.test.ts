import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Block } from '@learning-hub/core/blocks/tree'
import {
  DESIGNER_PAGE_ACTIONS,
  availablePageActions,
} from '@learning-hub/core/pages/designer-menu'
import {
  PAGE_EXPORT_VERSION,
  canSavePageFile,
  pageExportFile,
  pageExportName,
} from '@learning-hub/core/pages/export'
import {
  DELETE_UNDO_MS,
  canUndoPageDelete,
  undoShareLeft,
} from '@learning-hub/core/pages/delete-page'
import { DesignerPageMenu } from '@/components/pages/designer/DesignerPageMenu'
import { DeletePageUndo } from '@/components/pages/designer/DeletePageUndo'
import { savePageFile } from '@/components/pages/designer/savePageFile'

const render = (element: React.ReactElement) => renderToStaticMarkup(element)

function block(id: string, pageId: string): Block {
  return {
    id,
    pageId,
    parentId: null,
    type: 'paragraph',
    props: {},
    text: [],
    position: 'm',
    createdAt: 1,
    updatedAt: 1,
    deletedAt: null,
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('page menu policy', () => {
  it('lists exactly the actions the page workspace supplies, in the published order', () => {
    // The page workspace hands over these four; it has no duplicate path, so duplicate is absent.
    const visible = availablePageActions({
      rename: true,
      share: true,
      export: true,
      delete: true,
    })
    expect(visible).toEqual(['rename', 'share', 'export', 'delete'])
    // Absent, not greyed: the missing action is not in the list at all.
    expect(visible).not.toContain('duplicate')
    for (const action of visible) expect(DESIGNER_PAGE_ACTIONS).toContain(action)
  })

  it('drops an action that is offered but not wired', () => {
    expect(availablePageActions({ rename: true, share: false, export: true })).toEqual([
      'rename',
      'export',
    ])
    expect(availablePageActions({})).toEqual([])
  })
})

describe('page menu render', () => {
  it('names the page on the control that opens it', () => {
    const html = render(
      React.createElement(DesignerPageMenu, {
        pageName: 'Week one',
        actions: { rename: () => undefined, delete: () => undefined },
      }),
    )
    expect(html).toContain('aria-label')
    expect(html).toContain('Week one')
  })

  it('draws nothing at all when no action is available', () => {
    const html = render(
      React.createElement(DesignerPageMenu, { pageName: 'Week one', actions: {} }),
    )
    expect(html).toBe('')
  })
})

describe('page export file', () => {
  it('writes only the page being exported, with its own name', () => {
    const file = pageExportFile({ id: 'p1', title: 'Week one' }, [
      block('a', 'p1'),
      block('b', 'p2'),
    ])
    const parsed = JSON.parse(file.text) as {
      version: number
      kind: string
      name: string
      blocks: { id?: string }[]
    }
    expect(file.name).toBe('Week one.json')
    expect(parsed.version).toBe(PAGE_EXPORT_VERSION)
    expect(parsed.kind).toBe('page')
    expect(parsed.name).toBe('Week one')
    // The neighbour page's block never rides along.
    expect(parsed.blocks).toHaveLength(1)
    expect(JSON.stringify(parsed.blocks)).toContain('"a"')
    expect(JSON.stringify(parsed.blocks)).not.toContain('"b"')
  })

  it('names the file from the page title and keeps it a usable name', () => {
    expect(pageExportName('Plan / Week: 1')).toBe('Plan - Week- 1.json')
    expect(pageExportName('   ')).toBe('page.json')
    expect(pageExportName('x'.repeat(90))).toBe(`${'x'.repeat(60)}.json`)
  })

  it('refuses a file that was never built, before any file is made', () => {
    const clicked: string[] = []
    vi.stubGlobal('document', {
      createElement: () => ({
        click() {
          clicked.push('click')
        },
      }),
    })
    vi.stubGlobal('URL', { createObjectURL: () => 'blob:x', revokeObjectURL: () => undefined })

    expect(canSavePageFile({ name: '', text: '' })).toBe(false)
    expect(() => savePageFile({ name: '', text: '' })).toThrow()
    // Nothing reached the device: the guard runs first, so a failed build leaves no file behind.
    expect(clicked).toHaveLength(0)
  })

  it('hands the built file to the device under the page name', () => {
    const saved: { download?: string; href?: string; clicks: number }[] = []
    vi.stubGlobal('document', {
      createElement: () => {
        const link = {
          href: '',
          download: '',
          clicks: 0,
          click() {
            this.clicks += 1
            saved.push(this)
          },
        }
        return link
      },
    })
    vi.stubGlobal('URL', { createObjectURL: () => 'blob:x', revokeObjectURL: () => undefined })

    const file = pageExportFile({ id: 'p1', title: 'Week one' }, [block('a', 'p1')])
    expect(canSavePageFile(file)).toBe(true)
    savePageFile(file)
    expect(saved).toHaveLength(1)
    expect(saved[0]!.download).toBe('Week one.json')
    expect(saved[0]!.clicks).toBe(1)
  })
})

describe('delete undo window', () => {
  it('offers undo for the whole ten seconds and not a moment longer', () => {
    expect(canUndoPageDelete(0)).toBe(true)
    expect(canUndoPageDelete(DELETE_UNDO_MS)).toBe(true)
    expect(canUndoPageDelete(DELETE_UNDO_MS + 1)).toBe(false)
  })

  it('empties the line as the window runs out', () => {
    expect(undoShareLeft(0)).toBe(1)
    expect(undoShareLeft(DELETE_UNDO_MS / 2)).toBe(0.5)
    expect(undoShareLeft(DELETE_UNDO_MS)).toBe(0)
    expect(undoShareLeft(DELETE_UNDO_MS * 2)).toBe(0)
  })

  it('draws the undo bar as a status with its own action', () => {
    const html = render(React.createElement(DeletePageUndo, { onUndo: () => undefined }))
    expect(html).toContain('role="status"')
    expect(html).toContain('aria-live="polite"')
    expect(html).toContain('Undo')
    expect(html).toContain('width:100%')
  })
})

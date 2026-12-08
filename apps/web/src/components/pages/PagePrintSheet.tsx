'use client'
/**
 * One page drawn as paper (DSG-9500 to DSG-9501).
 *
 * The browser's print dialog is the only step that makes a sheet, so this draws the page as one
 * column of its own blocks: light on paper whatever the screen shows, its name at the top of the
 * first sheet, its address at the foot of every sheet. What a break may cut comes from the page's
 * own plan, so a short block moves to the next sheet whole and a heading never stands alone at the
 * foot of one.
 *
 * Each block is drawn by the read-only editor, so headings, callouts, tables and code look on paper
 * the way they look on screen and there is no second renderer to keep in step.
 */
import React, { useMemo } from 'react'
import { splitSegments } from '@learning-hub/core/blocks/index'

import { pageSheetName, pageSheetShowsName, planPrintBlocks } from '@learning-hub/core/pages/index'
import type { Direction } from '@learning-hub/core/pages/direction'
import { useStoredSetting } from '@/lib/settings-store'
import { SegmentView } from './editor/SegmentView'
import { editorRenderers } from './editor/renderers'
import { useAppTranslator } from '@/lib/use-app-translator'
import './pages-lane-catalogs'

export interface PagePrintSheetProps {
  /** Position in the printed stack, which gives the page its own named page and its own address. */
  index: number
  title: string
  /** The page's address, printed at the foot of every sheet of this page. */
  address: string
  /** The direction the page is written in. */
  dir: Direction
  markdown: string
  /** Every page after the first starts a new sheet. */
  startsSheet?: boolean
  /** Draw only the sheet's inside, when the caller already owns the element that starts the page. */
  bare?: boolean
  /**
   * Leave the footnote definition segments out of the body, because the sheet prints those notes
   * once, at its foot, from the list `PrintSheets` draws. Only passed when that list's own scan
   * agrees with these segments; otherwise the definitions stay here.
   */
  skipFootnotes?: boolean
}

export function PagePrintSheet(p: PagePrintSheetProps) {
  const { t } = useAppTranslator(useStoredSetting<string>('language.locale'))
  const name = pageSheetName(p.title)
  const segments = useMemo(() => splitSegments(p.markdown), [p.markdown])
  // The page's name goes above its first block, unless the page already starts with its own title
  // block and would print the title twice (DSG-9500.3, DSG-2803.5).
  const showName = pageSheetShowsName(name, segments.find((s) => s.kind !== 'blank') ?? null)
  const blocks = useMemo(
    () =>
      planPrintBlocks(p.markdown)
        .filter((b) => b.kind !== 'blank')
        // A footnote definition prints once, at the foot of the sheet: `splitSegments` gives
        // `[^a]: body` its own segment, `planPrintBlocks` keeps it and `SegmentView` draws it
        // inline, so skipping it here is what keeps the foot list from being a second copy.
        .filter((b) => !(p.skipFootnotes === true && b.kind === 'footnote')),
    [p.markdown, p.skipFootnotes],
  )
  const className = ['lh-psheet', `lh-psheet--${p.index}`]
  if (p.startsSheet === true) className.push('lh-psheet--next')
  const inside = (
    <>
      {showName && name !== null && <h1 className="lh-psheet-name">{name}</h1>}
      {blocks.length === 0 ? (
        <p className="lh-psheet-empty">{t('l11b.print.pagesheet.empty')}</p>
      ) : (
        blocks.map((block) => {
          const segment = segments[block.index]
          if (!segment) return null
          const cls = ['lh-pb', block.keepWhole ? 'lh-pb--keep' : 'lh-pb--flow']
          if (block.heading) cls.push('lh-pb--head')
          if (block.surface) cls.push('lh-pb--surface')
          if (block.itemBreaks) cls.push('lh-pb--items')
          return (
            <div key={block.index} className={cls.join(' ')}>
              <SegmentView
                segment={segment}
                dir={p.dir}
                renderers={editorRenderers}
                readOnly
                placeholder=""
                taskLabel=""
                activate={() => undefined}
                setText={() => undefined}
              />
            </div>
          )
        })
      )}
    </>
  )
  if (p.bare === true) {
    return (
      <div className={className.join(' ')} dir={p.dir}>
        {inside}
      </div>
    )
  }
  return (
    <article className={className.join(' ')} dir={p.dir} data-testid="print-sheet">
      {inside}
    </article>
  )
}

'use client'

/**
 * A deck's printable sheet, drawn from a plan (spec 10.104 PRK-001, spec 25 PLAT-250, PLAT-253).
 *
 * This component only draws: the page breaks, the page numbers, which cards share a page and
 * which side of the paper a page prints on all arrive in the plan
 * (`@learning-hub/core/cards/print-sheet`). That keeps the printed page and the page on screen the
 * same thing - the screen preview is the print preview (PLAT-250 rule 4) - and it means the
 * sheet's shape can be checked without a browser.
 *
 * Each face keeps its own direction, so an Arabic card prints right to left inside a left-to-right
 * page and the other way round. The page itself follows the interface language.
 */

import React, { useState } from 'react'
import type { HeaderPart, PrintCard, PrintFace } from '@learning-hub/core/cards/print'
import { sheetFooter, type SheetSection } from '@learning-hub/core/cards/print-sheet'
import { failedImageOutput } from '@learning-hub/core/platform-print/layout'
import { MathText } from '@/ui/MathText'
import './decks-lane-catalogs'

type Translate = (key: string, values?: Record<string, string | number>) => string

/**
 * An image on a face. A face whose image fails to load prints a labelled placeholder carrying its
 * alt text, because paper cannot show a broken-image icon to anyone who did not see the screen
 * (PLAT-253 rule 3).
 */
function FaceImage({ src, alt, t }: { src: string; alt: string; t: Translate }) {
  const [failed, setFailed] = useState(false)
  if (failed) {
    const placeholder = failedImageOutput(alt || t('l11b.print.image'))
    return (
      <span className="lh-sheet-img-fallback" role="img" aria-label={placeholder.altText}>
        {placeholder.altText}
      </span>
    )
  }
  return <img className="lh-sheet-img" src={src} alt={alt} onError={() => setFailed(true)} />
}

/**
 * One card face as paper shows it: its image, its words, and a mark where its audio was. Exported
 * because the print page measures faces with this same component: a face measured by anything else
 * would be a different height from the face that prints.
 */
export function SheetFace({ face, alt, t }: { face: PrintFace; alt: string; t: Translate }) {
  const audioName = face.audio ? face.audio.split('/').pop() : null
  return (
    <div className="lh-sheet-cell" dir="auto">
      {face.image ? <FaceImage src={face.image} alt={alt} t={t} /> : null}
      {face.text ? <MathText text={face.text} className="lh-sheet-text" /> : null}
      {audioName ? <span className="lh-sheet-audio">♪ {audioName}</span> : null}
    </div>
  )
}

/** The empty half of a duplex row: paper, no card, nothing to read into it. */
function BlankCell() {
  return <div className="lh-sheet-cell lh-sheet-cell--blank" aria-hidden="true" />
}

export interface DeckSheetProps {
  /** Printed order of the pages, from `sheetSections`. */
  sections: SheetSection[]
  /** Which cards sit in each row, from `sheetRows`. */
  rows: number[][]
  cards: PrintCard[]
  /** Header parts, in order; repeated on every page so a loose sheet says what it is. */
  header: HeaderPart[]
  t: Translate
  dir: 'ltr' | 'rtl'
  /** The sheet's stylesheet, generated from the paper (`sheetCss`). */
  css: string
}

export function DeckSheet({ sections, rows, cards, header, t, dir, css }: DeckSheetProps) {
  const headerLine = header.map((part) => t(part.key, part.values)).join(' · ')
  return (
    <div className="lh-sheet" dir={dir} data-testid="print-sheet">
      <style>{css}</style>
      {sections.map((section) => {
        const footer = sheetFooter(section.number, section.total)
        return (
          <section
            key={`${section.side}-${section.number}`}
            className={section.tall ? 'lh-sheet-page lh-sheet-page--tall' : 'lh-sheet-page'}
            data-side={section.side}
            data-page={section.number}
            aria-label={t(footer.key, footer.values)}
          >
            <header className="lh-sheet-head">
              <span className="lh-sheet-head-line" dir="auto">
                {headerLine}
              </span>
              {section.side === 'single' ? null : (
                <span className="lh-sheet-head-side">
                  {t(
                    section.side === 'front' ? 'l11b.print.side.fronts' : 'l11b.print.side.backs',
                    { page: section.sidePage, total: section.total / 2 },
                  )}
                </span>
              )}
            </header>
            <div className="lh-sheet-body">
              {section.rows.map((rowIndex) => {
                const row = rows[rowIndex] ?? []
                return (
                  <div className="lh-sheet-row" key={rowIndex}>
                    {section.side === 'single' ? (
                      <>
                        <SheetFace
                          face={cards[row[0]!]!.front}
                          alt={cards[row[0]!]!.front.text}
                          t={t}
                        />
                        <SheetFace
                          face={cards[row[0]!]!.back}
                          alt={cards[row[0]!]!.back.text}
                          t={t}
                        />
                      </>
                    ) : (
                      row.map((cardIndex) => (
                        <SheetFace
                          key={cardIndex}
                          face={
                            section.side === 'front'
                              ? cards[cardIndex]!.front
                              : cards[cardIndex]!.back
                          }
                          alt={
                            section.side === 'front'
                              ? cards[cardIndex]!.front.text
                              : cards[cardIndex]!.back.text
                          }
                          t={t}
                        />
                      ))
                    )}
                    {section.side !== 'single' && row.length < 2 ? <BlankCell /> : null}
                  </div>
                )
              })}
            </div>
            <footer className="lh-sheet-foot">{t(footer.key, footer.values)}</footer>
          </section>
        )
      })}
    </div>
  )
}

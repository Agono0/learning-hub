'use client'
import React, { useMemo, useState } from 'react'
import { findInBlocks, nextMatch } from '@learning-hub/core/search/page-find'
import { PageFindBar, type FindTranslate } from './PageFindBar'

/**
 * The stateful find panel a page mounts (spec 09 COL-124). It owns the query, the current jump and
 * the diacritics option, and reads only the text it is handed, so it can never reach a block the
 * page did not load. Pass the loaded blocks, or the page markdown (split on blank lines).
 */
export interface PageFindPanelProps {
  blocks?: { id: string; text: string; collapsed?: boolean }[]
  markdown?: string
  loading?: boolean
  t: FindTranslate
  onJump?: (blockId: string, expand: boolean) => void
  onClose?: () => void
}

export function PageFindPanel({
  blocks,
  markdown,
  loading,
  t,
  onJump,
  onClose,
}: PageFindPanelProps) {
  const [query, setQuery] = useState('')
  const [ignoreDiacritics, setIgnore] = useState(false)
  const [current, setCurrent] = useState(-1)
  const loaded = useMemo(
    () => blocks ?? (markdown ?? '').split(/\n{2,}/).map((text, i) => ({ id: `md-${i}`, text })),
    [blocks, markdown],
  )
  const result = useMemo(
    () => findInBlocks(loaded, query, { ignoreDiacritics, loading }),
    [loaded, query, ignoreDiacritics, loading],
  )
  const jump = (direction: 1 | -1) => {
    const at = nextMatch(result.total, current, direction)
    setCurrent(at)
    const m = result.matches[at]
    if (m) onJump?.(m.blockId, m.expandOnJump)
  }
  return (
    <PageFindBar
      query={query}
      result={result}
      current={current}
      ignoreDiacritics={ignoreDiacritics}
      t={t}
      onQuery={(q) => {
        setQuery(q)
        setCurrent(-1)
      }}
      onNext={() => jump(1)}
      onPrevious={() => jump(-1)}
      onToggleDiacritics={setIgnore}
      onClose={() => onClose?.()}
    />
  )
}

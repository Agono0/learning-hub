'use client'

import React, { memo, useEffect, useRef, useState } from 'react'
import type { Block } from '@learning-hub/core/blocks'
import {
  blockWindow,
  estimateBlockHeight,
  type PageTextMatch,
} from '@learning-hub/core/blocks/long-page'

const MeasuredBlock = memo(function MeasuredBlock({
  block,
  marks,
  render,
  measure,
}: {
  block: Block
  marks?: PageTextMatch[]
  render: (block: Block, marks?: PageTextMatch[]) => React.ReactNode
  measure: (id: string, height: number) => void
}) {
  const element = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const node = element.current
    if (!node) return
    const observer = new ResizeObserver(() =>
      measure(block.id, node.getBoundingClientRect().height),
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [block.id, measure])
  return (
    <div ref={element} id={`designer-block-${block.id}`} data-designer-block>
      {render(block, marks)}
    </div>
  )
})

/** Virtualizes the page's own scroll, never a scrollbar inside an individual block. */
export function LongBlockPage({
  blocks,
  renderBlock,
  targetId,
  marks,
}: {
  blocks: readonly Block[]
  /** `marks` carries the find matches inside that block, so the page can mark them. */
  renderBlock: (block: Block, marks?: PageTextMatch[]) => React.ReactNode
  targetId?: string
  marks?: ReadonlyMap<string, PageTextMatch[]>
}) {
  const host = useRef<HTMLDivElement>(null)
  const cache = useRef(new Map<string, number>())
  const [viewport, setViewport] = useState({ top: 0, height: 800, width: 700 })
  const [, redraw] = useState(0)
  const visible = blocks.filter((block) => block.deletedAt === null && block.props.hidden !== true)
  const heights = visible.map(
    (block) => cache.current.get(block.id) ?? estimateBlockHeight(block, viewport.width),
  )
  useEffect(() => {
    const update = () => {
      const rect = host.current?.getBoundingClientRect()
      if (rect)
        setViewport({ top: Math.max(0, -rect.top), height: window.innerHeight, width: rect.width })
    }
    let frame = 0
    const queue = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(update)
    }
    window.addEventListener('scroll', queue, { passive: true })
    window.addEventListener('resize', queue)
    update()
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', queue)
      window.removeEventListener('resize', queue)
    }
  }, [])
  useEffect(() => {
    if (!targetId || !host.current) return
    const index = visible.findIndex((block) => block.id === targetId)
    if (index < 0) return
    const y = heights.slice(0, index).reduce((sum, height) => sum + height, 0)
    window.scrollTo({ top: window.scrollY + host.current.getBoundingClientRect().top + y })
    // A target change, not a measured-height update, is a navigation request.
  }, [targetId])
  const measure = React.useCallback((id: string, height: number) => {
    if (cache.current.get(id) === height) return
    cache.current.set(id, height)
    redraw((value) => value + 1)
  }, [])
  const range = blockWindow(heights, viewport.top, viewport.height)
  return (
    <div ref={host}>
      <div aria-hidden style={{ height: range.before }} />
      {visible.slice(range.start, range.end).map((block) => (
        <MeasuredBlock
          key={block.id}
          block={block}
          marks={marks?.get(block.id)}
          render={renderBlock}
          measure={measure}
        />
      ))}
      <div aria-hidden style={{ height: range.after }} />
    </div>
  )
}

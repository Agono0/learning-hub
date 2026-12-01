'use client'

/**
 * A one-commit seam for the motion system (PR #569, not on main yet).
 *
 * The motion registry (`apps/web/src/motion/surfaces.ts`) and `MotionSurface`
 * arrive with #569. Until then these surfaces render through this plain
 * wrapper, which already carries the same props the registry entry will need:
 * a typed surface id and the element it renders as. Swapping is one commit:
 * replace the body with `<MotionSurface id={id} as={as}>`, and register
 * `collections.index` (list-stagger) and `collections.detail` (static) in the
 * registry in the same commit.
 */
import React from 'react'

export type CollectionsSurfaceId = 'collections.index' | 'collections.detail'

export function MotionWrap({
  id,
  as: Tag = 'section',
  className,
  children,
}: {
  id: CollectionsSurfaceId
  as?: 'section' | 'div' | 'ul'
  className?: string
  children: React.ReactNode
}) {
  return (
    <Tag className={className} data-motion-surface={id}>
      {children}
    </Tag>
  )
}

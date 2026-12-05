'use client'

/**
 * Mounts one blocks-system with its own saved arrangement.
 *
 * The arrangement hook is keyed by system id (the component is keyed by id where it is mounted), so
 * switching systems never writes across them: each system reads its own `dashboard-<id>` document.
 */
import React from 'react'
import { useSystemArrangement } from './use-arrangement'
import type { DashboardSystem, SystemRenderProps } from './types'

export function SystemHost({
  system,
  data,
  edit,
  done,
  onEdit,
}: {
  system: DashboardSystem
  data: SystemRenderProps['data']
  edit: boolean
  done: () => void
  onEdit: () => void
}) {
  const { arrangement, move, toggleHidden } = useSystemArrangement(system)
  const Component = system.Component
  if (!Component) return null
  return (
    <Component
      data={data}
      order={arrangement.order}
      hidden={arrangement.hidden}
      edit={edit}
      move={move}
      toggleHidden={toggleHidden}
      pinned={system.pinned}
      onEdit={onEdit}
      done={done}
    />
  )
}

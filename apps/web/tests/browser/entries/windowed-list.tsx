/** The windowed task list, 60 rows in a 300px viewport, for scripts/browser-render.mjs. */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { WindowedTaskList } from '../../../src/components/tasks/WindowedTaskList'

const items = Array.from({ length: 60 }, (_, i) => i)

createRoot(document.getElementById('root')!).render(
  <div style={{ padding: 16, fontFamily: 'system-ui' }}>
    <WindowedTaskList<number>
      items={items}
      rowHeight={40}
      height={300}
      ariaLabel="Tasks"
      renderItem={(n) => <span style={{ paddingLeft: 8 }}>Task {n}</span>}
    />
  </div>,
)

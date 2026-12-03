/**
 * OutlineProgressView in English and Arabic, for scripts/browser-render.mjs.
 *
 * It is rendered because it is one of ten files that referenced a custom property defined nowhere
 * (--hub-sunken and --ac-strong are what those references were pointed at), so its bar painted
 * nothing before that change. This is the screen check for the substitution.
 *
 * An error boundary wraps it so that a component which throws still leaves something in #root: an
 * empty render and a crashed render are different failures and the harness must not confuse them.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { OutlineProgressView } from '../../../src/components/OutlineProgressView'
import type { OutlineProgress } from '@learning-hub/core/courses'

const progress: OutlineProgress = {
  percent: 40,
  completed: 4,
  inProgress: 0,
  lessons: 10,
  remainingMinutes: 25,
  modules: [
    {
      id: 1,
      title: 'Numbers',
      position: 1,
      completed: 4,
      inProgress: 0,
      lessons: 10,
      percent: 40,
      remainingMinutes: 25,
    },
  ],
  nextLesson: { id: 5, title: 'Fractions', position: 5, moduleTitle: 'Numbers' },
}

class Boundary extends React.Component<{ children: React.ReactNode }, { err: string | null }> {
  state = { err: null as string | null }
  static getDerivedStateFromError(err: unknown) {
    return { err: String(err) }
  }
  render() {
    return this.state.err ? (
      <pre id="render-error" style={{ color: 'crimson' }}>
        {this.state.err}
      </pre>
    ) : (
      this.props.children
    )
  }
}

createRoot(document.getElementById('root')!).render(
  <div style={{ padding: 16, fontFamily: 'system-ui', background: '#fff' }}>
    <p id="marker">token-surfaces probe</p>
    <div style={{ display: 'flex', gap: 24 }}>
      <div id="en" style={{ width: 380 }}>
        <Boundary>
          <OutlineProgressView progress={progress} locale="en" />
        </Boundary>
      </div>
      <div id="ar" style={{ width: 380 }}>
        <Boundary>
          <OutlineProgressView progress={progress} locale="ar" />
        </Boundary>
      </div>
    </div>
  </div>,
)

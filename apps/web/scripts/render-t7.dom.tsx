/**
 * Renders the three unit T7 panels, after driving them through the real UI in happy-dom, to HTML
 * files that Chrome then screenshots. Fixture input only: it does not prove the pages' own wiring.
 *
 *   npx vitest run --config scripts/vitest.render.config.ts   (writes /tmp/t7-*.body.html)
 *   npx tsx scripts/render-t7-css.mts /tmp/t7   (wraps each with the compiled globals.css)
 */
import React from 'react'
import { writeFileSync } from 'node:fs'
import { it } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { RoomScenePanel } from '../src/components/ambient/RoomScenePanel'
import { AmbientFace } from '../src/components/ambient/AmbientFace'
import { ResumePanel } from '../src/components/ResumePanel'
import { ExcerptsPanel } from '../src/components/ExcerptsPanel'

const dump = (name: string, node: React.ReactElement) => {
  const { container } = render(<main className="mx-auto max-w-3xl space-y-6 p-8">{node}</main>)
  return { container, save: () => writeFileSync(`/tmp/t7-${name}.body.html`, container.innerHTML) }
}

it('scene', () => {
  window.localStorage.setItem(
    'ambient.room',
    JSON.stringify({ room: { sceneRef: 'rain-pack', pendingSceneRef: null } }),
  )
  window.localStorage.setItem('ambient.face', JSON.stringify({ showNote: true }))
  const r = dump(
    'scene',
    <>
      <div className="relative h-[36rem] overflow-hidden rounded-2xl bg-neutral-950">
        <AmbientFace
          timerText="24:10"
          sessionRunning={true}
          notes={['Retrieval beats rereading.']}
        />
      </div>
      <div className="relative h-[30rem] overflow-hidden rounded-2xl bg-neutral-950">
        <AmbientFace timerText={null} sessionRunning={false} notes={[]} empty />
      </div>
      <RoomScenePanel scenes={[{ id: 'forest', name: 'Forest' }]} />
    </>,
  )
  act(() => void window.dispatchEvent(new Event('room.failed')))
  r.save()
  cleanup()
})

it('bookmarks', () => {
  const r = dump('bookmarks', <ResumePanel />)
  fireEvent.change(screen.getByLabelText('Document title'), {
    target: { value: 'Learning Science' },
  })
  fireEvent.click(screen.getByText('Track a document'))
  fireEvent.change(screen.getByLabelText('Document title'), {
    target: { value: 'Memory and Forgetting' },
  })
  fireEvent.click(screen.getByText('Track a document'))
  fireEvent.click(screen.getAllByText('Open')[0]!)
  fireEvent.change(screen.getByLabelText('Position on your other device (%)'), {
    target: { value: '70' },
  })
  r.save()
  cleanup()
})

it('quotes', () => {
  const r = dump('quotes', <ExcerptsPanel />)
  fireEvent.change(screen.getByLabelText('Source title'), { target: { value: 'Learning Science' } })
  fireEvent.change(screen.getByLabelText('Author'), { target: { value: 'Ada Reed' } })
  fireEvent.change(screen.getByLabelText('Year'), { target: { value: '2021' } })
  const area = screen.getByLabelText(
    'Paste the source text, then select a passage',
  ) as HTMLTextAreaElement
  fireEvent.change(area, {
    target: { value: 'Spacing beats cramming. Retrieval beats rereading.' },
  })
  fireEvent.click(screen.getByText('Save source'))
  area.setSelectionRange(0, 23)
  fireEvent.change(screen.getByLabelText('Page'), { target: { value: 'p. 4' } })
  fireEvent.click(screen.getByText('Excerpt the selection'))
  fireEvent.change(screen.getByLabelText('Comment'), { target: { value: 'Core claim' } })
  r.save()
  cleanup()
})

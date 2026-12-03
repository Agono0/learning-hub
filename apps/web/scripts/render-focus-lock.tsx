/**
 * Renders the locked screen in the states that matter, so the picture can be looked at instead of
 * argued about.
 *
 * Two renders, both the real `FocusLockPanel` with fixture props and a seeded browser store:
 *
 *   a - a session running, the lock owned by this device: five elements, an exit control, the
 *       shortcut line, the note field, the 16 px floor line.
 *   b - the same session, but the lock record belongs to another device: the read-only banner
 *       naming that device, and no exit control at all.
 *
 * What it does not prove: the route's own wiring (which query feeds `session`), anything that only
 * happens after a click (the exit question is not opened here - the DOM test drives that), and the
 * app's real stylesheet is compiled separately by `render-focus-lock-css.mts`.
 *
 *   npx tsx apps/web/scripts/render-focus-lock.tsx
 *   npx tsx apps/web/scripts/render-focus-lock-css.mts
 *   google-chrome --headless=new --disable-gpu --no-sandbox --hide-scrollbars \
 *     --screenshot=/downloads/focus-lock-a-own-device.png --window-size=900,700 \
 *     file:///tmp/focus-lock-a.html
 */
import { writeFileSync } from 'node:fs'
import { Window } from 'happy-dom'

const page = new Window({ url: 'http://localhost/focus' })

// The component reads and writes `localStorage` in effects, so the page has to be a real one.
// `navigator` is a getter on Node's globalThis, so it is redefined rather than assigned.
const expose = (name: string, value: unknown): void => {
  Object.defineProperty(globalThis, name, { value, configurable: true, writable: true })
}

expose('window', page)
expose('document', page.document)
expose('navigator', page.navigator)
expose('HTMLElement', page.HTMLElement)
expose('Node', page.Node)
expose('Event', page.Event)
expose('KeyboardEvent', page.KeyboardEvent)
expose('localStorage', page.localStorage)
expose('getComputedStyle', page.getComputedStyle.bind(page))
expose('requestAnimationFrame', (callback: FrameRequestCallback) =>
  setTimeout(() => callback(Date.now()), 0),
)
expose('cancelAnimationFrame', (handle: number) => clearTimeout(handle))
expose('IS_REACT_ACT_ENVIRONMENT', true)

async function main(): Promise<void> {
  const React = await import('react')
  // `tsx` compiles JSX with the classic runtime while the app's own files rely on the automatic one
  // and import no `React`; the global gives them the name their compiled JSX asks for.
  expose('React', React)
  const { createRoot } = await import('react-dom/client')
  const { FocusLockPanel } = await import('../src/components/focus/FocusLockPanel')

  const MINE = { deviceId: 'device-mine', deviceLabel: 'This device' }
  const THEIRS = { deviceId: 'device-theirs', deviceLabel: 'Kitchen laptop' }

  const session = {
    id: 7,
    startedAt: new Date(Date.now() - 5 * 60_000).toISOString(),
    plannedMinutes: 25,
    task: 'Read chapter 3, then close the book',
  }

  const seed = (key: string, value: unknown) =>
    page.localStorage.setItem(key, JSON.stringify(value))

  const seedLock = (owner: { deviceId: string; deviceLabel: string }) => {
    seed('language.locale', 'en')
    seed('focus.lock.device', MINE)
    seed('focus.lock.owner', {
      sessionId: session.id,
      deviceId: owner.deviceId,
      deviceLabel: owner.deviceLabel,
      endsAtMs: Date.now() + 20 * 60_000,
    })
    page.localStorage.setItem(
      `focus.lock.note.${session.id}`,
      'The middle section needed a second read.',
    )
  }

  async function shoot(
    name: string,
    title: string,
    subtitle: string,
    owner: { deviceId: string; deviceLabel: string },
  ): Promise<void> {
    page.localStorage.clear()
    seedLock(owner)
    const host = page.document.createElement('div')
    host.className = 'mx-auto w-[900px] p-8'
    page.document.body.appendChild(host)
    const root = createRoot(host as unknown as Element)

    await React.act(async () => {
      root.render(
        React.createElement(
          'div',
          { className: 'space-y-4' },
          React.createElement('h1', { className: 'text-lg font-bold text-body' }, title),
          React.createElement('p', { className: 'text-base text-secondary' }, subtitle),
          React.createElement(FocusLockPanel, {
            session,
            secondsLeft: 20 * 60,
            phase: 'running' as const,
            onEnd: () => undefined,
          }),
        ),
      )
    })

    writeFileSync(`/tmp/focus-lock-${name}.body.html`, host.innerHTML)
    console.log(`[render] ${name}: ${host.innerHTML.length} bytes of markup`)

    await React.act(async () => root.unmount())
    host.remove()
  }

  await shoot(
    'a',
    'Locked screen: this device holds the lock',
    'session running, owner record written here, exit control on screen',
    MINE,
  )
  await shoot(
    'b',
    'Locked screen: another device holds the lock',
    'same session, owner record names another device, no exit control',
    THEIRS,
  )
}

void main().catch((error) => {
  console.error('[render] failed:', error)
  process.exitCode = 1
})

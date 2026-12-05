/**
 * Renders the locked screen in the states that matter, so the picture can be looked at instead of
 * argued about.
 *
 * Four renders, all the real `FocusLockPanel` with fixture props and a seeded browser store:
 *
 *   a - a session running, the lock owned by this device: five elements, an exit control, the
 *       shortcut line, the note field.
 *   b - the same session, but the lock record belongs to another device: the read-only banner
 *       naming that device, and no exit control at all.
 *   c - the same session inside a study room that has ended: the room chip, the room-end notice and
 *       the guest-continues line, with the person's own session still running.
 *   d - the exit question, open: one question and its two answers, focus on the first answer.
 *   e - c in Arabic, right to left.
 *   f - d in the dark theme.
 *
 * The pictures are taken at 2x device scale. Arabic at 1x loses the dot under a
 * beh (شبكة reads as شكة once the raster is downscaled), and a reader of the
 * image then reports a typo the source does not have.
 *
 * What it does not prove: the route's own wiring (which query feeds `session`), and the app's real
 * stylesheet is compiled separately by `render-focus-lock-css.mts`.
 *
 *   npx tsx apps/web/scripts/render-focus-lock.tsx
 *   npx tsx apps/web/scripts/render-focus-lock-css.mts
 *   google-chrome --headless=new --disable-gpu --no-sandbox --hide-scrollbars \
 *     --force-device-scale-factor=2 \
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

interface Shot {
  name: string
  title: string
  subtitle: string
  owner: { deviceId: string; deviceLabel: string }
  room?: { inRoom: boolean; host: boolean; ended: boolean }
  /** Opens the exit question the way a person does: the exit control, then the answer. */
  asking?: boolean
  locale?: 'en' | 'ar'
  dark?: boolean
}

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

  const seedLock = (owner: { deviceId: string; deviceLabel: string }, locale: 'en' | 'ar') => {
    seed('language.locale', locale)
    seed('focus.lock.device', MINE)
    seed('focus.lock.owner', {
      sessionId: session.id,
      deviceId: owner.deviceId,
      deviceLabel: owner.deviceLabel,
      endsAtMs: Date.now() + 20 * 60_000,
    })
    page.localStorage.setItem(
      `focus.lock.note.${session.id}`,
      locale === 'ar'
        ? 'احتاج القسم الأوسط قراءة ثانية.'
        : 'The middle section needed a second read.',
    )
  }

  async function shoot(shot: Shot): Promise<void> {
    const { name, title, subtitle, owner, room, asking, locale = 'en', dark = false } = shot
    page.localStorage.clear()
    seedLock(owner, locale)

    const host = page.document.createElement('div')
    host.className = `mx-auto w-[900px] p-8${dark ? ' dark bg-(--hub-bg)' : ''}`
    if (locale === 'ar') {
      host.setAttribute('dir', 'rtl')
      host.setAttribute('lang', 'ar')
    }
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
            room: room ?? { inRoom: false, host: false, ended: false },
            onEnd: () => undefined,
          }),
        ),
      )
    })

    if (asking === true) {
      // The exit control opens the question; the render shows it as a person sees it.
      const exit = page.document.getElementById('focus-lock-exit')
      await React.act(async () => {
        ;(exit as unknown as { click?: () => void } | null)?.click?.()
      })
    }

    writeFileSync(`/tmp/focus-lock-${name}.body.html`, host.innerHTML)
    console.log(`[render] ${name}: ${host.innerHTML.length} bytes of markup`)

    await React.act(async () => root.unmount())
    host.remove()
  }

  await shoot({
    name: 'a',
    title: 'Locked screen: this device holds the lock',
    subtitle: 'session running, owner record written here, exit control on screen',
    owner: MINE,
  })
  await shoot({
    name: 'b',
    title: 'Locked screen: another device holds the lock',
    subtitle: 'same session, owner record names another device, no exit control',
    owner: THEIRS,
  })
  await shoot({
    name: 'c',
    title: 'Locked screen: the study room ended',
    subtitle: 'membership kept and marked ended, the session keeps running',
    owner: MINE,
    room: { inRoom: true, host: false, ended: true },
  })
  await shoot({
    name: 'd',
    title: 'Locked screen: the exit question is open',
    subtitle: 'one question, two answers, focus on the first answer',
    owner: MINE,
    asking: true,
  })
  await shoot({
    name: 'e',
    title: 'الشاشة المقفلة: انتهت غرفة الدراسة',
    subtitle: 'بالعربية، من اليمين إلى اليسار',
    owner: MINE,
    room: { inRoom: true, host: false, ended: true },
    locale: 'ar',
  })
  await shoot({
    name: 'f',
    title: 'Locked screen: the exit question, dark theme',
    subtitle: 'the same question with the dark palette',
    owner: MINE,
    asking: true,
    dark: true,
  })
}

void main().catch((error) => {
  console.error('[render] failed:', error)
  process.exitCode = 1
})

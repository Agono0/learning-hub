/**
 * Section 6 slice G, DOM level: the arena tip card honours the six onboarding-tip settings
 * (SET-4), the Settings section writes them and runs its two actions, simple mode's gate hides
 * what the hidden-section rule names and shows the way back, and the shared action bar puts each
 * action where placement.ts says (SET-3). Storage is happy-dom's localStorage; speech is a stub.
 *
 * Needs the lane catalogs regenerated (`node scripts/gen-lane-catalogs.mjs`) so the slice's
 * strings resolve; the section 6 orchestra does that once for every slice.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ArenaCoachMarks, ArenaCoachReopenButton } from '@/components/arena/ArenaCoachMarks'
import { OnboardingTipsSection } from '../../app/settings/sections/OnboardingTipsSection'
import { SimpleModeSection } from '../../app/settings/sections/SimpleModeSection'
import { SimpleModeGate } from '@/components/cognitive/SimpleModeGate'
import { ActionBar, StepGroup, useStepFlow } from '@/components/cognitive/FlowFrame'
import { en as tipsEn } from '@learning-hub/core/i18n/catalogs/lanes/onboarding-tips-S6-G'
import { ar as tipsAr } from '@learning-hub/core/i18n/catalogs/lanes/onboarding-tips-S6-G.ar'

expect.extend({
  toHaveTextContent(received: Element, expected: string | RegExp) {
    const text = received.textContent ?? ''
    const pass = typeof expected === 'string' ? text.includes(expected) : expected.test(text)
    return { pass, message: () => `expected "${text}" to contain ${String(expected)}` }
  },
})
declare module 'vitest' {
  interface Assertion {
    toHaveTextContent(expected: string | RegExp): void
  }
}

function store(key: string, value: unknown) {
  window.localStorage.setItem(key, JSON.stringify(value))
}

beforeEach(() => {
  window.localStorage.clear()
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('the arena tip card', () => {
  it('starts short, says step n of m, and offers Skip', async () => {
    render(<ArenaCoachMarks />)
    expect(await screen.findByTestId('arena-coach-step-body')).toHaveTextContent(
      tipsEn['tips.duel.short']!,
    )
    expect(screen.getByTestId('flow-step-text')).toHaveTextContent('Step 1 of 5')
    expect(screen.getByTestId('arena-coach-skip')).toHaveTextContent('Skip')
  })

  it('shows the detailed wording and the word Later when chosen', async () => {
    store('tips.wording', 'detailed')
    store('tips.skip-wording', 'later')
    render(<ArenaCoachMarks />)
    expect(await screen.findByText(tipsEn['tips.duel.detailed']!)).toBeTruthy()
    expect(screen.getByTestId('arena-coach-skip')).toHaveTextContent('Later')
  })

  it('goes back without losing the place and finishes into a stored dismissal', async () => {
    render(<ArenaCoachMarks />)
    await screen.findByTestId('arena-coach')
    fireEvent.click(screen.getByTestId('flow-next'))
    expect(screen.getByTestId('flow-step-text')).toHaveTextContent('Step 2 of 5')
    fireEvent.click(screen.getByTestId('flow-back'))
    expect(screen.getByTestId('flow-step-text')).toHaveTextContent('Step 1 of 5')
    for (let i = 0; i < 4; i++) fireEvent.click(screen.getByTestId('flow-next'))
    fireEvent.click(screen.getByTestId('flow-finish'))
    expect(window.localStorage.getItem('lh-arena-coach-dismissed')).toBe('1')
    expect(screen.queryByTestId('arena-coach')).toBeNull()
  })

  it('fades in only when asked and never under reduced motion', async () => {
    store('tips.motion', 'fade')
    render(<ArenaCoachMarks />)
    expect((await screen.findByTestId('arena-coach')).getAttribute('data-motion')).toBe('fade')
    cleanup()
    vi.stubGlobal(
      'matchMedia',
      (q: string) =>
        ({
          matches: q.includes('reduce'),
          addEventListener() {},
          removeEventListener() {},
        }) as unknown as MediaQueryList,
    )
    render(<ArenaCoachMarks />)
    expect((await screen.findByTestId('arena-coach')).getAttribute('data-motion')).toBe('none')
  })

  it('reads a tip aloud only when audio is on', async () => {
    const speak = vi.fn()
    class Utterance {
      constructor(public text: string) {}
    }
    vi.stubGlobal('SpeechSynthesisUtterance', Utterance)
    vi.stubGlobal('speechSynthesis', { speak, cancel: vi.fn() })
    Object.defineProperty(window, 'speechSynthesis', {
      value: { speak, cancel: vi.fn() },
      configurable: true,
    })
    render(<ArenaCoachMarks />)
    await screen.findByTestId('arena-coach')
    expect(speak).not.toHaveBeenCalled()
    cleanup()
    store('tips.audio', true)
    render(<ArenaCoachMarks />)
    await screen.findByTestId('arena-coach')
    await act(async () => {})
    expect(speak).toHaveBeenCalledTimes(1)
    expect((speak.mock.calls[0]![0] as Utterance).text).toBe(
      `${tipsEn['tips.duel.title']}. ${tipsEn['tips.duel.short']}`,
    )
  })

  it('hides the reopen button when replay is off, and shows it when on', async () => {
    render(<ArenaCoachReopenButton onOpen={() => {}} />)
    expect(await screen.findByTestId('arena-coach-reopen')).toBeTruthy()
    cleanup()
    store('tips.replay', false)
    render(<ArenaCoachReopenButton onOpen={() => {}} />)
    await act(async () => {})
    expect(screen.queryByTestId('arena-coach-reopen')).toBeNull()
  })

  it('speaks Arabic when the locale is Arabic', async () => {
    store('language.locale', 'ar')
    render(<ArenaCoachMarks />)
    expect(await screen.findByText(tipsAr['tips.duel.short']!)).toBeTruthy()
  })

  it('shows again after the reset action while it is mounted', async () => {
    window.localStorage.setItem('lh-arena-coach-dismissed', '1')
    render(
      <>
        <ArenaCoachMarks />
        <OnboardingTipsSection />
      </>,
    )
    await act(async () => {})
    expect(screen.queryByTestId('arena-coach')).toBeNull()
    fireEvent.click(screen.getByTestId('tips-show-again'))
    expect(window.localStorage.getItem('lh-arena-coach-dismissed')).toBeNull()
    expect(await screen.findByTestId('arena-coach')).toBeTruthy()
  })
})

describe('the Settings section for onboarding tips', () => {
  it('previews each choice and stores the picked one on this device', async () => {
    render(<OnboardingTipsSection />)
    const preview = await screen.findByTestId('tips.wording-preview')
    expect(preview).toHaveTextContent(tipsEn['tips.duel.short']!)
    const detailed = screen.getAllByRole('radio', { name: 'Detailed' })[0]!
    fireEvent.click(detailed)
    expect(window.localStorage.getItem('tips.wording')).toBe('"detailed"')
    expect(screen.getByTestId('tips.wording-preview')).toHaveTextContent(
      tipsEn['tips.duel.detailed']!,
    )
  })

  it('stores the replay and audio choices as booleans', async () => {
    render(<OnboardingTipsSection />)
    await screen.findByTestId('tips.replay-preview')
    const radios = screen.getAllByRole('radio')
    const off = radios.filter((r) => r.getAttribute('name') === 'tips.replay')[1]!
    fireEvent.click(off)
    expect(window.localStorage.getItem('tips.replay')).toBe('false')
    const on = radios.filter((r) => r.getAttribute('name') === 'tips.audio')[0]!
    fireEvent.click(on)
    expect(window.localStorage.getItem('tips.audio')).toBe('true')
  })

  it('describes the reset action in the chosen wording', async () => {
    render(<OnboardingTipsSection />)
    expect(await screen.findByTestId('tips-reset-description')).toHaveTextContent(
      tipsEn['tips.reset.short']!,
    )
    store('tips.reset-wording', 'detailed')
    await act(async () => {
      window.dispatchEvent(new CustomEvent('lh-settings-changed'))
    })
    expect(screen.getByTestId('tips-reset-description')).toHaveTextContent(
      tipsEn['tips.reset.detailed']!,
    )
  })

  it('restores only the six options, with no question first', async () => {
    store('tips.wording', 'detailed')
    store('tips.motion', 'fade')
    store('language.locale', 'en')
    store('simple-mode', true)
    render(<OnboardingTipsSection />)
    await act(async () => {})
    fireEvent.click(screen.getByTestId('tips-restore-options'))
    // A restore writes the default back through the settings store; it does not keep the choice.
    expect(window.localStorage.getItem('tips.wording')).not.toBe('"detailed"')
    expect(window.localStorage.getItem('tips.motion')).not.toBe('"fade"')
    expect(window.localStorage.getItem('language.locale')).toBe('"en"')
    expect(window.localStorage.getItem('simple-mode')).toBe('true')
    expect(screen.getAllByRole('status').some((n) => /defaults/.test(n.textContent ?? ''))).toBe(
      true,
    )
  })
})

describe('simple mode', () => {
  it('hides a hidden section behind one sentence and gives the way back', async () => {
    render(
      <>
        <SimpleModeSection />
        <SimpleModeGate section="advanced">
          <p>advanced body</p>
        </SimpleModeGate>
        <SimpleModeGate section="appearance">
          <p>appearance body</p>
        </SimpleModeGate>
      </>,
    )
    await act(async () => {})
    expect(screen.getByText('advanced body')).toBeTruthy()
    fireEvent.click(screen.getByRole('switch'))
    expect(window.localStorage.getItem('simple-mode')).toBe('true')
    expect(await screen.findByTestId('simple-mode-gate')).toBeTruthy()
    expect(screen.queryByText('advanced body')).toBeNull()
    expect(screen.getByText('appearance body')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: tipsEn['cognitive.gate.show']! }))
    expect(await screen.findByText('advanced body')).toBeTruthy()
  })

  it('shows its one plain sentence of help', async () => {
    render(<SimpleModeSection />)
    expect(await screen.findByTestId('simple-mode-help')).toHaveTextContent(/core features only/i)
  })
})

describe('the shared action bar', () => {
  it('puts back at the start and cancel then primary at the end, whatever order they arrive in', () => {
    render(
      <ActionBar
        actions={[
          { id: 'primary', label: 'Go', onClick: () => {}, testId: 'p' },
          { id: 'cancel', label: 'Stop', onClick: () => {}, testId: 'c' },
          { id: 'back', label: 'Back', onClick: () => {}, testId: 'b' },
        ]}
      />,
    )
    const bar = screen.getByTestId('action-bar')
    const order = [...bar.querySelectorAll('button')].map((b) => b.getAttribute('data-testid'))
    expect(order).toEqual(['b', 'c', 'p'])
    expect(screen.getByTestId('b').getAttribute('data-slot')).toBe('leading')
    expect(screen.getByTestId('p').getAttribute('data-slot')).toBe('primary')
  })

  it('keeps the answers when a step flow goes back', () => {
    function Probe() {
      const f = useStepFlow(3)
      const [answer, setAnswer] = React.useState('')
      return (
        <StepGroup
          flow={f.flow}
          onBack={f.back}
          onNext={f.forward}
          onFinish={() => {}}
          finishLabel="Done"
        >
          <input aria-label="answer" value={answer} onChange={(e) => setAnswer(e.target.value)} />
        </StepGroup>
      )
    }
    render(<Probe />)
    fireEvent.change(screen.getByLabelText('answer'), { target: { value: 'kept' } })
    fireEvent.click(screen.getByTestId('flow-next'))
    fireEvent.click(screen.getByTestId('flow-back'))
    expect((screen.getByLabelText('answer') as HTMLInputElement).value).toBe('kept')
    expect(screen.getByTestId('flow-step-text')).toHaveTextContent('Step 1 of 3')
  })
})

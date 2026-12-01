/**
 * The welcome screen (WSC-001, spec 14.93).
 *
 * The cases that decide behaviour: the screen holds only its own four things,
 * an empty screen is skipped, a resumed response lands on the question, and
 * the screen is never a question.
 */
import { describe, expect, it } from 'vitest'
import { FormError } from '../src/forms/model'
import {
  WELCOME_LIMITS,
  assertWelcomeScreen,
  readWelcomeScreen,
  showsWelcomeScreen,
  welcomeForPage,
  type WelcomeScreen,
} from '../src/forms/welcome'

const screen = (over: Partial<WelcomeScreen> = {}): WelcomeScreen => ({
  enabled: true,
  title: 'Before you start',
  body: 'Six questions, about three minutes.',
  imageId: null,
  buttonLabel: 'Begin',
  ...over,
})

describe('what the screen holds (WSC-001 rules 1 and 4)', () => {
  it('reads nothing when the owner never turned it on', () => {
    expect(readWelcomeScreen({})).toEqual({
      enabled: false,
      title: '',
      body: '',
      imageId: null,
      buttonLabel: '',
    })
  })

  it('reads the four things it can hold', () => {
    expect(readWelcomeScreen({ welcome: screen({ imageId: 'up-1' }) })).toEqual(
      screen({ imageId: 'up-1' }),
    )
  })

  it('refuses text past its limits, counting characters not bytes', () => {
    expect(() =>
      assertWelcomeScreen(screen({ title: 'x'.repeat(WELCOME_LIMITS.titleChars + 1) })),
    ).toThrow(FormError)
    expect(() =>
      assertWelcomeScreen(screen({ body: 'ن'.repeat(WELCOME_LIMITS.bodyChars) })),
    ).not.toThrow()
    expect(() =>
      assertWelcomeScreen(screen({ buttonLabel: 'x'.repeat(WELCOME_LIMITS.buttonChars + 1) })),
    ).toThrow(FormError)
  })
})

describe('when it is skipped (WSC-001 rules 2 and 5)', () => {
  it('is skipped when it is off, empty, or a resumed response', () => {
    expect(
      showsWelcomeScreen(screen({ enabled: false }), { questionCount: 6, resumed: false }),
    ).toBe(false)
    expect(
      showsWelcomeScreen(screen({ title: '', body: '', imageId: null }), {
        questionCount: 6,
        resumed: false,
      }),
    ).toBe(false)
    expect(showsWelcomeScreen(screen(), { questionCount: 6, resumed: true })).toBe(false)
  })

  it('shows when the owner wrote something', () => {
    expect(showsWelcomeScreen(screen(), { questionCount: 6, resumed: false })).toBe(true)
    expect(welcomeForPage(screen(), { questionCount: 6, resumed: false })).toEqual(screen())
    expect(welcomeForPage(screen(), { questionCount: 6, resumed: true })).toBeNull()
  })

  it('shows for a prefilled link, because the respondent decides to start (rule 9)', () => {
    expect(showsWelcomeScreen(screen(), { questionCount: 3, resumed: false })).toBe(true)
  })
})

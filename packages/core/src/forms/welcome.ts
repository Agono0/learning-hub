/**
 * The welcome screen (WSC-001, spec 14.93).
 *
 * An owner can put one screen in front of the questions: a title, a body, an
 * optional image and a button label. It is not a page builder (rule 1), it is
 * not a question (rule 4: no response row, nothing to require, nothing for a
 * condition to jump to), and its only action is the start button (rule 6),
 * because the decline is closing the tab and a button would pretend otherwise.
 *
 * Two decisions this module owns, so the renderer cannot drift from them:
 *
 * 1. A screen that says "one question" is a click of friction, so a form with
 *    no welcome content skips the screen (rule 2).
 * 2. A resumed response lands on the unanswered question, never back on the
 *    welcome screen (rule 5): the respondent already agreed to start.
 */
import { FormError } from './model'

/** What the screen can hold, and nothing more (rule 1). */
export const WELCOME_LIMITS = {
  titleChars: 200,
  bodyChars: 2000,
  buttonChars: 40,
} as const

export interface WelcomeScreen {
  /** Whether the owner turned it on. */
  enabled: boolean
  title: string
  body: string
  /** A form upload id for the image, or null for no image. */
  imageId: string | null
  /** The start button's words; '' means the page's own word for "start". */
  buttonLabel: string
}

/** The screen as the owner saved it, with the defaults filled in. */
export function readWelcomeScreen(settings: Record<string, unknown>): WelcomeScreen {
  const raw = settings.welcome
  if (typeof raw !== 'object' || raw === null)
    return { enabled: false, title: '', body: '', imageId: null, buttonLabel: '' }
  const welcome = raw as Record<string, unknown>
  const text = (value: unknown) => (typeof value === 'string' ? value : '')
  return {
    enabled: welcome.enabled === true,
    title: text(welcome.title),
    body: text(welcome.body),
    imageId: typeof welcome.imageId === 'string' && welcome.imageId ? welcome.imageId : null,
    buttonLabel: text(welcome.buttonLabel),
  }
}

/** Validate the screen as the builder saves it (rule 1's limits). */
export function assertWelcomeScreen(screen: WelcomeScreen): WelcomeScreen {
  if ([...screen.title].length > WELCOME_LIMITS.titleChars)
    throw new FormError(
      'bad_welcome',
      `A welcome title is at most ${WELCOME_LIMITS.titleChars} characters`,
    )
  if ([...screen.body].length > WELCOME_LIMITS.bodyChars)
    throw new FormError(
      'bad_welcome',
      `A welcome body is at most ${WELCOME_LIMITS.bodyChars} characters`,
    )
  if ([...screen.buttonLabel].length > WELCOME_LIMITS.buttonChars)
    throw new FormError(
      'bad_welcome',
      `A welcome button label is at most ${WELCOME_LIMITS.buttonChars} characters`,
    )
  return screen
}

/**
 * Whether the respondent sees the screen at all. It is shown when the owner
 * turned it on and there is something on it, skipped for a resumed response
 * (rule 5) and skipped when it would say nothing beyond "one question"
 * (rule 2). A prefilled link still shows it (rule 9): the respondent, not the
 * sender, decides to start.
 */
export function showsWelcomeScreen(
  screen: WelcomeScreen,
  opts: { questionCount: number; resumed: boolean },
): boolean {
  if (!screen.enabled) return false
  if (opts.resumed) return false
  const hasContent =
    screen.title.trim() !== '' || screen.body.trim() !== '' || screen.imageId !== null
  if (!hasContent) return false
  // Rule 2: a single question with nothing to say about it is one click of
  // friction, so the screen is skipped unless the owner wrote something.
  return opts.questionCount > 1 || hasContent
}

/** The screen as the respondent's page receives it, or null when skipped. */
export function welcomeForPage(
  screen: WelcomeScreen,
  opts: { questionCount: number; resumed: boolean },
): WelcomeScreen | null {
  return showsWelcomeScreen(screen, opts) ? screen : null
}

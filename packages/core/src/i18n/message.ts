/**
 * A sentence a rule module returns without knowing the reader's language.
 *
 * The rule modules used to hand a screen a finished English sentence, which an Arabic reader then saw
 * inside an Arabic panel. A rule now returns a {@link Message}: a catalog key and the values it needs.
 * The screen translates it with the catalog it already has, so the words live in one place per
 * language and the numbers still go through the app's formatters.
 */
export interface Message {
  /** A key in the app catalogs, in every supported locale. */
  readonly key: string
  /**
   * Values the sentence needs. Numbers are formatted by the screen, never by the rule. A value may
   * itself be a message, or a list of them, when the thing the sentence names is a word of its own
   * ("address, registration") rather than a value the reader would recognize untranslated.
   */
  readonly params?: Readonly<Record<string, MessageParam>>
}

/** One value a sentence needs: text, a number, another message, or a list of messages. */
export type MessageParam = string | number | Message | readonly Message[]

/** How a message joins a list of messages: a comma in English, an Arabic comma in Arabic. */
export const LIST_SEPARATOR_KEY = 'common.list.separator'

/** Builds a message. Kept as a function so a module reads as prose at the call site. */
export function message(key: string, params?: Record<string, MessageParam>): Message {
  return params === undefined ? { key } : { key, params }
}

/**
 * Renders a message through a translator, for a test or a surface with no translator of its own.
 * A missing key shows as the key, which is how the catalog already behaves.
 */
export function renderMessage(
  value: Message,
  t: (key: string, params?: Record<string, string | number>) => string,
): string {
  if (value.params === undefined) return t(value.key)
  const params: Record<string, string | number> = {}
  for (const [name, raw] of Object.entries(value.params)) params[name] = renderParam(raw, t)
  return t(value.key, params)
}

/**
 * A nested message is rendered first, and a list is joined in the reader's own punctuation.
 *
 * A number is handed to the translator as a number, never as `String(n)`: a plural block selects
 * its category from it (and throws on a string, FMT-004 rule 3), and the translator writes the
 * digits through the app formatter, so they follow the reader's numeral preference. A template that
 * only interpolates it renders the same as before.
 */
function renderParam(
  raw: MessageParam,
  t: (key: string, params?: Record<string, string | number>) => string,
): string | number {
  if (typeof raw === 'number') return raw
  if (typeof raw === 'string') return raw
  if (Array.isArray(raw))
    return raw.map((item) => renderMessage(item, t)).join(t(LIST_SEPARATOR_KEY))
  return renderMessage(raw as Message, t)
}

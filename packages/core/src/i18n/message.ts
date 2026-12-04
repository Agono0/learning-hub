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
  /** Values the sentence needs. Numbers are formatted by the screen, never by the rule. */
  readonly params?: Readonly<Record<string, string | number>>
}

/** Builds a message. Kept as a function so a module reads as prose at the call site. */
export function message(key: string, params?: Record<string, string | number>): Message {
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
  return t(value.key, value.params as Record<string, string | number> | undefined)
}

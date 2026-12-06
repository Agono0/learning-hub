import { createTranslator, type MessageParams } from '@learning-hub/core/i18n/index'

/**
 * The English sentence a catalog key renders with these params. A test that asserts copy builds its
 * expected text here instead of typing the rendered sentence, so a reworded catalog entry changes
 * the test with it and the copy-literal gate has nothing to baseline (#3751).
 */
export function copy(key: string, params?: MessageParams): string {
  const t = createTranslator('en')
  if (!t.has(key)) throw new Error(`copy(): no English catalog entry for ${key}`)
  return t.t(key, params)
}

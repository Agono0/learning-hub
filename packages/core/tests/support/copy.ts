import { createTranslator, type MessageParams } from '../../src/i18n/index'

/** The English sentence a catalog key renders with these params; see apps/web/tests/support/copy.ts. */
export function copy(key: string, params?: MessageParams): string {
  const t = createTranslator('en')
  if (!t.has(key)) throw new Error(`copy(): no English catalog entry for ${key}`)
  return t.t(key, params)
}

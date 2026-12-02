/** Proof with the compiler's own types that the two idioms differ, which is the whole defect. */
import { createTranslator } from '../src/i18n/index'

const translator = createTranslator('ar-EG')

// The correct shape: the helper returns the translate function itself.
const fn = translator.t
const viaFn: string = fn('l7.decks.box.1')

// The shape main shipped: the object, then a call on it. This line must be the only error.
const viaObject: string = translator('l7.decks.box.1')

export { viaFn, viaObject }

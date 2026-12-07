/**
 * The ARIA roles `wcag` checks a control against.
 *
 * This file held a zod enum until #2089. Nothing parsed it and `wcag` only ever wanted
 * the type, so it is a union now and the logic module no longer reaches the validator.
 */
export type AriaRole =
  | 'button'
  | 'dialog'
  | 'alertdialog'
  | 'tab'
  | 'tablist'
  | 'tabpanel'
  | 'toolbar'
  | 'slider'
  | 'switch'
  | 'tooltip'
  | 'region'
  | 'status'
  | 'alert'

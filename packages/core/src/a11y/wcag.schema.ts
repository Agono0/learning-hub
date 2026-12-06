/**
 * Schemas for `wcag` — split out so importing the logic does not pull
 * zod into every route that reaches it.
 */
import { z } from 'zod'

export const AriaRoleSchema = z.enum([
  'button',
  'dialog',
  'alertdialog',
  'tab',
  'tablist',
  'tabpanel',
  'toolbar',
  'slider',
  'switch',
  'tooltip',
  'region',
  'status',
  'alert',
])

export type AriaRole = z.infer<typeof AriaRoleSchema>

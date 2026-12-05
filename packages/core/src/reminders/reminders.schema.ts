/**
 * Schemas for `index` — split out so importing the logic does not pull
 * zod into every route that reaches it.
 */
import { z } from 'zod'
import { REMINDER_KINDS } from './index'

export const reminderSettingsSchema = z.object({
  enabled: z.boolean().default(true),
  quietStart: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Must be HH:MM (24-hour)')
    .default('22:00'),
  quietEnd: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Must be HH:MM (24-hour)')
    .default('08:00'),
  dailyCap: z.number().int().min(1).max(10).default(3),
  allowedKinds: z.array(z.enum(REMINDER_KINDS)).default([...REMINDER_KINDS]),
})

export type ReminderSettings = z.infer<typeof reminderSettingsSchema>

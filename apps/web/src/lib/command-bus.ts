/**
 * The app-wide command bus: one `CommandRegistry` holding the notes catalog,
 * plus the app-level navigation commands the palette already offered.
 *
 * Surfaces register handlers while mounted (`useCommand`); the palette, the
 * quick switcher and the hotkey hook only ever call `commandBus.run(id)`.
 */
import { CommandRegistry } from '@learning-hub/core/commands/registry'
import { NOTES_COMMANDS } from '@learning-hub/core/commands/catalog'

/** Singleton registry. Module state is per tab, which is what we want. */
export const commandBus = new CommandRegistry(NOTES_COMMANDS)

/** Window event the AppShell/palette listen for to open the quick switcher. */
export const OPEN_SWITCHER_EVENT = 'lh:open-quick-switcher'

/** Open the quick switcher from anywhere (buttons, handlers). */
export function openQuickSwitcher(): void {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(OPEN_SWITCHER_EVENT))
}

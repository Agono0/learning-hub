'use client'

/**
 * Defaults per surface (spec 17.07, CST-004; CAP-31).
 *
 * Each of the four surfaces keeps its own mode and its own preview switch, because a share-sheet
 * clip and an extension clip are different acts on different pages. The preview switch is offered
 * only where the mode can lose the page (bookmark and simplified text), a mode that needs a
 * permission the browser has not granted is marked unavailable instead of failing later, and the
 * section says once that a change never touches an item already saved.
 */
import type { Translator } from '@learning-hub/core/i18n'
import {
  CAPTURE_MODES,
  CAPTURE_SURFACES,
  defaultAvailability,
  defaultFor,
  modeLabelKey,
  previewAllowed,
  setSurfaceMode,
  setPreview,
  surfaceLabelKey,
  type CaptureModeName,
} from '@learning-hub/core/capture/surface-defaults'
import { savedItemsUnchanged } from '@learning-hub/core/capture/surface-defaults'
import { Panel } from '@/ui/Panel'
import { Toggle } from '@/ui/Toggle'
import { useCaptureSettings } from './store'

export function DefaultsSection({
  t,
  permissions,
}: {
  t: Translator['t']
  /** What the browser has granted this page: `screen` and `page`. */
  permissions: Record<string, boolean>
}) {
  const { settings, save } = useCaptureSettings()

  return (
    <Panel title={t('capture.settings.row.defaults.label')}>
      <div data-testid="capture-defaults-section" className="flex flex-col gap-4">
        {CAPTURE_SURFACES.map((surface) => {
          const current = defaultFor(settings.defaults, surface)
          const availability = defaultAvailability(current.mode, permissions)
          const label = t(surfaceLabelKey(surface))
          return (
            <div
              key={surface}
              data-testid={`capture-default-${surface}`}
              className="flex flex-col gap-2"
            >
              <label className="flex flex-wrap items-center gap-2 text-sm font-medium">
                {label}
                <select
                  aria-label={`${label}: ${t('capture.settings.defaults.mode')}`}
                  value={current.mode}
                  onChange={(event) =>
                    save({
                      defaults: setSurfaceMode(
                        settings.defaults,
                        surface,
                        event.target.value as CaptureModeName,
                      ),
                    })
                  }
                  className="max-w-full rounded border px-2 py-1 [@media(pointer:coarse)]:min-h-11"
                >
                  {CAPTURE_MODES.map((mode) => (
                    <option key={mode} value={mode}>
                      {t(modeLabelKey(mode))}
                    </option>
                  ))}
                </select>
              </label>
              {!availability.available && availability.reason !== null && (
                <p role="alert" className="text-sm">
                  {t(availability.reason)}
                </p>
              )}
              <Toggle
                checked={current.preview}
                disabled={!previewAllowed(current.mode)}
                onChange={(next) =>
                  save({ defaults: setPreview(settings.defaults, surface, next).defaults })
                }
                label={t('capture.settings.defaults.preview')}
                description={
                  previewAllowed(current.mode)
                    ? undefined
                    : t('capture.settings.previewNeedsLossyMode')
                }
              />
            </div>
          )
        })}
        {savedItemsUnchanged().changed === false && (
          <p className="text-sm opacity-70">{t('capture.settings.defaults.savedItems')}</p>
        )}
      </div>
    </Panel>
  )
}

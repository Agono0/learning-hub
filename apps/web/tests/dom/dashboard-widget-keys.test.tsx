/**
 * Every dashboard widget the app installs has a name in both catalogs.
 *
 * The widget title is looked up as `dash.widget.<id>`, a key built from a string rather than
 * written out, so the catalog gates that compare literal keys never see it. `recent-pinned`
 * shipped with no entry in either locale and rendered "Recent and pinned" in the middle of an
 * Arabic dashboard, in the customize grid and in the widget catalog.
 *
 * Lives under tests/dom because it imports the widget list, which pulls the widget components;
 * happy-dom can load them and the node environment should not have to.
 */
import { describe, expect, it } from 'vitest'
import { BUILT_IN_WIDGETS } from '@/components/dashboard/widgets'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings.ar'

describe('dashboard widget names', () => {
  for (const widget of BUILT_IN_WIDGETS) {
    it(`${widget.id} is named in both catalogs`, () => {
      expect(en[`dash.widget.${widget.id}`], `en is missing dash.widget.${widget.id}`).toBeTruthy()
      expect(ar[`dash.widget.${widget.id}`], `ar is missing dash.widget.${widget.id}`).toBeTruthy()
    })
  }
})

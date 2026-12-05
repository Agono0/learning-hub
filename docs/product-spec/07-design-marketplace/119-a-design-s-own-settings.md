# 07.119 Design marketplace: a design's own settings

**Status:** reachable - `apps/web/src/lib/plugins.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The plugin contract is `packages/core/src/plugin.ts` and loading is `apps/web/src/lib/plugins.ts`. An install is MKT-4000 and the installed list is MKT-10700.

### MKT-11900 A design with settings of its own

- **Parent / sub-features:** child of MKT-10700, children MKT-11900.1 (the settings), MKT-11900.2 (the app), MKT-11900.3 (limits)
- **What it does:** Lets a design carry a few settings a user can change, and keeps them with the design.
- **Rules and edge cases:**
  - 1. A design's settings show on the design's own page and the app never puts them in the app's settings.
  - 2. A design's settings belong to that design and the app never shares one design's settings with another.
  - 3. The app never changes a design's setting on its own and never picks a value for the user.
  - 4. A design with no settings shows no settings section and the app never shows an empty one.
  - 5. The app never asks a design for a setting the app's own contract does not allow.
  - 6. A design's settings never touch the app's own tokens, on the rule in DSG-1200.
  - 7. The app never shows a design's settings to a reader of a page that uses the design.
- **Data:** installed designs.
- **API and events:** none.
- **UI:** the design's page.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-10700.
- **Acceptance:**
  - [ ] On the design's own page.
  - [ ] Kept per design.
  - [ ] Nothing picked for the user.
  - [ ] No empty section.
  - [ ] Not shown to a reader.
- **Test plan:** unit (settings of two designs), visual check of a design's page.
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` defines the plugin contract at commit 37105ab and carries no settings shape.
- **Arabic and RTL:** Setting labels follow the device's language.

### MKT-11901 A setting kept when a design is updated

- **Parent / sub-features:** child of MKT-11900, children MKT-11901.1 (the value), MKT-11901.2 (a setting that is gone), MKT-11901.3 (limits)
- **What it does:** Keeps a user's values when a design is updated and drops the ones the design no longer has.
- **Rules and edge cases:**
  - 1. An update keeps the values a user set for settings the design still has.
  - 2. A setting the updated design no longer has loses its value and the app never keeps it.
  - 3. A new setting takes the design's own default and the app never fills it from another design.
  - 4. The app never asks the user to set up a design again after an update.
  - 5. The app never keeps a removed setting's value for a later version.
  - 6. An update that fails keeps the design as it was, on the rule in MKT-11602.
  - 7. The app never tells the user which settings were dropped.
- **Data:** installed designs.
- **API and events:** none.
- **UI:** the design's page.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-11900.
- **Acceptance:**
  - [ ] Kept values kept.
  - [ ] Dropped settings lose their values.
  - [ ] New settings use the design's default.
  - [ ] No setup again.
  - [ ] No message.
- **Test plan:** unit (settings across an update), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` no settings shape exists in `packages/core/src/plugin.ts` at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-11902 A setting that needs a choice the app cannot check

- **Parent / sub-features:** child of MKT-11900, children MKT-11902.1 (the value), MKT-11902.2 (the words), MKT-11902.3 (limits)
- **What it does:** Keeps a design's setting from taking a value the app cannot read.
- **Rules and edge cases:**
  - 1. A setting takes only the values its own description names and the app never accepts another.
  - 2. A value the app cannot read leaves the setting at the design's default and the app says nothing about it.
  - 3. The app never shows a free text field for a setting.
  - 4. The app never shows an error line about a value on the design's page.
  - 5. The app never asks the publisher which values are allowed.
  - 6. The app never keeps an unreadable value for a later try.
  - 7. A design whose setting description the app cannot read shows no settings section, on the rule in MKT-11900.
- **Data:** installed designs.
- **API and events:** none.
- **UI:** the design's page.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-11900.
- **Acceptance:**
  - [ ] Named values only.
  - [ ] Default used otherwise.
  - [ ] No free text field.
  - [ ] No error line.
  - [ ] Nothing kept.
- **Test plan:** unit (unreadable value), visual check of the setting.
- **Sources:** our design.
- **Baseline:** `[ ]` no settings shape exists in `packages/core/src/plugin.ts` at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-11903 A setting and the design's removal

- **Parent / sub-features:** child of MKT-11900, children MKT-11903.1 (the removal), MKT-11903.2 (a reinstall), MKT-11903.3 (limits)
- **What it does:** Takes a design's settings with the design and never brings them back on a reinstall.
- **Rules and edge cases:**
  - 1. Removing a design removes its settings, on the rule in MKT-11100.
  - 2. Installing it again starts from the design's own defaults and the app never restores the old values.
  - 3. The app never keeps a copy of a removed design's settings.
  - 4. The app never shows an old value on the design's page after a reinstall.
  - 5. A page that used the design keeps its own values and the app never changes them.
  - 6. The app never counts removed settings.
  - 7. The app never asks whether to keep a design's settings when it is removed.
- **Data:** installed designs.
- **API and events:** none.
- **UI:** the design's page.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-11900.
- **Acceptance:**
  - [ ] Settings removed with the design.
  - [ ] Reinstall starts at defaults.
  - [ ] No copy kept.
  - [ ] Pages unchanged.
  - [ ] Nothing asked.
- **Test plan:** unit (settings after a removal and reinstall).
- **Sources:** our design.
- **Baseline:** `[ ]` no settings shape exists in `packages/core/src/plugin.ts` at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-11904 What a design's settings never do

- **Parent / sub-features:** child of MKT-11900, children MKT-11904.1 (no app settings), MKT-11904.2 (no counts), MKT-11904.3 (limits)
- **What it does:** Keeps a design's settings inside the design and out of the app's own choices.
- **Rules and edge cases:**
  - 1. A design's setting never changes the app's mode, its text size or its own tokens.
  - 2. A design's setting never changes a habit, a session or a page's stored values.
  - 3. The app never counts how often a setting is changed.
  - 4. The app never sends a design's settings with a page or with a report.
  - 5. The app never shows a design's settings in the app's search.
  - 6. The app never keeps a design's settings in the user's own profile.
  - 7. The help states in one sentence that a design's settings belong to that design on this device.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-11900.
- **Acceptance:**
  - [ ] App choices untouched.
  - [ ] Nothing else changed.
  - [ ] No counts.
  - [ ] Nothing sent.
  - [ ] Behaviour stated.
- **Test plan:** copy review, unit (app settings after a design change).
- **Sources:** our design.
- **Baseline:** `[ ]` no settings shape exists in `packages/core/src/plugin.ts` at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.

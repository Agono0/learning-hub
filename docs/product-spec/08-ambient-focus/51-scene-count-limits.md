# 08.51 Ambient focus: how many scenes a device can hold

Repo checked at commit 004f0399. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts`, `plugin-loader.ts` and `packages/core/src/focus-soundscape.ts`. Everything below is our design unless a Sources line says otherwise. Storage size limits are AMB-3700s; this covers counts.

### AMB-4900 A cap on installed scenes and packs

- **Parent / sub-features:** child of AMB-3700, children AMB-4900.1 (caps), AMB-4900.2 (message), AMB-4900.3 (limits)
- **What it does:** Caps how many scenes and packs a device holds, so the lists stay usable and the app stays fast on a phone.
- **Rules and edge cases:**
  - 1. A device holds at most 60 installed scenes and at most 20 installed sound packs.
  - 2. Installing beyond a cap is refused with one line naming the cap and the current count.
  - 3. Removing a scene frees its slot immediately.
  - 4. Bundled scenes and packs count toward the caps, since they take the same space (AMB-3703).
  - 5. A local pack loaded for preview counts toward the pack cap (AMB-4601).
  - 6. The caps are separate numbers, and one never borrows room from the other.
  - 7. A test asserts the caps apply to bundled and local packs as well as marketplace ones.
- **Data:** installed counts.
- **API and events:** none.
- **UI:** a count line in the storage screen.
- **Repo placement:** pack loader, storage view.
- **Dependencies:** AMB-3700.
- **Acceptance:**
  - [ ] 60 scenes, 20 packs.
  - [ ] Refusal names cap and count.
  - [ ] Removing frees a slot.
  - [ ] Bundled and local packs count.
- **Test plan:** unit (cap paths), integration (install at the cap).
- **Sources:** our design.
- **Baseline:** `[ ]` no count caps.
- **Arabic and RTL:** Counts use locale digits.

### AMB-4901 What happens at the cap

- **Parent / sub-features:** child of AMB-4900, children AMB-4901.1 (state), AMB-4901.2 (actions), AMB-4901.3 (limits)
- **What it does:** Keeps everything working at the cap except adding another scene, and points at the one action that helps.
- **Rules and edge cases:**
  - 1. At the cap, every installed scene plays, previews and can be paired normally (AMB-4200).
  - 2. The install action stays visible in the marketplace and explains the cap when used.
  - 3. The refusal offers one action: open the scene list to remove something.
  - 4. Nothing is removed automatically to make room, and no copy suggests a scene to remove.
  - 5. Sessions and records are unaffected by the cap.
  - 6. The cap is stated once in the storage screen and not repeated as a banner.
  - 7. A test asserts a session starts at the cap.
- **Data:** cap state.
- **API and events:** none.
- **UI:** a refusal with one action.
- **Repo placement:** storage view, pack loader.
- **Dependencies:** AMB-4900.
- **Acceptance:**
  - [ ] Everything except installing works.
  - [ ] Install visible, explains the cap.
  - [ ] One action to the scene list.
  - [ ] Nothing auto removed.
- **Test plan:** integration (at cap fixture), unit (no auto path).
- **Sources:** our design.
- **Baseline:** `[ ]` no cap state handling.
- **Arabic and RTL:** The refusal is translated.

### AMB-4902 Scenes a user cannot remove

- **Parent / sub-features:** child of AMB-4900, children AMB-4902.1 (minimum), AMB-4902.2 (state), AMB-4902.3 (limits)
- **What it does:** Keeps a usable minimum on the device, so a user cannot reach a state with no scene at all.
- **Rules and edge cases:**
  - 1. One bundled scene cannot be removed, and it is the minimal scene used as the fallback (AMB-3703 rule 3).
  - 2. The storage screen marks it as required, in one line, and offers no remove action for it.
  - 3. The required scene counts toward the cap, so removing everything else leaves one scene and 59 free slots.
  - 4. No other scene or pack is marked required.
  - 5. The required scene has no sound assets, so it works on any device.
  - 6. No copy calls the required scene a default or a favourite.
  - 7. A test asserts the required scene cannot be removed by any path.
- **Data:** required scene flag.
- **API and events:** none.
- **UI:** a required marker with no remove action.
- **Repo placement:** pack loader, storage view.
- **Dependencies:** AMB-4900, AMB-3703.
- **Acceptance:**
  - [ ] One required scene.
  - [ ] Marked, no remove action.
  - [ ] Counts toward the cap.
  - [ ] No sound assets.
- **Test plan:** unit (removal refusal), integration (remove all others).
- **Sources:** our design.
- **Baseline:** `[ ]` no required scene rule.
- **Arabic and RTL:** The marker is translated.

### AMB-4903 Counting scenes across devices

- **Parent / sub-features:** child of AMB-4900, children AMB-4903.1 (per device), AMB-4903.2 (sync), AMB-4903.3 (limits)
- **What it does:** Keeps the caps per device, since storage is per device even when the account is shared.
- **Rules and edge cases:**
  - 1. The caps apply per device, and a second device starts with its own counts.
  - 2. Installs are not synced between devices, so a scene installed on a phone is not installed on a tablet.
  - 3. A device's counts are shown on that device only, and no list shows another device's counts.
  - 4. Pairings and trims are per device, matching the counts (AMB-4200 rule 6).
  - 5. No copy says a scene is installed on all your devices.
  - 6. Removing a scene on one device never removes it on another.
  - 7. A test asserts two devices keep independent counts.
- **Data:** per device counts.
- **API and events:** none.
- **UI:** the storage screen on each device.
- **Repo placement:** pack loader, storage view.
- **Dependencies:** AMB-4900.
- **Acceptance:**
  - [ ] Caps per device.
  - [ ] Installs not synced.
  - [ ] No cross device list.
  - [ ] Removal is local.
- **Test plan:** unit (no sync path), integration (two device fixture).
- **Sources:** our design.
- **Baseline:** `[ ]` no cross device rules.
- **Arabic and RTL:** Not applicable beyond counts.

### AMB-4904 A cap and the marketplace

- **Parent / sub-features:** child of AMB-4900, children AMB-4904.1 (install sheet), AMB-4904.2 (honesty), AMB-4904.3 (limits)
- **What it does:** Tells a reader before they install that they are at a cap, rather than after they tap install.
- **Rules and edge cases:**
  - 1. The item page shows the device's current count against the cap for that kind, in one line.
  - 2. At the cap, the install action states that a scene must be removed first, before the tap.
  - 3. The line names the kind, so a scene cap is not confused with a pack cap.
  - 4. The line appears only when the count is within five of the cap, so it is not noise.
  - 5. The line never suggests which scene to remove.
  - 6. No copy says the user has too many scenes or should tidy up.
  - 7. A test asserts the line appears at cap minus five and not at cap minus six.
- **Data:** counts per kind.
- **API and events:** none.
- **UI:** a count line on the item page.
- **Repo placement:** marketplace client, storage view.
- **Dependencies:** AMB-4900.
- **Acceptance:**
  - [ ] Count against cap, per kind.
  - [ ] At cap, install states the need to remove.
  - [ ] Only within five of the cap.
  - [ ] No suggestion of what to remove.
- **Test plan:** unit (threshold), integration (item page at cap).
- **Sources:** our design.
- **Baseline:** `[ ]` no pre-install cap notice.
- **Arabic and RTL:** The line is translated; counts use locale digits.

### AMB-4905 What the caps do not promise

- **Parent / sub-features:** child of AMB-4900, children AMB-4905.1 (no expansion), AMB-4905.2 (wording), AMB-4905.3 (limits)
- **What it does:** Keeps the caps from reading as temporary or negotiable, and keeps them out of marketing.
- **Rules and edge cases:**
  - 1. No copy says the caps are temporary, generous or likely to grow.
  - 2. No copy offers a way to raise a cap.
  - 3. The caps are stated as numbers with no adjective.
  - 4. No copy compares the caps to another app's library size.
  - 5. No copy promises a cap will not change in a future version.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no storage screen string contains an adjective about the caps.
- **Data:** statement text.
- **API and events:** none.
- **UI:** the count lines in the storage screen.
- **Repo placement:** strings.
- **Dependencies:** AMB-4900.
- **Acceptance:**
  - [ ] No temporary wording.
  - [ ] No raise route.
  - [ ] Numbers only.
  - [ ] No comparison.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** Numbers use locale digits.

# 10.92 Card styling stays with the app

Header: repo read at branch head `b954acab` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns a refusal and the small latitude around it: card templates do not take custom CSS, and what an author can tune instead. Note types and their fields are `18-note-types-and-templates.md`; the same refusal on the forms side is `../14-forms-sites-automations/89-a-forms-own-branding.md` (FBR-004's family).

Read in the tree before writing:

- `18-note-types-and-templates.md` for the template model
- `../14-forms-sites-automations/89-a-forms-own-branding.md` for the sibling refusal

### CCS-001 Templates pick from stated themes and never take raw CSS, and the card stays readable in both app themes

- **Parent / sub-features:** note-type rendering in 18's file.
- **What it does:** A note type chooses among a small stated set of card themes: type scale, alignment, and an accent from the app's palette. Raw CSS is not accepted, stored or rendered.
- **Rules and edge cases:**
  - 1. The themes are the whole surface: three type scales, left or start-aligned or centered text, and the accent, because every added knob is a card that breaks on a screen the author never tested.
  - 2. Raw CSS is refused at the editor with the reason and a pointer to the themes, never accepted-and-sanitized, because a sanitizer is a promise to keep up with the web forever (the same call as FBR-004's family on forms).
  - 3. Cards render correctly in the app's light and dark modes with any theme choice; the accent comes from a palette with tested contrast pairs, because an author-picked color that vanishes in dark mode is a bug shipped to every learner.
  - 4. Right-to-left decks get mirrored alignment by default, and the center choice is direction-neutral, because an alignment that fights the script is not a style, it is a defect.
  - 5. Imported decks with their own styling (13's family) render in the nearest stated theme with the original styling dropped and the import report saying so, because honoring foreign CSS is raw CSS by the back door.
  - 6. Media (images, audio buttons) keeps the app's own sizing rules under every theme, because a theme is a type-and-color choice, never a layout language.
  - 7. A test renders every theme in both modes and both directions and asserts the contrast floor holds.
- **Data:** the theme choice rides the note type's settings JSON (`new` key inside the existing template record; no column, no migration).
- **API and events:** none.
- **UI:** the theme picker in the note-type editor; the refusal line where a CSS box would be.
- **Repo placement:** the picker beside the template editor (`apps/web`, `new` panel); the renderer's theme map in the study surface (`new` map).
- **Dependencies:** 18's family; 13's import family; FBR-004's family for the shared refusal stance.
- **Acceptance:**
  - [ ] Themes cover scale, alignment and accent only; raw CSS is refused with the reason.
  - [ ] Contrast holds across modes and directions; imports drop foreign styling and say so.
- **Test plan:** the four-way contrast render test; an import-styling-drop test.
- **Sources:** our design; the refusal mirrors the forms-side stance.
- **Baseline:** [ ] verify the note-type settings JSON's shape before adding the key.
- **Arabic and RTL:** the picker labels are translated; the alignment choices mirror with the deck's direction.

### CCS-002 The refusal is restated wherever an author would expect CSS, with the alternative named

- **Parent / sub-features:** CCS-001.
- **What it does:** The template editor, the import report and the help text each state the refusal in one line and name the themes as the answer, so the author hears it once at the moment of wanting.
- **Rules and edge cases:**
  - 1. The line is the same sentence in all three places, because three wordings of one rule read as three rules.
  - 2. The line names what themes can do, not only what is refused, because a refusal with a door is a feature and a refusal without one is a wall.
  - 3. The product never tracks requests for CSS as a backlog signal through this surface; the refusal is a stance, not a waitlist.
- **Data:** none.
- **API and events:** none.
- **UI:** the line in the three surfaces.
- **Repo placement:** one shared string (`new` copy constant) used by all three.
- **Dependencies:** CCS-001.
- **Acceptance:**
  - [ ] One sentence, three surfaces, the alternative named.
- **Test plan:** a copy-presence test on each surface.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** the shared sentence is localized once and reused.

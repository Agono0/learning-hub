# Section 5 Arabic: the MSA normalisation is retired

**Retired 2026-12-07.** This file used to be a plan titled "Section 5 Arabic: Egyptian to Modern
Standard Arabic": a table of 83 key rows across five lanes (`s5-reading-pen`, `s5-reading-welcome`,
`s5ink-layers`, `s5-reading-callers`, `a15-route-titles`) giving the Egyptian form each row removed
and the MSA form it put in.

That plan pointed against the owner's decision of 2026-12-07 11:42: **all Arabic in this app is
Egyptian dialect, not Modern Standard Arabic.** A checked-in plan that reads as an instruction is how
a lane converts in the wrong direction a second time, so the table is gone. What it recorded is
below, because the record is worth keeping and the plan was not.

## What was measured before it was retired

Measured against the tree at the time of retirement, row by row, not sampled:

- **83 rows** in the table.
- **81** still carried exactly the table's MSA form. Those are the lanes this document had converted.
- **2** had drifted since: `s5ink.layers.hiddenBanner` and `s5ink.ink.heavy`, both rewritten later for
  other reasons and neither still the table's MSA text.
- **0** had already been converted back, and **0** were missing from the catalogs.

## What changed in the same commit

- The 81 rows are back in Egyptian. Where the table recorded the Egyptian form it removed, that form
  is what was restored, so the conversion is a restoration and not a new translation.
- The 2 drifted rows were converted by hand: the sentence each one carries now was kept, and only its
  register moved.
- `route.title.reading.highlights` stays **تظليلات القراءة**. The table changed it from «تمييزات
  القراءة», but that change was vocabulary, not register: تظليل is the app's own word for a highlight
  (the lane catalogs use it thirty times against one use of تمييز), so restoring the older word would
  have made the route title disagree with every panel behind it.
- The headers of `s5-reading-pen.ar.ts` and `s5-reading-welcome.ar.ts` said "Arabic is short, plain
  Modern Standard Arabic". They now say Egyptian dialect, which is what the app's Arabic is.

## For the next lane

The register rule and the glossary are the source of truth, not this file. If a lane's Arabic needs
converting, convert it toward Egyptian, and measure the keys against the tree before assuming which
direction they are in - the split is rarely uniform, which is exactly what the measurement above
found.

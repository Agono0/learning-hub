# Standard behaviors the generator repeated in every topic file

The generator gave every topic file four stock sub-entries - **Style choices**,
**Scope**, **Reset** and **Screen readers** - with the same rules in each file
(1,653, 1,349, 1,653 and 1,321 occurrences across 1,932 files). They are stated
once here, and the topic files point at this page instead. The rules below are
the ones the generator repeated.

## Style choices

1. The choice persists per device unless the manifest says `account` scope.
2. A preview shows each choice before it is applied.
3. Every choice works by keyboard.
4. Values are proposals until a design pass fixes them.

## Scope

1. The scope is stated in the row's description, not implied by the section.
2. A device-scope setting is excluded from sync by construction (SET-004).
3. A setting that affects other people says so before it applies (SET-007).

## Reset

1. One labeled button restores the defaults of its own section only.
2. It needs no confirmation.
3. Other options stay unchanged.
4. Reset is local; it never reaches another device's device-scope values.

## Screen readers

1. State and controls are announced, not only drawn.
2. Labels localize through the catalog; no literal strings in the row.
3. The row is reachable and operable by keyboard.
4. Errors and disabled states announce why.

## What is not here

Each stock entry also carried a one-line "what it does" that was specific to
its topic ("keep as typed or convert", "one action restores defaults"). That
line stays in the topic file, on the entry it belonged to. A topic whose only
entries were these four keeps one entry so the file is not empty.

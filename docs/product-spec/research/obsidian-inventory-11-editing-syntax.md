# Obsidian Editing and formatting syntax — docs-only research chunk

Area: Obsidian → Editing/formatting syntax (chunk 6 in the extended Obsidian series; Markdown flavor, callouts, footnotes, math, Mermaid, comments, code blocks). Claim tags: `[V]` source-verified, `[D]` dated/version-bound, `[I]` inferred, `[U]` unknown.

## 1. Sources and fetch measurements

All times measured with the shell `date` command around the call on 2026-11-29 ~00:49 EET; not estimated.

| #   | URL                                                                                                                                                                       | Status                                                                                                                           | Measured time                                       |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| E1  | https://help.obsidian.md/syntax                                                                                                                                           | Fetched (Basic formatting syntax)                                                                                                | 805 ms wall clock, 5-URL batch (E1–E3 + 2 failures) |
| E2  | https://help.obsidian.md/advanced-syntax                                                                                                                                  | Fetched (Advanced formatting syntax)                                                                                             | same batch as E1                                    |
| E3  | https://help.obsidian.md/callouts                                                                                                                                         | Fetched (Callouts)                                                                                                               | same batch as E1                                    |
| E4  | https://help.obsidian.md/obsidian-flavored-markdown                                                                                                                       | Fetched (Obsidian Flavored Markdown)                                                                                             | 644 ms wall clock, two-URL call with one failure    |
| —   | https://help.obsidian.md/footnotes, /math, /diagrams, /editing-and-formatting/footnotes, /editing-and-formatting/math, /editing-and-formatting/obsidian-flavored-markdown | INACCESSIBLE: CRAWL_NOT_FOUND — these topics live as sections inside E1/E2, not as standalone pages (729 ms batch + the E4 call) | see left                                            |
| —   | https://help.obsidian.md/comments                                                                                                                                         | INACCESSIBLE: CRAWL_EMPTY_CONTENT — comments are a section of E1                                                                 | part of the 729 ms batch                            |

## 2. Markdown flavor [V E4]

- Obsidian combines flavors: it supports CommonMark, GitHub Flavored Markdown, and LaTeX. [V E4]
- Obsidian does NOT render Markdown inside HTML elements — an intentional design choice for performance and parser complexity. [V E4]
- Documented Obsidian-specific extensions beyond CommonMark/GFM: `[[Link]]`, `![[Link]]` embeds, `![[Link#^id]]` block references, `^id` block definitions, `[^id]` footnotes, `%% %%` comments, `~~ ~~` strikethrough, `== ==` highlights, fenced code blocks, `- [ ]`/`- [x]` tasks, `> [!note]` callouts, tables. Docs note some of these (internal links, comments, highlights) are Obsidian-specific and may show as plain text in other apps. [V E4]

## 3. Basic formatting syntax [V E1]

- Paragraphs: blank line separates paragraphs; adjacent spaces/newlines collapse in Reading view and Publish; `&nbsp;`/`<br>` HTML prevents collapsing. A "Strict line breaks" editor setting changes single-Enter behavior: single return joins lines; two trailing spaces = `<br>`; double return = new paragraph. `Shift+Enter` inserts a line break. [V E1]
- Headings: up to six `#` levels, reflected in the Outline. [V E1]
- Inline styles: bold `**`/`__`, italic `*`/`_`, strikethrough `~~`, highlight `==`, combined forms; backslash escapes force plain text. Highlights support six colors by appending a color emoji after the opening `==` (red/orange/yellow/green/blue/purple); without an emoji the theme default is used; the formatting menu and Live Preview swatch can set colors. [V E1]
- External links `[text](url)`; spaces must be `%20`-escaped or the URL wrapped in `< >`. External images use `!` prefix; dimensions via `|640x480` or width-only `|100` (aspect preserved). [V E1]
- Quotes with `>`; adding `[!info]` as the first line turns a quote into a callout. [V E1]
- Lists: unordered `-`/`*`/`+`; ordered `1.` or `1)`; task lists `- [ ]`/`- [x]`, toggleable in Reading view, and ANY character inside the brackets marks a custom task state (examples `[?]`, `[-]`); lists nest freely with Tab/Shift-Tab. [V E1]
- Horizontal rule: three or more `*`/`-`/`_`, optionally space-separated. [V E1]
- Code: inline with single backticks (double backticks to include a backtick); fenced blocks with 3+ backticks or tildes, or Tab/4-space indentation; language code after the fence enables syntax highlighting via Prism (docs link prismjs.com); Source mode and Live Preview do not support PrismJS and may highlight differently. Nested code blocks require the outer fence to use MORE fence characters or a different fence type. [V E1]
- Footnotes: `[^id]` references with `[^id]: text` definitions; named footnotes render as numbers; multi-line footnotes via two-space indentation; inline footnotes `^[...]` (caret outside the brackets) work in Reading view only, not Live Preview; a "Footnotes view" lists all footnotes in a note. [V E1]
- Comments: `%%inline%%` and block comments (line starting with `%%` until the next `%%`, can contain blank lines and Markdown); hidden in Reading view; an unclosed block comment hides the rest of the note; escape as `\%\%` or code span; Obsidian-specific — use HTML comments for other apps. [V E1]
- Escaping: backslash before `* _ # ` | ~`and before the period in`1\.` to suppress list formatting. [V E1]

## 4. Advanced formatting syntax [V E2]

- Tables: `|` columns and a header separator row (at least two hyphens per column); outer pipes optional; Live Preview right-click adds/deletes/sorts/moves rows and columns; an "Insert Table" command exists; alignment via colons in the header row; basic formatting works inside cells; literal pipes inside cells need `\|` (relevant for aliased links and image sizing). [V E2]
- Diagrams: Mermaid via a `mermaid` code block; docs link flow charts, sequence diagrams, timelines and the Mermaid Live Editor. Nodes become internal links with the `internal-link` class (note names with special characters need quotes); diagram links do NOT appear in Graph view. [V E2]
- Math: MathJax with LaTeX notation; `$$` blocks and inline `$...$`; docs link the MathJax tutorial and the TeX/LaTeX extension list. [V E2]

## 5. Callouts [V E3]

- Syntax: first line of a blockquote is `[!type]`; the type identifier (case-insensitive) sets color and icon; unsupported types fall back to `note`. Supported natively on Publish. [V E3]
- Title defaults to the type identifier in title case; custom title text follows the identifier; body can be omitted for a title-only callout. Foldable with `+` (expanded default) or `-` (collapsed default). Callouts nest multiple levels. [V E3]
- "Insert callout" command inserts a default `[!note]` (cursor lands in the name field) and wraps existing selected content (lists, code blocks, etc.) when text is selected; in Live Preview, right-click the callout name to change type. [V E3]
- Custom callouts via CSS snippets/community plugins: `.callout[data-callout="..."]` with `--callout-color` and `--callout-icon` (Lucide ID or SVG); more CSS variables documented on the developer docs; a warning notes Obsidian updates its bundled Lucide version periodically. [V E3]
- Supported types with documented aliases: note; abstract (summary, tldr); info; todo; tip (hint, important); success (check, done); question (help, faq); warning (caution, attention); failure (fail, missing); danger (error); bug; example; quote (cite). [V E3]

## 6. Overlap notes

- Links chunk: wikilinks/markdown links, embeds, and block references are owned there; listed here only as flavor extensions. [V E4]
- Properties chunk: frontmatter interacts with templates (covered there); nothing new here.
- Publish chunk: callouts being Publish-native and the space-collapse behavior on Publish are cross-referenced, not re-derived. [V E3, E1]
- Search chunk: the task states (`- [?]`, `[-]`) are what `task:`/`task-todo:`/`task-done:` operate over. [V E1]
- Graph chunk: the "diagram links don't show up in Graph view" caveat is new and recorded here. [V E2]
- Notion/AppFlowy chunks: callout and markdown-dialect concepts overlap; no cross-product claims. [I]

## 7. Proposed Learning Hub design hints (proposal — NOT Obsidian documentation)

- Data model hint (proposal): a Markdown dialect profile declaring which extensions are active (wikilinks, embeds, block refs, footnotes, comments, highlights, tasks, callouts, tables), so render and parse stay consistent. [I]
- Data model hint (proposal): comments as inline spans vs block ranges with a well-defined "unclosed block" rule. [I]
- Data model hint (proposal): callouts as a typed container block (type, title, fold state, children) with a case-insensitive type registry and a fallback type. [I]
- Data model hint (proposal): custom task states as arbitrary single characters in the checkbox position. [I]
- Data model hint (proposal): diagram and math as specialized code blocks tagged by language (`mermaid`, `math`/`$$`). [I]

## 8. Proposed acceptance checks (proposed tests only)

- [ ] A line starting with `%%` hides content through the next `%%`; an unclosed marker hides the note remainder in reading mode.
- [ ] `> [!warning]- title` renders collapsed by default; `+` renders expanded.
- [ ] An unknown callout type renders as the `note` type; identifiers are case-insensitive.
- [ ] `- [?]` renders as a completed/custom task state.
- [ ] `^[inline footnote]` renders in reading mode and is flagged unsupported in live-editing mode.
- [ ] A ```mermaid fenced block renders a diagram; a node with `internal-link` class acts as a note link but is excluded from the graph.
- [ ] `$$...$$` and inline `$...$` render MathJax.
- [ ] A table header row with fewer than two hyphens per column does not render as a table.
- [ ] `\|` inside a table cell renders as a literal pipe.
- [ ] With strict line breaks enabled, a single Enter joins lines; two trailing spaces produce a line break.

## 9. Unknown / not covered

- The bundled Prism and Mermaid versions are not stated on these pages (the callouts page only notes Lucide is updated periodically). [U]
- Whether highlight colors are a recent addition is not stated; no version bound documented. [U]

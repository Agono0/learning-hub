# Obsidian Web Clipper — docs-only research chunk

Area: Obsidian → Web Clipper (chunk 9). Claim tags: `[V]` source-verified, `[D]` dated/version-bound, `[I]` inferred, `[U]` unknown.

## 0. Overlap correction (requested by peer, re chunk 7)

In chunk 7 (Tags/Folders/Bookmarks/Outline), the Aliases section (§6) and the rename/delete/open-files-outside-vault entries in §3 repeat material owned by the originally delivered links chunk (chunk 1 of the series). Those entries are NOT unique credit toward the line target; treat them as cross-reference only. The unique content of chunk 7 is: tag format/nesting/casing rules, Tags view options, File explorer operations and delete policies, Bookmarks item types and groups, and Outline behavior.

## 1. Sources and fetch measurements

All times measured with the shell `date` command around the call on 2026-11-29 ~00:51 EET; not estimated.

| #   | URL                                                                                                                            | Status                                                                                                   | Measured time                                               |
| --- | ------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| W1  | https://help.obsidian.md/web-clipper                                                                                           | Fetched (Introduction)                                                                                   | 916 ms wall clock, 5-URL batch (W1, W3, W4, W5 + 1 failure) |
| W2  | https://help.obsidian.md/web-clipper/capture                                                                                   | Fetched (Clip web pages; correct slug found via search)                                                  | 588 ms wall clock, single-URL call                          |
| W3  | https://help.obsidian.md/web-clipper/templates                                                                                 | Fetched (Templates)                                                                                      | part of W1 batch                                            |
| W4  | https://help.obsidian.md/web-clipper/variables                                                                                 | Fetched (Variables)                                                                                      | part of W1 batch                                            |
| W5  | https://help.obsidian.md/web-clipper/filters                                                                                   | Fetched (Filters)                                                                                        | part of W1 batch                                            |
| W6  | https://help.obsidian.md/web-clipper/reader                                                                                    | Fetched (Reader)                                                                                         | 1015 ms wall clock, 5-URL batch (W6–W8 + 2 failures)        |
| W7  | https://help.obsidian.md/web-clipper/interpreter                                                                               | Fetched (Interpreter)                                                                                    | part of W6 batch                                            |
| W8  | https://help.obsidian.md/web-clipper/logic                                                                                     | Fetched (Logic / Knap)                                                                                   | part of W6 batch                                            |
| W9  | https://help.obsidian.md/web-clipper/highlight                                                                                 | Fetched (Highlighter)                                                                                    | 553 ms wall clock, 3-URL batch with 2 failures              |
| W10 | https://help.obsidian.md/web-clipper/troubleshoot                                                                              | Fetched (Troubleshoot)                                                                                   | 562 ms wall clock, 3-URL batch with 2 failures              |
| —   | https://help.obsidian.md/web-clipper/clip-web-pages, /clip, /highlighter, /clip-pages, /getting-started, /clip-web-page, /save | INACCESSIBLE: CRAWL_NOT_FOUND (wrong slug guesses across the batches above; correct slugs are W2 and W9) | see per-batch timings                                       |
| —   | two `web_search` calls to resolve the capture-page slug                                                                        | first returned zero results, second resolved it                                                          | 206 ms and 229 ms                                           |

## 2. What Web Clipper is [V W1]

- Free browser extension that highlights pages and saves web content to the vault; builds for Chromium browsers, Firefox + Firefox Mobile, Safari (macOS/iOS/iPadOS via App Store), Edge. [V W1]
- Privacy: saves content locally; "Your data is not collected, and we do not gather any usage metrics"; code is open source and auditable (github.com/obsidianmd/obsidian-clipper). [V W1]

## 3. Clipping flow [V W2]

- Open via toolbar icon, hotkeys, or context menu; save with "Add to Obsidian". [V W2]
- Capture precedence: custom template if present → current selection (`Ctrl/Cmd+A` for the whole page) → highlights → otherwise automatic main-content extraction. [V W2]
- Images are NOT downloaded; they link to web URLs (no offline access, rot risk). Obsidian has a "Download attachments for current file" command (hotkey-mappable) to localize images later. [V W2]
- Extension hotkeys: Open clipper `Cmd/Ctrl+Shift+O`, Quick clip `Opt/Alt+Shift+O`, Toggle highlighter `Opt/Alt+Shift+H`, Toggle reader `Opt/Alt+Shift+R`; remappable in extension settings except on Safari. [V W2]
- Extension UI: header (template switcher, page variables via More, highlighter, reader, embed-into-page, settings), properties preview (metadata that will be saved as Obsidian properties), note content preview, footer (Add to Obsidian, vault dropdown, folder field, Interpreter). [V W2]

## 4. Highlighter [V W9]

- Highlights persist per page (visible when returning to the page) and can be saved to Obsidian; works on live pages and in Reader; activation via icon, keyboard shortcut, or context menu; when active, any selected text/images/elements are added. [V W9]
- Three insert modes that change the `{{content}}` variable: merge highlights into page content with `==highlight==` markers, replace content with the highlight list only, or do nothing. Highlights are also available separately via `{{highlights}}`. [V W9]
- A Highlights page (Settings → Highlighter) lists and searches all highlights; export to `.json` from Settings or the Highlights page. [V W9]

## 5. Reader [V W6]

- Built-in reading mode stripping clutter to the main article; activate via book icon, shortcut, or context menu; the extension button can be configured to open Reader in one click (General → Behavior → Open behavior). [V W6]
- Reading view shows title, author, publication date, source domain, preserved images/formatting, a heading outline sidebar, syntax-highlighted code blocks, and footnote popovers. [V W6]
- Customization settings: font (system fonts), font size, line height, line width, light/dark appearance, theme colors, custom CSS. [V W6]

## 6. Templates [V W3]

- Templates auto-capture and organize page metadata; managed in extension settings (New template, duplicate, autosave); import/export as `.json`, or copy to clipboard. Example templates live in the kepano/clip-templates repo. [V W3]
- Behavior per template: create a new note, add to an existing note (top or bottom), or add to daily note (top or bottom; requires the Daily notes plugin). [V W3]
- Triggers auto-select a template by URL or schema.org data: simple matching is URL-prefix; regex matching wraps a pattern in `/.../` (escape special characters); schema matching uses `schema:` prefix with optional value (`schema:@Recipe`, `schema:@Recipe.name`, `schema:@Recipe.name=Cookie`). First matching template in the ordered list wins; the first template is the fallback for unmatched pages; drag to reorder. [V W3]
- Per-template Interpreter context can be defined when Interpreter is enabled. [V W3]

## 7. Variables [V W4]

- Usable in note name, note location, properties, and note content; modifiable with filters; the extension's `...` menu shows current page variables. Five types: [V W4]
- Preset: `{{author}}`, `{{content}}` / `{{contentHtml}}` (article, highlights, or selection; Markdown/HTML), `{{date}}`, `{{description}}`, `{{domain}}`, `{{favicon}}`, `{{fullHtml}}`, `{{highlights}}` (text + timestamps), `{{image}}`, `{{language}}`, `{{model}}` / `{{modelId}}` / `{{modelProvider}}`, `{{published}}`, `{{selection}}` / `{{selectionHtml}}`, `{{site}}`, `{{title}}`, `{{time}}`, `{{url}}`, `{{words}}`. [V W4]
- Prompt: `{{"natural language prompt"}}` (double quotes distinguish prompts); require Interpreter; post-process with filters; documented tradeoff: slower, cost/privacy depend on provider, replaced only after Interpreter runs; recommended for inconsistent cross-site formats (example: book sites) rather than consistent structures. [V W4]
- Meta: `{{meta:name:description}}`, `{{meta:property:og:title}}` for meta elements incl. Open Graph. [V W4]
- Selector: `{{selector:cssSelector?attribute}}` (text content by default; `?src`/`?href` style attribute access), `{{selectorHtml:cssSelector}}` for HTML; multiple matches return an array for array filters; usable directly in template logic (for/if/set). [V W4]
- Schema.org: `{{schema:@Type:key}}`, nested keys, whole arrays, indexed access `arrayKey[0]`, per-item property `arrayKey[*].property`, and type-less shorthand (`{{schema:author}}` = first match in any type). [V W4]

## 8. Filters [V W5]

- Applied as `{{variable|filter}}`, chainable in order, work on all variable types. [V W5]
- Dates: `date` (day.js format, optional input format), `date_modify` (`"+1 year"`), `duration` (ISO 8601 or seconds → `HH:mm:ss` tokens). [V W5]
- Text: `camel`, `capitalize`, `decode_uri`, `encode_uri`, `indent`, `kebab`, `lower`, `pascal`, `replace` (multi-pair, escaping, JS regex with flags g/i/m/s/u/y), `safe_name` (conservative default; `:windows|mac|linux` for OS rules), `snake`, `title`, `trim`, `truncate` / `truncatewords` (custom suffix), `unescape`, `uncamel`, `upper`. [V W5]
- Markdown formatting: `blockquote`, `bold`/`italic` (marker choice), `callout` (type/title/foldState), `code` / `code_block`, `comment`, `embed` (strings/arrays/objects → `![[...]]`), `escape_md`, `footnote` (arrays/objects → footnote definitions), `fragment_link` (text-fragment URLs), `h1`–`h6`, `hard_break`, `highlight` (color option), `hr` (before/after/both), `image`, `link`, `list` (bullet/task/numbered/numbered-task), `math` / `math_block`, `strike`, `table` / `table_pretty`, `wikilink`. [V W5]
- Numbers: `calc` (`+ - * / **` or `^`; returns input on invalid/non-finite), `length` (strings/arrays/object keys), `number_format` (decimals + separators; returns text), `round` (recursive over arrays/objects; numeric strings convert; invalid input preserved). [V W5]
- HTML: `html_to_json` (tag/attributes/children tree), `markdown` (HTML → Obsidian Flavored Markdown), `remove_attr`, `remove_html` (elements + content), `remove_tags` (tags only), `replace_tags`, `strip_attr` (all attributes, keep-list), `strip_md` (alias `stripmd`; strips all Markdown, removes tables/footnotes/images/HTML), `strip_tags` (all tags, keep-list). [V W5]
- Arrays/objects: `compact` (removes null/empty strings, keeps 0/false), `first`/`last` (null on empty), `join`, `map` (arrow syntax, nested properties, object literals, string literals; built-in filters NOT usable inside map), `merge`, `nth` (CSS nth-child syntax incl. group patterns `nth:1,2,3:5`), `object` (array/keys/values), `parse_json`, `reverse`, `slice` (negative indices, exclusive end), `sort` (asc/desc, object property), `split` (string or regex separator), `sum` (skips non-numbers, object property), `template` (`${var}` interpolation, `${str}` for map string literals), `unique` (primitives, objects, object values keep-last-key), `where` (strict type match, dotted paths). [V W5]
- YAML: `yaml` (strings always quoted; block style default, `yaml:flow`), `yaml_property` (named property with indentation). [V W5]

## 9. Logic (Knap) [V W8]

- Template logic syntax is called Knap (open-source, github.com/obsidianmd/knap): `{% if %} / {% elseif %} / {% else %}`, comparison operators `== != > < >= <= contains`, logical `and/&&`, `or/||`, `not/!` with complete expressions on each side; truthiness: `false`, `null`, `undefined`, `""`, `0`, and `[]` are falsy. [V W8]
- `{% set %}` assigns variables (other variables, literals, filtered expressions, selector results) for later logic/output. [V W8]
- Fallbacks: `??` chains (`{{title ?? headline ?? "No title"}}`); filters bind tighter than `??`, so `{{title|upper ?? "UNTITLED"}}` filters first — use parentheses to filter the fallback. [V W8]
- Loops: `{% for %}` over schema arrays, selector results, or set variables; `loop` object (`index`, `index0`, `first`, `last`, `length`); legacy `<item>_index` 0-indexed variable; bracket indexing for arrays and object properties; nesting supported. [V W8]
- Evaluation order: template logic (if/for/set/variables) runs FIRST, prompt variables run after — prompts can be built dynamically but prompt results cannot be used in conditionals/loops. [V W8]

## 10. Interpreter [V W7]

- Natural-language processing of page data via language models: extract fragments, summarize/explain, convert formats, translate. Enabled per-provider in settings; when enabled and the template has prompt variables, an Interpreter section appears above "Add to Obsidian" with model picker and an "interpret" button. [V W7]
- One request sends the page context plus ALL prompts in the template; can take milliseconds to 30+ seconds depending on model and data. [V W7]
- Context: defaults to full page HTML; overridable globally and per template, e.g. `{{selectorHtml:#main}}`; HTML filters (`remove_html`, `strip_tags`, `strip_attr`) trim context to speed up. [V W7]
- Privacy: requests go directly to the chosen provider; Obsidian "does not gather or store any data about your requests"; third-party terms apply. [V W7]
- Preset providers listed: Anthropic, Azure OpenAI, DeepSeek, Google Gemini, Hugging Face, Meta, Ollama, OpenAI, OpenRouter, Perplexity, xAI Grok; docs recommend small models (Claude Haiku, Gemini Flash, 3B/8B Llama, OpenAI Mini series). Custom providers/models via chat-completions base URL. [V W7]
- Local models: Ollama documented end-to-end — no API key, model ID must match exactly, `OLLAMA_ORIGINS` must include the browser extension scheme or the server returns 403, and the default 2048-token context "will silently fail and return irrelevant results" on long pages (raise `num_ctx` or trim context). [V W7]

## 11. Troubleshooting [V W10]

- Content extraction uses Defuddle (open source); missing content → select text, highlight, or a custom template to bypass. [V W10]
- "No content appears in Obsidian": check developer console, vault NAME (not path) match, folder format. [V W10]
- Linux: Obsidian URI protocol must be registered (Firefox may need browser-level registration; Flatpak needs the `x-scheme-handler/obsidian` desktop value changed). Clipboard access passes data to Obsidian: Wayland focus/clipboard rules for Hyprland and Sway given, XWayland fallback, Flatpak override commands. [V W10]
- Support: official Discord channel and GitHub repo for bugs. [V W10]

## 12. Overlap notes

- Daily notes chunk: the "add to daily note" behavior depends on that plugin; only the requirement is stated here. [V W3]
- Properties chunk: clipped metadata is saved as Obsidian properties; `yaml`/`yaml_property` filters format them. [V W4, W5]
- Editing syntax chunk: the Markdown filters emit exactly those constructs (callouts, highlights, comments, wikilinks, tables). [V W5]
- Obsidian URI is referenced by troubleshooting for Linux protocol registration; the URI chunk is separate in this series. [V W10]
- Interpreter variables `{{model}}`/`{{modelId}}`/`{{modelProvider}}` tie the Variables page to the Interpreter page. [V W4]
- Notion Web Clipper / AppFlowy equivalents were covered in those inventories; no cross-product claims. [I]

## 13. Proposed Learning Hub design hints (proposal — NOT Obsidian documentation)

- Data model hint (proposal): a clip pipeline with explicit precedence — custom template → selection → highlights → auto-extraction. [I]
- Data model hint (proposal): clip templates as (trigger rules, behavior target, variable bindings, optional interpreter context), with URL-prefix, regex, and schema.org trigger kinds and first-match-wins ordering. [I]
- Data model hint (proposal): a typed variable system (preset/prompt/meta/selector/schema) plus a composable filter chain with JS-regex support. [I]
- Data model hint (proposal): template logic evaluated before LLM prompt variables, so prompt results are terminal values. [I]
- Data model hint (proposal): highlights as per-URL persisted annotations with text and timestamps, exportable as JSON. [I]
- Data model hint (proposal): remote-image-by-default with an explicit "download attachments" localization command. [I]

## 14. Proposed acceptance checks (proposed tests only)

- [ ] With a selection present, the clip uses the selection instead of auto-extraction.
- [ ] A template whose trigger regex matches the URL is auto-selected; unmatched pages use the first template.
- [ ] `{{selector:img.hero?src}}` returns the attribute; multiple matches return an array usable with `join`.
- [ ] `{{schema:author[*].name}}` returns all author names.
- [ ] `{% set slug = title|lower %}` is usable in later `{{slug}}` output.
- [ ] `{{title ?? "Untitled"}}` falls back when title is empty; filters bind before `??`.
- [ ] A prompt variable is evaluated after template logic; its result cannot feed an `{% if %}`.
- [ ] Clipped images remain remote URLs until a localize-attachments command runs.
- [ ] An Ollama provider without an API key works once extension origins are allowed; exceeding context degrades silently (documented behavior to guard against).

## 15. Unknown / not covered

- Extension version numbers and per-browser feature parity beyond the Safari hotkey note are not stated. [U]
- Whether highlights sync between browsers/machines is not stated (they are saved per page; storage location is not described). [U]
- The Troubleshoot page tail beyond the Linux section was not fully read (fetched page cut at ~3,500 characters shown). [U]

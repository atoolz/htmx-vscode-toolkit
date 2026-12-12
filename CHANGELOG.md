# Changelog

## Unreleased

### New Features

- Add htmx 4 support, enabled with the new `htmxIntelliSense.htmxVersion` setting (`"2"` by default, `"4"` for htmx 4). Data sourced from [four.htmx.org](https://four.htmx.org) and the htmx 4 source
- htmx 4 attributes: `hx-action`, `hx-method`, `hx-query`, `hx-config`, `hx-status:<code>`, `hx-ignore`, `hx-morph-skip`, `hx-morph-skip-children`, new `hx-disable` semantics, and core extension attributes (`hx-sse:connect`, `hx-sse:close`, `hx-ws:connect`, `hx-ws:send`, `hx-multipart:connect`, `hx-multipart:close`, `hx-preload`, `hx-pending`, `hx-head`, `hx-live`, `hx-targets`, `hx-ptag`, `hx-browser-indicator`, `hx-nonce`, `hx-prompt`)
- htmx 4 `:inherited` / `:append` attribute modifiers: parsing, hover explanations and completions after `:`; names written with the `-` meta character are recognized
- htmx 4 `hx-on::<event>` shorthand and extended `hx-on="event -> code"` form; htmx 4 core and extension event names
- htmx 4 swap styles (`innerMorph`, `outerMorph`, `outerSync`, aliases) and camelCase swap modifiers; htmx 4 trigger modifiers (`prevent`, `stop`, `halt`, `capture`, `passive`, `root`, `rootMargin`, `threshold`)
- htmx 4 value completions for extended selectors (`findAll`, `document`, `window`, `host`), `hx-method`, `hx-config` and `hx-status:<code>` keys
- htmx 4 migration diagnostics: removed/renamed attributes, bare `hx-disable`, htmx 2 event names in `hx-on`, `show:<selector>:<position>` syntax, `focus-scroll`, `queue:` trigger modifier, `mode` in `hx-config`, invalid status codes, unknown or ineffective modifiers, invalid `hx-method` values
- Hover documentation for the htmx 4 `<hx-partial>` tag
- Diagnostics are recomputed when `htmxIntelliSense` settings change

### Bug Fixes

- Diagnostics no longer validate `hx-*` names inside HTML comments
- Tag names such as `<hx-partial>` are no longer reported as unknown attributes

## 0.2.2 (2026-05-16)

### Packaging

- Exclude `test-fixtures/`, `.github/`, demo GIFs, and banner from the published `.vsix` (package size 1.58 MB to ~110 KB)
- Attach a `.vsix` asset to GitHub releases for manual / offline install

### Documentation

- Rewrite Installation section: Extensions view as the recommended path, `code` CLI troubleshooting, and manual `.vsix` install steps
- Fix broken `CONTRIBUTING.md` link in README

## 0.2.1 (2026-03-22)

### Bug Fixes

- Fix debounce timer leak on extension deactivation (dispose clears pending timers)
- Fix hx-sync test assertions to match updated completion labels (this:drop, this:abort)
- Remove fabricated htmx:send-abort event (duplicate of htmx:abort)
- Add hover support for hx-on-- JSX variant (e.g. hx-on--click)
- Add missing htmx-1-compat extension to extensions data

## 0.2.0 (2026-03-22)

### Bug Fixes

- Fix diagnostics firing on hx-* attributes inside HTML comments, script, and style content
- Fix valueRange calculation using quote position instead of fragile indexOf
- Fix isInScriptOrStyle suppressing completions after any script tag in the document
- Remove incorrect hx-history-elt deprecation and wrong migration guidance
- Fix hx-preserve completion to insert ="true" instead of bare boolean attribute
- Fix infinite scroll and file upload snippets generating invalid HTML ids with # prefix
- Fix hx-on: completion using camelCase event names (silently broken in htmx v2)
- Fix hx-sync completions to include required element selector prefix (this:abort, closest form:drop)
- Remove ignoreTitle from swap modifiers (not a valid hx-swap modifier)
- Fix 18 broken extension documentation URLs (migrated to GitHub htmx-extensions repo)

### New Features

- Add missing attributes: hx-inherit, hx-vars (deprecated), hx-request
- Add missing htmx events: trigger, before-history-update, send-abort, validate-url, history-cache-hit
- Add deprecation message for hx-vars suggesting hx-vals
- Add snippet registrations for Razor, Jade, and Pug languages

### Performance

- Add 300ms debounce to diagnostic provider (avoids regex scan on every keystroke)
- Optimize Levenshtein distance to use two-row rolling array
- Add language filter to diagnostic provider via isSupportedDocument (skips non-HTML files)

## 0.1.0 (2024-01-01)

### Features

- Attribute name completion for all ~30 hx-* attributes
- Context-aware value completion for hx-swap, hx-trigger, hx-target, hx-ext, hx-sync, hx-params, hx-disinherit, and more
- hx-on:* event name completion with DOM and HTMX lifecycle events
- Hover documentation with descriptions, valid values, examples, and links to official docs
- Diagnostics: unknown attribute detection with typo suggestions (Levenshtein distance)
- Diagnostics: invalid value warnings for hx-swap, hx-boost, hx-push-url, hx-history
- Diagnostics: deprecated attribute hints (hx-ws, hx-sse)
- 23 ready-to-use snippets for common HTMX patterns
- Multi-language support: HTML, PHP, Blade, Django, Jinja2, Go templates, Templ, Astro, JSX, TSX, Svelte, Vue, ERB, Twig, Handlebars, EJS, Nunjucks, Razor, Pug, Jade

<p align="center">
  <img src="assets/banner.png" alt="HTMX Toolkit" width="100%">
</p>

<p align="center">
  <strong>Complete HTMX development toolkit: IntelliSense, hover docs, validation, diagnostics, and snippets for 20+ template languages.</strong>
</p>

<p align="center">
  <a href="https://marketplace.visualstudio.com/items?itemName=atoolz.htmx-vscode-toolkit">
    <img src="https://img.shields.io/visual-studio-marketplace/v/atoolz.htmx-vscode-toolkit?style=flat-square&label=VS%20Marketplace&color=3366CC" alt="VS Marketplace Version">
  </a>
  <a href="https://marketplace.visualstudio.com/items?itemName=atoolz.htmx-vscode-toolkit">
    <img src="https://img.shields.io/visual-studio-marketplace/i/atoolz.htmx-vscode-toolkit?style=flat-square&label=Installs&color=3366CC" alt="Installs">
  </a>
  <a href="https://marketplace.visualstudio.com/items?itemName=atoolz.htmx-vscode-toolkit">
    <img src="https://img.shields.io/visual-studio-marketplace/r/atoolz.htmx-vscode-toolkit?style=flat-square&label=Rating&color=3366CC" alt="Rating">
  </a>
  <a href="https://github.com/atoolz/htmx-vscode-toolkit/blob/main/LICENSE">
    <img src="https://img.shields.io/github/license/atoolz/htmx-vscode-toolkit?style=flat-square&color=3366CC" alt="License">
  </a>
  <img src="https://img.shields.io/badge/HTMX-2.x-blue?style=flat-square&color=3366CC" alt="HTMX 2.x">
  <img src="https://img.shields.io/badge/HTMX-4.x-blue?style=flat-square&color=3366CC" alt="HTMX 4.x">
</p>

<br>

## Features

### Attribute Completions

> Smart completions for all 27+ `hx-*` attributes with documentation and correct insert formatting.

<p align="center">
  <img src="assets/demo-completion.gif" alt="Attribute Completion Demo" width="700">
</p>

### Context-Aware Value Completions

> Get value suggestions based on the attribute you're editing. Supports `hx-swap` strategies, `hx-trigger` events and modifiers, `hx-target` selectors, `hx-ext` extensions, and more.

<p align="center">
  <img src="assets/demo-values.gif" alt="Value Completion Demo" width="700">
</p>

### Hover Documentation

> Hover over any `hx-*` attribute to see a rich tooltip with description, valid values, modifiers, examples, and a link to official HTMX docs.

<p align="center">
  <img src="assets/demo-hover.gif" alt="Hover Documentation Demo" width="700">
</p>

### Diagnostics & Validation

> Catch typos and invalid values before they reach the browser. Includes Levenshtein-based "did you mean?" suggestions and deprecated attribute warnings.

<p align="center">
  <img src="assets/demo-diagnostics.gif" alt="Diagnostics Demo" width="700">
</p>

### htmx 4 Support

> Set `"htmxIntelliSense.htmxVersion": "4"` to switch completions, hover docs and validation to [htmx 4](https://four.htmx.org). htmx 2 remains the default.

- **New attributes**: `hx-action`, `hx-method`, `hx-query`, `hx-config`, `hx-status:<code>`, `hx-ignore`, `hx-morph-skip`, `hx-morph-skip-children`, and the new meaning of `hx-disable`
- **Explicit inheritance**: `:inherited`, `:append` and `:inherited:append` modifiers, with completions after `:` (the `-` meta character form, e.g. `hx-confirm-inherited`, is recognized too)
- **`hx-on`**: the `hx-on::before:request` shorthand, the extended `hx-on="event -> code"` form, and the new `htmx:before:request` style event names
- **Swaps**: `innerMorph`, `outerMorph`, `outerSync`, the `before` / `after` / `prepend` / `append` aliases, and camelCase modifiers (`focusScroll`, `scrollTarget`, `showTarget`, `swapEmpty`, ...)
- **Core extensions**: `hx-sse:connect`, `hx-ws:connect`, `hx-ws:send`, `hx-multipart:connect`, `hx-preload`, `hx-pending`, `hx-head`, `hx-targets`, `hx-prompt`, `hx-nonce`, ... and hover docs for the `<hx-partial>` tag
- **Migration diagnostics**: attributes removed or renamed in htmx 4 (`hx-vars`, `hx-ext`, `hx-disabled-elt`, `hx-request`, `hx-history`, ...), a bare `hx-disable` (now `hx-ignore`), htmx 2 event names in `hx-on`, the old `show:#el:top` syntax, `focus-scroll`, the removed `queue:` trigger modifier, `mode` in `hx-config`, invalid `hx-status` codes and unknown modifiers

Configure it per project in `.vscode/settings.json`:

```json
{
  "htmxIntelliSense.htmxVersion": "4"
}
```

### 20+ Template Languages

Works everywhere HTMX is used:

| Language | Extensions |
|----------|-----------|
| HTML | `.html` |
| PHP / Blade | `.php`, `.blade.php` |
| Django / Jinja2 | `.html` (Django), `.jinja`, `.jinja2`, `.j2` |
| Go Templates / Templ | `.gohtml`, `.tmpl`, `.templ` |
| JSX / TSX | `.jsx`, `.tsx` |
| Astro | `.astro` |
| Svelte | `.svelte` |
| Vue | `.vue` |
| ERB (Ruby) | `.erb` |
| Twig | `.twig` |
| Handlebars | `.hbs` |
| EJS | `.ejs` |
| Nunjucks | `.njk` |
| Razor | `.cshtml` |
| Pug | `.pug` |

### Snippets

23 ready-to-use patterns:

| Prefix | Description |
|--------|-------------|
| `hx-get` | GET request with target |
| `hx-post-form` | Form with POST |
| `hx-infinite-scroll` | Infinite scroll pattern |
| `hx-search` | Live search |
| `hx-sse` | Server-Sent Events |
| `hx-ws` | WebSocket connection |
| `hx-lazy` | Lazy loading |
| `hx-delete-confirm` | Delete with confirmation |
| `hx-poll` | Polling pattern |
| `hx-click-to-edit` | Click-to-edit |
| `hx-boost-nav` | Boosted navigation |
| `hx-modal` | Modal dialog |
| `hx-file-upload` | File upload with progress |
| `hx-dependent-dropdown` | Cascading dropdown |
| `hx-oob-swap` | Out-of-band swap |
| `hx-table-row` | Table row with inline editing |
| `hx-progress` | Progress bar with polling |
| `hx-tabs` | Tab navigation |
| `hx-toast` | Toast notification via OOB |
| `hx-form-validation` | Form with inline validation |
| `hx-template` | Full HTML page boilerplate |
| `hx-active-search` | Active search with debounce |
| `hx-bulk-actions` | Bulk actions with checkboxes |

<br>

## Installation

### From the Extensions view (recommended)

1. Open VS Code
2. Press `Ctrl+Shift+X` (or `Cmd+Shift+X` on macOS)
3. Search for **"HTMX Toolkit"**
4. Click **Install**

Works in any VS Code build (Stable, Insiders, VSCodium) and does not depend on the `code` shell command.

### From the command line

```bash
code --install-extension atoolz.htmx-vscode-toolkit
```

Requires the `code` CLI on your `PATH`. If you get `code: command not found`, run **Shell Command: Install 'code' command in PATH** from the Command Palette (`Ctrl+Shift+P`), or use one of the other methods.

### Manual install from a `.vsix`

For air-gapped machines, or when the `code` CLI is unavailable:

1. Download `htmx-vscode-toolkit-<version>.vsix` from the [latest release](https://github.com/atoolz/htmx-vscode-toolkit/releases/latest)
2. In VS Code, open the Command Palette (`Ctrl+Shift+P`)
3. Run **Extensions: Install from VSIX...** and select the downloaded file

Or from the command line: `code --install-extension htmx-vscode-toolkit-<version>.vsix`

<br>

## Configuration

| Setting | Default | Description |
|---------|---------|-------------|
| `htmxIntelliSense.htmxVersion` | `"2"` | htmx major version of your project: `"2"` or `"4"`. Can be set per workspace folder |
| `htmxIntelliSense.enableCompletion` | `true` | Enable attribute completions |
| `htmxIntelliSense.enableHover` | `true` | Enable hover documentation |
| `htmxIntelliSense.enableValidation` | `true` | Enable diagnostics/validation |

<br>

## Why This Extension?

HTMX has **47K+ GitHub stars** and is one of the fastest-growing frontend libraries. Yet the VS Code tooling ecosystem is fragmented: 6+ extensions, none comprehensive, none supporting template languages properly.

**HTMX Toolkit** fills this gap with:
- The most complete attribute and value completion available
- Real validation with typo detection (not just syntax highlighting)
- First-class support for server-side template languages (Go, Python, PHP, Ruby)
- Clean, maintainable data layer that tracks HTMX releases

<br>

## Contributing

Contributions welcome. Open an [issue](https://github.com/atoolz/htmx-vscode-toolkit/issues) or a pull request.

```bash
# Clone and install
git clone https://github.com/atoolz/htmx-vscode-toolkit.git
cd htmx-vscode-toolkit
npm install

# Build and test
npm run build
npm run test:e2e

# Debug in VS Code
# Press F5 to launch Extension Development Host
```

<br>

## License

[MIT](LICENSE)

---

<p align="center">
  <sub>Built for the HTMX community</sub>
</p>

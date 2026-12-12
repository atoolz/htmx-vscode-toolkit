import * as vscode from 'vscode';
import { validSwapValues } from '../data/attributes';
import {
  htmx4MethodValues,
  htmx4RemovedAttributes,
  htmx4SwapModifierKeys,
} from '../data/htmx4';
import {
  HtmxDataSet,
  ParsedAttributeName,
  getHtmx4EventRename,
  getUnknownModifiers,
  isValidStatusCode,
  parseAttributeName,
} from '../data/version';
import { getActiveDataSet } from '../utils/config';
import { findHtmxAttributes, AttributeOccurrence } from '../utils/htmlParser';
import { isSupportedDocument } from '../utils/languageSupport';

/**
 * Provides diagnostics (warnings and info) for HTMX attributes.
 * Checks for unknown attributes, invalid values, deprecated usage,
 * and common mistakes. Rules follow the htmxIntelliSense.htmxVersion setting.
 */
export class HtmxDiagnosticProvider implements vscode.Disposable {
  private diagnosticCollection: vscode.DiagnosticCollection;
  private disposables: vscode.Disposable[] = [];
  private debounceTimers = new Map<string, ReturnType<typeof setTimeout>>();

  constructor() {
    this.diagnosticCollection = vscode.languages.createDiagnosticCollection('htmx');

    // Update diagnostics on document open (immediate) and change (debounced)
    this.disposables.push(
      vscode.workspace.onDidOpenTextDocument((doc) => this.updateDiagnostics(doc)),
      vscode.workspace.onDidChangeTextDocument((e) => this.debouncedUpdate(e.document)),
      vscode.workspace.onDidCloseTextDocument((doc) => {
        this.debounceTimers.delete(doc.uri.toString());
        this.diagnosticCollection.delete(doc.uri);
      }),
      // Re-validate when the htmx version or validation settings change
      vscode.workspace.onDidChangeConfiguration((e) => {
        if (e.affectsConfiguration('htmxIntelliSense')) {
          for (const doc of vscode.workspace.textDocuments) {
            this.updateDiagnostics(doc);
          }
        }
      }),
    );

    // Process already-open documents
    for (const doc of vscode.workspace.textDocuments) {
      this.updateDiagnostics(doc);
    }
  }

  private debouncedUpdate(document: vscode.TextDocument): void {
    const key = document.uri.toString();
    const existing = this.debounceTimers.get(key);
    if (existing) {
      clearTimeout(existing);
    }
    this.debounceTimers.set(key, setTimeout(() => {
      this.debounceTimers.delete(key);
      this.updateDiagnostics(document);
    }, 300));
  }

  /**
   * Runs all diagnostic checks on the given document.
   */
  updateDiagnostics(document: vscode.TextDocument): void {
    if (!isSupportedDocument(document)) {
      this.diagnosticCollection.delete(document.uri);
      return;
    }

    const config = vscode.workspace.getConfiguration('htmxIntelliSense', document.uri);
    if (!config.get<boolean>('enableValidation', true)) {
      this.diagnosticCollection.delete(document.uri);
      return;
    }

    const occurrences = findHtmxAttributes(document);
    if (occurrences.length === 0) {
      this.diagnosticCollection.delete(document.uri);
      return;
    }

    const data = getActiveDataSet(document);
    const diagnostics: vscode.Diagnostic[] = [];

    for (const occ of occurrences) {
      if (data.version === '4') {
        diagnostics.push(...this.checkHtmx4Attribute(occ, data));
        continue;
      }

      // Check unknown attributes
      const unknownDiag = this.checkUnknownAttribute(occ, data);
      if (unknownDiag) {
        diagnostics.push(unknownDiag);
        continue; // Skip value checks for unknown attributes
      }

      // Check deprecated attributes
      const deprecatedDiag = this.checkDeprecatedAttribute(occ, data);
      if (deprecatedDiag) {
        diagnostics.push(deprecatedDiag);
      }

      // Check invalid values
      const valueDiags = this.checkAttributeValue(occ);
      diagnostics.push(...valueDiags);
    }

    this.diagnosticCollection.set(document.uri, diagnostics);
  }

  /**
   * Checks if an hx-* attribute name is recognized.
   */
  private checkUnknownAttribute(occ: AttributeOccurrence, data: HtmxDataSet): vscode.Diagnostic | undefined {
    const name = occ.name;

    if (parseAttributeName(name, data.version)) {
      return undefined;
    }

    // Check for common typos and suggest corrections
    const suggestion = this.findSimilarAttribute(name, data);
    const message = suggestion
      ? `Unknown HTMX attribute "${name}". Did you mean "${suggestion}"?`
      : `Unknown HTMX attribute "${name}".`;

    return this.diagnostic(occ.nameRange, message, vscode.DiagnosticSeverity.Warning, 'unknown-attribute');
  }

  /**
   * Checks if an attribute is deprecated.
   */
  private checkDeprecatedAttribute(occ: AttributeOccurrence, data: HtmxDataSet): vscode.Diagnostic | undefined {
    const parsed = parseAttributeName(occ.name, data.version);
    const attr = parsed ? data.attributes.get(parsed.key) : undefined;
    if (!attr?.deprecated) {
      return undefined;
    }

    let message = `"${occ.name}" is deprecated.`;
    if (occ.name === 'hx-ws') {
      message += ' Use the WebSocket extension (hx-ext="ws") with ws-connect instead.';
    } else if (occ.name === 'hx-sse') {
      message += ' Use the SSE extension (hx-ext="sse") with sse-connect instead.';
    } else if (occ.name === 'hx-vars') {
      message += ' Use hx-vals instead.';
    }

    const diag = this.diagnostic(occ.nameRange, message, vscode.DiagnosticSeverity.Hint, 'deprecated-attribute');
    diag.tags = [vscode.DiagnosticTag.Deprecated];
    return diag;
  }

  /**
   * Validates attribute values for attributes with known value sets.
   */
  private checkAttributeValue(occ: AttributeOccurrence): vscode.Diagnostic[] {
    const diagnostics: vscode.Diagnostic[] = [];

    if (!occ.value || !occ.valueRange) {
      return diagnostics;
    }

    switch (occ.name) {
      case 'hx-swap':
        diagnostics.push(...this.validateSwapValue(occ));
        break;
      case 'hx-boost':
        diagnostics.push(...this.validateBooleanValue(occ, 'hx-boost'));
        break;
      case 'hx-push-url':
        diagnostics.push(...this.validatePushUrlValue(occ));
        break;
      case 'hx-replace-url':
        diagnostics.push(...this.validatePushUrlValue(occ));
        break;
      case 'hx-history':
        diagnostics.push(...this.validateHistoryValue(occ));
        break;
    }

    return diagnostics;
  }

  // ── htmx 4 ───────────────────────────────────────────────

  /**
   * Runs the htmx 4 checks on one attribute occurrence.
   */
  private checkHtmx4Attribute(occ: AttributeOccurrence, data: HtmxDataSet): vscode.Diagnostic[] {
    const removed = htmx4RemovedAttributes.get(occ.name.toLowerCase());
    if (removed) {
      return [this.diagnostic(
        occ.nameRange,
        `"${occ.name}" is not available in htmx 4. ${removed.message}`,
        vscode.DiagnosticSeverity.Warning,
        'removed-attribute',
      )];
    }

    const parsed = parseAttributeName(occ.name, data.version);
    if (!parsed) {
      const unknown = this.checkUnknownAttribute(occ, data);
      return unknown ? [unknown] : [];
    }

    const diagnostics: vscode.Diagnostic[] = [];
    const attr = data.attributes.get(parsed.key);

    // Name modifiers (:inherited, :append)
    const unknownModifiers = getUnknownModifiers(parsed);
    for (const mod of unknownModifiers) {
      diagnostics.push(this.diagnostic(
        occ.nameRange,
        `Unknown modifier "${parsed.separator}${mod}" on ${parsed.key}. htmx 4 supports ${parsed.separator}inherited and ${parsed.separator}append.`,
        vscode.DiagnosticSeverity.Warning,
        'unknown-modifier',
      ));
    }
    if (attr?.inheritable === false && parsed.modifiers.length > unknownModifiers.length) {
      diagnostics.push(this.diagnostic(
        occ.nameRange,
        `${parsed.key} is not inherited: the ${parsed.separator}inherited and ${parsed.separator}append modifiers have no effect here.`,
        vscode.DiagnosticSeverity.Information,
        'modifier-not-supported',
      ));
    }

    // hx-status:<code>
    if (parsed.key === 'hx-status' && parsed.statusCode !== undefined && !isValidStatusCode(parsed.statusCode)) {
      diagnostics.push(this.diagnostic(
        occ.nameRange,
        `Invalid status code "${parsed.statusCode}" in ${occ.name}. Use an exact code (404), or a wildcard (50x, 5xx).`,
        vscode.DiagnosticSeverity.Warning,
        'invalid-status-code',
      ));
    }
    if (parsed.key === 'hx-status' && parsed.statusCode === undefined) {
      diagnostics.push(this.diagnostic(
        occ.nameRange,
        'hx-status needs a status code: hx-status:404="...", hx-status:5xx="...".',
        vscode.DiagnosticSeverity.Warning,
        'invalid-status-code',
      ));
    }

    // hx-on with htmx 2 event names
    if (parsed.key === 'hx-on' && parsed.eventName && parsed.separator === ':') {
      const rename = getHtmx4EventRename(parsed.eventName);
      if (rename !== undefined) {
        const message = rename
          ? `"${parsed.eventName}" is an htmx 2 event name. In htmx 4 use "${rename}" (e.g. hx-on::${rename.substring(5)}).`
          : `"${parsed.eventName}" was removed in htmx 4.`;
        diagnostics.push(this.diagnostic(occ.nameRange, message, vscode.DiagnosticSeverity.Warning, 'renamed-event'));
      }
    }

    diagnostics.push(...this.checkHtmx4Value(occ, parsed, data));
    return diagnostics;
  }

  /**
   * Validates htmx 4 attribute values.
   */
  private checkHtmx4Value(occ: AttributeOccurrence, parsed: ParsedAttributeName, data: HtmxDataSet): vscode.Diagnostic[] {
    // hx-disable changed meaning: a bare hx-disable is htmx 2 code that wants hx-ignore
    if (parsed.key === 'hx-disable') {
      const val = occ.value.trim().toLowerCase();
      if (val === '' || val === 'true') {
        return [this.diagnostic(
          occ.nameRange,
          'In htmx 4, hx-disable disables the selected elements during a request and expects a selector (e.g. hx-disable="this"). To stop htmx processing an element, use hx-ignore.',
          vscode.DiagnosticSeverity.Warning,
          'hx-disable-changed',
        )];
      }
      return [];
    }

    if (!occ.value || !occ.valueRange || isTemplateExpression(occ.value)) {
      return [];
    }

    switch (parsed.key) {
      case 'hx-swap':
        return this.validateHtmx4SwapValue(occ, data);
      case 'hx-trigger':
        return this.validateHtmx4TriggerValue(occ);
      case 'hx-boost': {
        // true / false, or a boost config string such as "swap:outerSync target:#main"
        if (occ.value.includes(':')) return [];
        return this.validateBooleanValue(occ, occ.name);
      }
      case 'hx-push-url':
      case 'hx-replace-url':
        return this.validatePushUrlValue(occ);
      case 'hx-method': {
        const val = occ.value.trim().toLowerCase();
        if (!htmx4MethodValues.some(m => m.value === val)) {
          return [this.diagnostic(
            occ.valueRange,
            `Invalid hx-method value "${occ.value}". Valid values: ${htmx4MethodValues.map(m => m.value).join(', ')}`,
            vscode.DiagnosticSeverity.Warning,
            'invalid-method-value',
          )];
        }
        return [];
      }
      case 'hx-config': {
        if (/(^|[\s,{"'])mode["']?\s*:/.test(occ.value)) {
          return [this.diagnostic(
            occ.valueRange,
            'The "mode" option is ignored by hx-config: it is always reset to htmx.config.mode. Set it globally instead.',
            vscode.DiagnosticSeverity.Warning,
            'config-mode-ignored',
          )];
        }
        return [];
      }
      default:
        return [];
    }
  }

  /**
   * htmx 4 hx-swap: style, aliases, morph styles and camelCase modifiers.
   */
  private validateHtmx4SwapValue(occ: AttributeOccurrence, data: HtmxDataSet): vscode.Diagnostic[] {
    const tokens = tokenize(occ.value);
    if (tokens.length === 0) return [];

    const diagnostics: vscode.Diagnostic[] = [];
    let modifiers = tokens;

    // The swap style is optional (e.g. hx-swap="show:none")
    if (!tokens[0].includes(':') && !htmx4SwapModifierKeys.has(tokens[0])) {
      modifiers = tokens.slice(1);
      if (!data.validSwapValues.has(tokens[0])) {
        diagnostics.push(this.diagnostic(
          occ.valueRange!,
          `Invalid hx-swap value "${tokens[0]}". Valid values: ${Array.from(data.validSwapValues).join(', ')}`,
          vscode.DiagnosticSeverity.Warning,
          'invalid-swap-value',
        ));
      }
    }

    for (const token of modifiers) {
      const idx = token.indexOf(':');
      const key = idx === -1 ? token : token.substring(0, idx);
      const value = idx === -1 ? '' : token.substring(idx + 1);

      if (key === 'focus-scroll') {
        diagnostics.push(this.diagnostic(
          occ.valueRange!,
          'The focus-scroll modifier is named focusScroll in htmx 4.',
          vscode.DiagnosticSeverity.Warning,
          'unknown-swap-modifier',
        ));
        continue;
      }

      if (!htmx4SwapModifierKeys.has(key)) {
        diagnostics.push(this.diagnostic(
          occ.valueRange!,
          `Unknown hx-swap modifier "${key}".`,
          vscode.DiagnosticSeverity.Warning,
          'unknown-swap-modifier',
        ));
        continue;
      }

      // htmx 2 syntax show:#other:top / scroll:#other:bottom
      if ((key === 'show' || key === 'scroll') && value && !['top', 'bottom', 'none'].includes(value)) {
        const target = key === 'show' ? 'showTarget' : 'scrollTarget';
        const position = value.match(/:(top|bottom)$/)?.[1] ?? 'top';
        const selector = value.replace(/:(top|bottom)$/, '');
        diagnostics.push(this.diagnostic(
          occ.valueRange!,
          `htmx 4 no longer supports "${key}:<selector>:<position>". Use "${key}:${position} ${target}:${selector}".`,
          vscode.DiagnosticSeverity.Warning,
          'legacy-scroll-syntax',
        ));
      }
    }

    return diagnostics;
  }

  /**
   * htmx 4 hx-trigger: the queue modifier was removed in favor of hx-sync.
   */
  private validateHtmx4TriggerValue(occ: AttributeOccurrence): vscode.Diagnostic[] {
    if (/(^|\s)queue:/.test(occ.value)) {
      return [this.diagnostic(
        occ.valueRange!,
        'The hx-trigger queue modifier was removed in htmx 4. Use hx-sync (e.g. hx-sync="this:queue all").',
        vscode.DiagnosticSeverity.Warning,
        'removed-trigger-modifier',
      )];
    }
    return [];
  }

  // ── htmx 2 value checks ──────────────────────────────────

  /**
   * Validates hx-swap values.
   */
  private validateSwapValue(occ: AttributeOccurrence): vscode.Diagnostic[] {
    const parts = occ.value.trim().split(/\s+/);
    if (parts.length === 0 || !parts[0]) return [];

    const baseValue = parts[0];
    if (!validSwapValues.has(baseValue)) {
      const validList = Array.from(validSwapValues).join(', ');
      return [this.diagnostic(
        occ.valueRange!,
        `Invalid hx-swap value "${baseValue}". Valid values: ${validList}`,
        vscode.DiagnosticSeverity.Warning,
        'invalid-swap-value',
      )];
    }

    return [];
  }

  /**
   * Validates boolean-like attributes (true/false).
   */
  private validateBooleanValue(occ: AttributeOccurrence, attrName: string): vscode.Diagnostic[] {
    const val = occ.value.trim().toLowerCase();
    if (val !== 'true' && val !== 'false') {
      return [this.diagnostic(
        occ.valueRange!,
        `${attrName} expects "true" or "false", got "${occ.value}".`,
        vscode.DiagnosticSeverity.Warning,
        'invalid-boolean-value',
      )];
    }
    return [];
  }

  /**
   * Validates hx-push-url and hx-replace-url values.
   */
  private validatePushUrlValue(occ: AttributeOccurrence): vscode.Diagnostic[] {
    const val = occ.value.trim();
    // Valid: true, false, or a URL path
    if (val === 'true' || val === 'false' || val.startsWith('/') || val.startsWith('http')) {
      return [];
    }

    // Likely a mistake
    if (val !== '') {
      return [this.diagnostic(
        occ.valueRange!,
        `${occ.name} expects "true", "false", or a URL path. Got "${val}".`,
        vscode.DiagnosticSeverity.Information,
        'suspicious-url-value',
      )];
    }

    return [];
  }

  /**
   * Validates hx-history values.
   */
  private validateHistoryValue(occ: AttributeOccurrence): vscode.Diagnostic[] {
    const val = occ.value.trim().toLowerCase();
    if (val !== 'false') {
      return [this.diagnostic(
        occ.valueRange!,
        `hx-history only accepts "false" to prevent history caching. Got "${occ.value}".`,
        vscode.DiagnosticSeverity.Warning,
        'invalid-history-value',
      )];
    }
    return [];
  }

  /**
   * Finds the most similar known attribute name using Levenshtein distance.
   * For htmx 4 names with modifiers, the comparison uses the part before the first colon.
   */
  private findSimilarAttribute(name: string, data: HtmxDataSet): string | undefined {
    let bestMatch: string | undefined;
    let bestDistance = Infinity;

    const colon = name.indexOf(':');
    const base = data.version === '4' && colon !== -1 ? name.substring(0, colon) : name;
    const rest = base === name ? '' : name.substring(colon);

    for (const known of data.attributes.keys()) {
      const dist = levenshtein(base, known);
      if (dist < bestDistance && dist <= 3) {
        bestDistance = dist;
        bestMatch = known + (known.includes(':') ? '' : rest);
      }
    }

    // Also check hx-on pattern
    if (!bestMatch && name.startsWith('hx-on') && !name.includes(':')) {
      return 'hx-on:<event>';
    }

    return bestMatch;
  }

  private diagnostic(range: vscode.Range, message: string, severity: vscode.DiagnosticSeverity, code: string): vscode.Diagnostic {
    const diag = new vscode.Diagnostic(range, message, severity);
    diag.source = 'htmx';
    diag.code = code;
    return diag;
  }

  dispose(): void {
    for (const timer of this.debounceTimers.values()) {
      clearTimeout(timer);
    }
    this.debounceTimers.clear();
    this.diagnosticCollection.dispose();
    for (const d of this.disposables) {
      d.dispose();
    }
  }
}

/**
 * Whether the value contains server-side template syntax that cannot be validated
 * (Jinja/Twig/Django, ERB/EJS, PHP, JS template literals, Blade).
 */
function isTemplateExpression(value: string): boolean {
  return /\{\{|\{%|<%|<\?|\$\{|@\{/.test(value);
}

/**
 * Splits a modifier string on whitespace, keeping quoted parts ('...', "...")
 * and <.../> selectors together.
 */
export function tokenize(value: string): string[] {
  const tokens: string[] = [];
  let current = '';
  let quote: string | null = null;

  for (let i = 0; i < value.length; i++) {
    const ch = value[i];
    if (quote) {
      current += ch;
      if ((quote === '<' && ch === '>') || (quote !== '<' && ch === quote)) {
        quote = null;
      }
      continue;
    }
    if (ch === '"' || ch === "'" || (ch === '<' && current.endsWith(':'))) {
      quote = ch;
      current += ch;
      continue;
    }
    if (/\s/.test(ch)) {
      if (current) tokens.push(current);
      current = '';
      continue;
    }
    current += ch;
  }
  if (current) tokens.push(current);
  return tokens;
}

/**
 * Computes the Levenshtein edit distance between two strings.
 * Uses a two-row rolling array to minimize allocations.
 */
function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;

  if (m === 0) return n;
  if (n === 0) return m;

  let prev = new Array(n + 1);
  let curr = new Array(n + 1);

  for (let j = 0; j <= n; j++) prev[j] = j;

  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost
      );
    }
    [prev, curr] = [curr, prev];
  }

  return prev[n];
}

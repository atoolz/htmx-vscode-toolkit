import * as vscode from 'vscode';
import { getAllAttributeNames } from '../data/attributes';
import { domEvents } from '../data/events';
import {
  htmx4AttributeModifiers,
  htmx4ConfigKeys,
  htmx4Namespaces,
  htmx4StatusKeys,
  htmx4SyncValues,
  htmx4TargetValues,
} from '../data/htmx4';
import { HtmxDataSet, parseAttributeName } from '../data/version';
import { getActiveDataSet } from '../utils/config';
import { getCursorContext } from '../utils/htmlParser';

/**
 * Provides auto-completion for HTMX attributes (names and values).
 * Handles both attribute name completion (hx-*) and context-aware
 * value completion for attributes like hx-swap, hx-trigger, hx-target, etc.
 * The data set follows the htmxIntelliSense.htmxVersion setting.
 */
export class HtmxCompletionProvider implements vscode.CompletionItemProvider {

  provideCompletionItems(
    document: vscode.TextDocument,
    position: vscode.Position,
    _token: vscode.CancellationToken,
    _context: vscode.CompletionContext
  ): vscode.CompletionItem[] | undefined {
    const config = vscode.workspace.getConfiguration('htmxIntelliSense', document.uri);
    if (!config.get<boolean>('enableCompletion', true)) {
      return undefined;
    }

    const ctx = getCursorContext(document, position);

    if (!ctx.inTag) {
      return undefined;
    }

    const data = getActiveDataSet(document);

    if (ctx.inAttributeName) {
      return this.provideAttributeNameCompletions(ctx.partialAttributeName ?? '', data);
    }

    if (ctx.inAttributeValue && ctx.attributeName) {
      return this.provideAttributeValueCompletions(ctx.attributeName, ctx.currentValue ?? '', data);
    }

    return undefined;
  }

  /**
   * Provides completions for hx-* attribute names.
   */
  private provideAttributeNameCompletions(partial: string, data: HtmxDataSet): vscode.CompletionItem[] {
    const items: vscode.CompletionItem[] = [];
    const isV4 = data.version === '4';

    for (const [fullName, attr] of data.attributes) {
      // Filter by partial match
      if (partial && !fullName.startsWith(partial)) {
        continue;
      }

      // hx-on gets its own items below
      if (isV4 && fullName === 'hx-on') {
        continue;
      }

      const item = new vscode.CompletionItem(fullName, vscode.CompletionItemKind.Property);

      // Insert the attribute with = and quotes
      if (isV4 && fullName === 'hx-status') {
        item.insertText = new vscode.SnippetString('hx-status:${1|404,422,4xx,5xx,50x|}="$2"$0');
      } else if (attr.booleanAttribute || (!isV4 && fullName === 'hx-disable')) {
        // Boolean attribute without value
        item.insertText = new vscode.SnippetString(`${fullName}`);
      } else {
        item.insertText = new vscode.SnippetString(`${fullName}="$1"$0`);
      }

      const extNote = attr.extension ? `\n\n*Requires the \`${attr.extension}\` extension.*` : '';
      item.documentation = new vscode.MarkdownString(
        `${attr.description}${extNote}\n\n[HTMX Docs](${attr.docsUrl})`
      );

      if (attr.deprecated) {
        item.detail = '(deprecated) HTMX attribute';
      } else if (attr.extension) {
        item.detail = `HTMX attribute (${attr.extension} extension)`;
      } else {
        item.detail = isV4 ? 'HTMX 4 attribute' : 'HTMX attribute';
      }

      if (attr.deprecated) {
        item.tags = [vscode.CompletionItemTag.Deprecated];
      }

      // Sort hx-get, hx-post etc. to the top, extension attributes last
      const priority = attr.extension ? '0d' : this.getAttributePriority(fullName, isV4);
      item.sortText = priority + fullName;

      // Replace the partial text already typed
      item.filterText = fullName;

      items.push(item);
    }

    // Add hx-on:* dynamic completion
    if (!partial || 'hx-on:'.startsWith(partial) || partial.startsWith('hx-on:')) {
      const docsUrl = data.attributes.get('hx-on')?.docsUrl ?? 'https://htmx.org/attributes/hx-on/';
      const onItem = new vscode.CompletionItem('hx-on:', vscode.CompletionItemKind.Property);
      if (isV4) {
        onItem.insertText = new vscode.SnippetString('hx-on:${1|click,submit,change,input,keyup,load,revealed,intersect|}="$2"$0');
        onItem.documentation = new vscode.MarkdownString(
          'Runs inline JavaScript when an event fires: `hx-on:<event>="code"`.\n\n' +
          'For htmx events use the `hx-on::` shorthand (e.g. `hx-on::before:request`).\n\n' +
          `[HTMX Docs](${docsUrl})`
        );
      } else {
        onItem.insertText = new vscode.SnippetString('hx-on:${1|click,submit,change,keyup,load,htmx:before-request,htmx:after-request,htmx:before-swap,htmx:after-swap|}="$2"$0');
        onItem.documentation = new vscode.MarkdownString(
          'Attaches an inline event handler. Use `hx-on:<event-name>` syntax.\n\n' +
          'Supports both DOM events (click, submit) and HTMX events (htmx:beforeRequest).\n\n' +
          `[HTMX Docs](${docsUrl})`
        );
      }
      onItem.detail = 'HTMX event handler';
      onItem.sortText = '0ahx-on:';
      items.push(onItem);

      if (isV4) {
        const shorthand = new vscode.CompletionItem('hx-on::', vscode.CompletionItemKind.Property);
        shorthand.insertText = new vscode.SnippetString('hx-on::${1|before:request,after:request,before:swap,after:swap,after:settle,config:request,response:error,error|}="$2"$0');
        shorthand.documentation = new vscode.MarkdownString(
          'Handler for an htmx event. `hx-on::before:request` is shorthand for `hx-on:htmx:before:request`.\n\n' +
          `[HTMX Docs](${docsUrl})`
        );
        shorthand.detail = 'HTMX event handler (htmx events)';
        shorthand.sortText = '0ahx-on::';
        items.push(shorthand);

        const extended = new vscode.CompletionItem('hx-on', vscode.CompletionItemKind.Property);
        extended.insertText = new vscode.SnippetString('hx-on="${1:click} -> ${2:code}"$0');
        extended.documentation = new vscode.MarkdownString(
          'Extended form: `hx-on="<event>[<filter>] <modifiers> -> <code>"`, `;` separates event/code pairs.\n\n' +
          `[HTMX Docs](${docsUrl})`
        );
        extended.detail = 'HTMX event handler (extended form)';
        extended.sortText = '0ahx-on';
        items.push(extended);
      }
    }

    return items;
  }

  /**
   * Provides context-aware value completions for HTMX attributes.
   */
  private provideAttributeValueCompletions(
    attributeName: string,
    currentValue: string,
    data: HtmxDataSet
  ): vscode.CompletionItem[] {
    const parsed = parseAttributeName(attributeName, data.version);
    if (!parsed) {
      return [];
    }

    // hx-on:* value is JS code, no completion needed
    if (parsed.key === 'hx-on' || parsed.key === 'hx-live') {
      return [];
    }

    const attr = data.attributes.get(parsed.key);

    // Route to specialized value completers
    if (data.version === '4') {
      switch (parsed.key) {
        case 'hx-swap':
          return this.provideSwapCompletions(currentValue, data);
        case 'hx-trigger':
          return this.provideTriggerCompletions(currentValue, data);
        case 'hx-target':
        case 'hx-include':
        case 'hx-indicator':
        case 'hx-disable':
        case 'hx-targets':
          return this.provideSnippetValues(htmx4TargetValues);
        case 'hx-sync':
          return this.provideSnippetValues(htmx4SyncValues);
        case 'hx-config':
          return this.provideKeyValueCompletions(htmx4ConfigKeys);
        case 'hx-status':
          return this.provideKeyValueCompletions(htmx4StatusKeys);
        default:
          break;
      }
    } else {
      switch (parsed.key) {
        case 'hx-swap':
          return this.provideSwapCompletions(currentValue, data);
        case 'hx-trigger':
          return this.provideTriggerCompletions(currentValue, data);
        case 'hx-target':
          return this.provideTargetCompletions(currentValue);
        case 'hx-ext':
          return this.provideExtensionCompletions(currentValue, data);
        case 'hx-sync':
          return this.provideSyncCompletions(currentValue);
        case 'hx-params':
          return this.provideParamsCompletions(currentValue);
        case 'hx-disinherit':
          return this.provideDisinheritCompletions(currentValue);
        case 'hx-swap-oob':
          return this.provideSwapOobCompletions();
        default:
          break;
      }
    }

    // Generic value completions from attribute definition
    if (attr?.values) {
      return attr.values.map((v, i) => {
        const item = new vscode.CompletionItem(v.value, vscode.CompletionItemKind.Value);
        item.documentation = new vscode.MarkdownString(v.description);
        item.sortText = String(i).padStart(2, '0');
        return item;
      });
    }

    return [];
  }

  /**
   * Completions for hx-swap values including modifiers.
   */
  private provideSwapCompletions(currentValue: string, data: HtmxDataSet): vscode.CompletionItem[] {
    const items: vscode.CompletionItem[] = [];

    // Check if user already typed a base value and is now adding modifiers
    const parts = currentValue.trim().split(/\s+/);
    const hasBaseValue = parts.length > 0 && data.validSwapValues.has(parts[0]);

    if (!hasBaseValue || parts.length <= 1) {
      // Provide base swap values
      const swapValues = data.version === '4'
        ? data.attributes.get('hx-swap')?.values ?? []
        : [
          { value: 'innerHTML', description: 'Replace the inner HTML of the target (default)' },
          { value: 'outerHTML', description: 'Replace the entire target element' },
          { value: 'textContent', description: 'Replace the text content of the target' },
          { value: 'beforebegin', description: 'Insert before the target element' },
          { value: 'afterbegin', description: 'Insert at the beginning of the target' },
          { value: 'beforeend', description: 'Insert at the end of the target' },
          { value: 'afterend', description: 'Insert after the target element' },
          { value: 'delete', description: 'Delete the target element' },
          { value: 'none', description: 'Do not swap (side effects only)' },
        ];

      for (let i = 0; i < swapValues.length; i++) {
        const sv = swapValues[i];
        const item = new vscode.CompletionItem(sv.value, vscode.CompletionItemKind.EnumMember);
        item.documentation = new vscode.MarkdownString(sv.description);
        item.sortText = String(i).padStart(2, '0');
        items.push(item);
      }
    }

    if (hasBaseValue) {
      // Provide modifiers
      for (const mod of data.swapModifiers) {
        const item = new vscode.CompletionItem(mod.value, vscode.CompletionItemKind.Property);
        item.documentation = new vscode.MarkdownString(mod.description);
        if (mod.value.endsWith(':')) {
          item.insertText = new vscode.SnippetString(`${mod.value}\${1}`);
        }
        items.push(item);
      }
    }

    return items;
  }

  /**
   * Completions for hx-trigger values including events and modifiers.
   */
  private provideTriggerCompletions(currentValue: string, data: HtmxDataSet): vscode.CompletionItem[] {
    const items: vscode.CompletionItem[] = [];
    const parts = currentValue.split(/\s+/);
    const hasEvent = parts.length > 0 && parts[0].length > 0;

    if (!hasEvent || parts.length <= 1) {
      // Provide event names
      for (const evt of domEvents) {
        const item = new vscode.CompletionItem(evt.name, vscode.CompletionItemKind.Event);
        item.documentation = new vscode.MarkdownString(evt.description);
        item.sortText = '0' + evt.name;
        items.push(item);
      }

      // Special HTMX trigger values
      const specialTriggers = [
        { value: 'load', description: 'Triggered when the element is loaded' },
        { value: 'revealed', description: 'Triggered when the element scrolls into the viewport' },
        { value: 'intersect', description: 'Triggered when the element intersects the viewport' },
        { value: 'every 1s', description: 'Polls at the specified interval' },
      ];

      for (const st of specialTriggers) {
        const existing = items.find(i => i.label === st.value);
        if (!existing) {
          const item = new vscode.CompletionItem(st.value, vscode.CompletionItemKind.Event);
          item.documentation = new vscode.MarkdownString(st.description);
          item.sortText = '1' + st.value;
          items.push(item);
        }
      }
    }

    if (hasEvent) {
      // Provide modifiers
      for (const mod of data.triggerModifiers) {
        const item = new vscode.CompletionItem(mod.value, vscode.CompletionItemKind.Property);
        item.documentation = new vscode.MarkdownString(mod.description);
        if (mod.value.endsWith(':')) {
          item.insertText = new vscode.SnippetString(`${mod.value}\${1}`);
        }
        items.push(item);
      }
    }

    return items;
  }

  /**
   * Completions for hx-target values.
   */
  private provideTargetCompletions(_currentValue: string): vscode.CompletionItem[] {
    const targets = [
      { value: 'this', description: 'The element that triggered the request', snippet: 'this' },
      { value: 'closest ', description: 'Closest ancestor matching selector (e.g. closest tr)', snippet: 'closest ${1:selector}' },
      { value: 'find ', description: 'First descendant matching selector (e.g. find .result)', snippet: 'find ${1:selector}' },
      { value: 'next', description: 'Next sibling element (optionally with selector)', snippet: 'next' },
      { value: 'previous', description: 'Previous sibling element (optionally with selector)', snippet: 'previous' },
      { value: 'body', description: 'The document body element', snippet: 'body' },
    ];

    return this.provideSnippetValues(targets);
  }

  /**
   * Completions for value lists where each entry has a snippet.
   */
  private provideSnippetValues(values: { value: string; description: string; snippet: string }[]): vscode.CompletionItem[] {
    return values.map((t, i) => {
      const item = new vscode.CompletionItem(t.value, vscode.CompletionItemKind.Value);
      item.documentation = new vscode.MarkdownString(t.description);
      item.insertText = new vscode.SnippetString(t.snippet);
      item.sortText = String(i).padStart(2, '0');
      return item;
    });
  }

  /**
   * Completions for "key:value" style values (hx-config, hx-status).
   */
  private provideKeyValueCompletions(keys: { value: string; description: string }[]): vscode.CompletionItem[] {
    return keys.map((k, i) => {
      const item = new vscode.CompletionItem(k.value, vscode.CompletionItemKind.Property);
      item.documentation = new vscode.MarkdownString(k.description);
      item.insertText = new vscode.SnippetString(`${k.value}\${1}`);
      item.sortText = String(i).padStart(2, '0');
      return item;
    });
  }

  /**
   * Completions for hx-ext values (known extensions).
   */
  private provideExtensionCompletions(currentValue: string, data: HtmxDataSet): vscode.CompletionItem[] {
    const items: vscode.CompletionItem[] = [];

    // Check existing extensions to avoid duplicates
    const existing = new Set(currentValue.split(',').map(s => s.trim()));

    for (const ext of data.extensions) {
      if (existing.has(ext.name)) continue;

      const item = new vscode.CompletionItem(ext.name, vscode.CompletionItemKind.Module);
      item.documentation = new vscode.MarkdownString(
        `${ext.description}\n\n[Extension Docs](${ext.docsUrl})`
      );
      item.detail = 'HTMX Extension';
      items.push(item);
    }

    return items;
  }

  /**
   * Completions for hx-sync values.
   */
  private provideSyncCompletions(_currentValue: string): vscode.CompletionItem[] {
    const strategies = [
      { value: 'this:drop', description: 'Drop this request if one is already in flight on this element', snippet: 'this:drop' },
      { value: 'this:abort', description: 'Abort the running request on this element and send this one', snippet: 'this:abort' },
      { value: 'this:replace', description: 'Abort the running request on this element and replace it', snippet: 'this:replace' },
      { value: 'this:queue first', description: 'Queue only the first request on this element', snippet: 'this:queue first' },
      { value: 'this:queue last', description: 'Queue only the last request on this element', snippet: 'this:queue last' },
      { value: 'this:queue all', description: 'Queue all requests on this element in order', snippet: 'this:queue all' },
      { value: 'closest form:abort', description: 'Abort running requests on the closest form', snippet: 'closest ${1:form}:abort' },
      { value: 'closest form:drop', description: 'Drop if request is in flight on the closest form', snippet: 'closest ${1:form}:drop' },
      { value: 'closest form:replace', description: 'Replace running request on the closest form', snippet: 'closest ${1:form}:replace' },
    ];

    return strategies.map((s, i) => {
      const item = new vscode.CompletionItem(s.value, vscode.CompletionItemKind.EnumMember);
      item.documentation = new vscode.MarkdownString(s.description);
      item.insertText = new vscode.SnippetString(s.snippet);
      item.sortText = String(i).padStart(2, '0');
      return item;
    });
  }

  /**
   * Completions for hx-params values.
   */
  private provideParamsCompletions(_currentValue: string): vscode.CompletionItem[] {
    const values = [
      { value: '*', description: 'Include all parameters (default)' },
      { value: 'none', description: 'Include no parameters' },
      { value: 'not ', description: 'Exclude specific parameters', snippet: 'not ${1:param1,param2}' },
    ];

    return values.map((v, i) => {
      const item = new vscode.CompletionItem(v.value, vscode.CompletionItemKind.Value);
      item.documentation = new vscode.MarkdownString(v.description);
      if ('snippet' in v && v.snippet) {
        item.insertText = new vscode.SnippetString(v.snippet);
      }
      item.sortText = String(i).padStart(2, '0');
      return item;
    });
  }

  /**
   * Completions for hx-disinherit values.
   */
  private provideDisinheritCompletions(_currentValue: string): vscode.CompletionItem[] {
    const items: vscode.CompletionItem[] = [];

    // Wildcard
    const allItem = new vscode.CompletionItem('*', vscode.CompletionItemKind.Value);
    allItem.documentation = new vscode.MarkdownString('Disable inheritance of all hx-* attributes');
    allItem.sortText = '00';
    items.push(allItem);

    // Individual attributes
    for (const name of getAllAttributeNames()) {
      const item = new vscode.CompletionItem(name, vscode.CompletionItemKind.Property);
      item.documentation = new vscode.MarkdownString(`Disable inheritance of ${name}`);
      items.push(item);
    }

    return items;
  }

  /**
   * Completions for hx-swap-oob values.
   */
  private provideSwapOobCompletions(): vscode.CompletionItem[] {
    const values = [
      { value: 'true', description: 'Swap this element OOB by matching its id' },
      { value: 'innerHTML', description: 'Replace inner HTML of the matching element' },
      { value: 'outerHTML', description: 'Replace the matching element entirely' },
      { value: 'beforebegin', description: 'Insert before the matching element' },
      { value: 'afterbegin', description: 'Insert at the beginning of the matching element' },
      { value: 'beforeend', description: 'Insert at the end of the matching element' },
      { value: 'afterend', description: 'Insert after the matching element' },
      { value: 'delete', description: 'Delete the matching element' },
      { value: 'none', description: 'Do nothing with the matching element' },
    ];

    return values.map((v, i) => {
      const item = new vscode.CompletionItem(v.value, vscode.CompletionItemKind.EnumMember);
      item.documentation = new vscode.MarkdownString(v.description);
      item.sortText = String(i).padStart(2, '0');
      return item;
    });
  }

  /**
   * Returns a sort priority string for attribute names.
   * HTTP verbs get highest priority, then core attributes, then the rest.
   */
  private getAttributePriority(name: string, isV4: boolean): string {
    const httpVerbs = ['hx-get', 'hx-post', 'hx-put', 'hx-patch', 'hx-delete'];
    const coreAttrs = ['hx-trigger', 'hx-target', 'hx-swap', 'hx-select', 'hx-boost'];

    if (httpVerbs.includes(name)) return '0a';
    if (isV4 && (name === 'hx-query' || name === 'hx-action' || name === 'hx-method')) return '0a';
    if (coreAttrs.includes(name)) return '0b';
    return '0c';
  }
}

/**
 * Provides completions triggered by ":".
 * - hx-on:<event> and (htmx 4) hx-on::<htmx event>
 * - (htmx 4) attribute modifiers: hx-<attr>:inherited, :append, hx-sse:connect, hx-status:<code>
 */
export class HtmxEventCompletionProvider implements vscode.CompletionItemProvider {

  provideCompletionItems(
    document: vscode.TextDocument,
    position: vscode.Position,
    _token: vscode.CancellationToken,
    _context: vscode.CompletionContext
  ): vscode.CompletionItem[] | undefined {
    const config = vscode.workspace.getConfiguration('htmxIntelliSense', document.uri);
    if (!config.get<boolean>('enableCompletion', true)) {
      return undefined;
    }

    const lineText = document.lineAt(position.line).text;
    const textBeforeCursor = lineText.substring(0, position.character);
    const data = getActiveDataSet(document);

    // hx-on::<event> (htmx 4 shorthand for hx-on:htmx:<event>)
    if (data.version === '4') {
      const shorthandMatch = textBeforeCursor.match(/hx-on::([a-zA-Z:.-]*)$/);
      if (shorthandMatch) {
        return this.provideHxOnShorthandCompletions(shorthandMatch[1], textBeforeCursor, position, data);
      }
    }

    // Check if we're typing hx-on:
    const hxOnMatch = textBeforeCursor.match(/hx-on:([a-zA-Z:.-]*)$/);
    if (hxOnMatch) {
      return this.provideHxOnCompletions(hxOnMatch[1], textBeforeCursor, position, data);
    }

    if (data.version === '4') {
      return this.provideModifierCompletions(textBeforeCursor, position, data);
    }

    return undefined;
  }

  private provideHxOnCompletions(
    partial: string,
    textBeforeCursor: string,
    position: vscode.Position,
    data: HtmxDataSet
  ): vscode.CompletionItem[] {
    const items: vscode.CompletionItem[] = [];
    const range = this.rangeFrom(textBeforeCursor, 'hx-on:', position);

    const domEventList = data.version === '4'
      ? [...domEvents,
        { name: 'revealed', description: 'htmx synthetic event: the element is scrolled into the viewport' },
        { name: 'intersect', description: 'htmx synthetic event: the element intersects the viewport' }]
      : domEvents;

    // DOM events
    for (const evt of domEventList) {
      if (partial && !evt.name.startsWith(partial)) continue;
      items.push(this.eventItem(`hx-on:${evt.name}`, evt.description, 'DOM Event', '0' + evt.name, range));
    }

    // HTMX events (version specific)
    for (const evt of data.htmxEvents) {
      if (partial && !evt.name.startsWith(partial) && !evt.name.replace('htmx:', '').startsWith(partial)) continue;
      items.push(this.eventItem(`hx-on:${evt.name}`, evt.description, 'HTMX Event', '1' + evt.name, range));
    }

    return items;
  }

  private provideHxOnShorthandCompletions(
    partial: string,
    textBeforeCursor: string,
    position: vscode.Position,
    data: HtmxDataSet
  ): vscode.CompletionItem[] {
    const range = this.rangeFrom(textBeforeCursor, 'hx-on::', position);
    const items: vscode.CompletionItem[] = [];

    for (const evt of data.htmxEvents) {
      const short = evt.name.replace(/^htmx:/, '');
      if (partial && !short.startsWith(partial)) continue;
      items.push(this.eventItem(`hx-on::${short}`, `${evt.description}\n\nShorthand for \`hx-on:${evt.name}\`.`, 'HTMX Event', '0' + short, range));
    }

    return items;
  }

  /**
   * htmx 4: completions after "hx-<attr>:" for name modifiers and sub-names.
   */
  private provideModifierCompletions(
    textBeforeCursor: string,
    position: vscode.Position,
    data: HtmxDataSet
  ): vscode.CompletionItem[] | undefined {
    const match = textBeforeCursor.match(/(hx-[a-z-]+)((?::[a-z0-9]+)*):([a-z0-9]*)$/i);
    if (!match) {
      return undefined;
    }

    const [whole, base, existing] = match;
    const startCol = textBeforeCursor.length - whole.length;
    const range = new vscode.Range(position.line, startCol, position.line, position.character);
    const prefix = `${base}${existing}`;
    const items: vscode.CompletionItem[] = [];

    const push = (label: string, description: string, sortText: string) => {
      const item = new vscode.CompletionItem(label, vscode.CompletionItemKind.Property);
      item.documentation = new vscode.MarkdownString(description);
      item.insertText = new vscode.SnippetString(`${label}="$1"$0`);
      item.filterText = label;
      item.range = range;
      item.sortText = sortText;
      items.push(item);
    };

    // Namespaced extension attributes: hx-sse:connect, hx-ws:send, ...
    if (!existing && htmx4Namespaces.has(base.toLowerCase())) {
      for (const [key, attr] of data.attributes) {
        if (key.startsWith(`${base.toLowerCase()}:`)) {
          push(key, `${attr.description}\n\n*Requires the \`${attr.extension}\` extension.*`, '0' + key);
        }
      }
      return items;
    }

    // hx-status:<code>
    if (!existing && base.toLowerCase() === 'hx-status') {
      const codes = [
        ['404', 'Not Found'], ['422', 'Unprocessable Content (validation errors)'], ['4xx', 'Any client error'],
        ['500', 'Internal Server Error'], ['50x', 'Any 500-509 error'], ['5xx', 'Any server error'],
        ['201', 'Created'], ['204', 'No Content'],
      ];
      codes.forEach(([code, description], i) => push(`hx-status:${code}`, `Handle HTTP ${code}: ${description}`, String(i).padStart(2, '0')));
      return items;
    }

    const parsed = parseAttributeName(prefix, data.version);
    if (!parsed) {
      return undefined;
    }
    const definition = data.attributes.get(parsed.key);
    if (!definition || definition.inheritable === false || parsed.key === 'hx-on') {
      return undefined;
    }

    const used = new Set(parsed.modifiers);
    for (const mod of htmx4AttributeModifiers) {
      if (used.has(mod.value)) continue;
      // :append after :inherited is the only valid ordering
      if (mod.value === 'inherited' && used.has('append')) continue;
      push(`${prefix}:${mod.value}`, mod.description, mod.value === 'inherited' ? '0' : '1');
    }
    if (!used.size) {
      push(`${prefix}:inherited:append`, 'Inherit this value and append it to the value inherited from ancestors.', '2');
    }

    return items;
  }

  private eventItem(label: string, description: string, detail: string, sortText: string, range?: vscode.Range): vscode.CompletionItem {
    const item = new vscode.CompletionItem(label, vscode.CompletionItemKind.Event);
    item.documentation = new vscode.MarkdownString(description);
    item.detail = detail;
    item.sortText = sortText;
    item.filterText = label;
    if (range) {
      item.range = range;
    }
    item.insertText = new vscode.SnippetString(`${label}="$1"$0`);
    return item;
  }

  /** Range from the last occurrence of `prefix` up to the cursor. */
  private rangeFrom(textBeforeCursor: string, prefix: string, position: vscode.Position): vscode.Range | undefined {
    const startCol = textBeforeCursor.lastIndexOf(prefix);
    if (startCol === -1) return undefined;
    return new vscode.Range(position.line, startCol, position.line, position.character);
  }
}

import * as vscode from 'vscode';
import { htmx4RemovedAttributes } from '../data/htmx4';
import {
  HtmxDataSet,
  ParsedAttributeName,
  getHtmx4EventRename,
  getUnknownModifiers,
  parseAttributeName,
} from '../data/version';
import { getActiveDataSet } from '../utils/config';

/**
 * Provides hover documentation for HTMX attributes.
 * When hovering over any hx-* attribute, shows a rich Markdown tooltip
 * with description, valid values, examples, and a link to official docs.
 * The documentation follows the htmxIntelliSense.htmxVersion setting.
 */
export class HtmxHoverProvider implements vscode.HoverProvider {

  provideHover(
    document: vscode.TextDocument,
    position: vscode.Position,
    _token: vscode.CancellationToken
  ): vscode.Hover | undefined {
    const config = vscode.workspace.getConfiguration('htmxIntelliSense', document.uri);
    if (!config.get<boolean>('enableHover', true)) {
      return undefined;
    }

    const range = document.getWordRangeAtPosition(position, /hx-[a-zA-Z0-9_:.-]+/);
    if (!range) {
      return undefined;
    }

    const word = document.getText(range);
    const data = getActiveDataSet(document);

    // Tag names such as <hx-partial> are not attributes
    const charBefore = range.start.character > 0
      ? document.getText(new vscode.Range(range.start.translate(0, -1), range.start))
      : '';
    if (charBefore === '<' || charBefore === '/') {
      return data.version === '4' && word.toLowerCase() === 'hx-partial'
        ? this.providePartialTagHover(range)
        : undefined;
    }

    // htmx 4: attributes removed or renamed since htmx 2
    if (data.version === '4') {
      const removed = htmx4RemovedAttributes.get(word.toLowerCase());
      if (removed) {
        return this.provideRemovedHover(word, removed, range);
      }
    }

    const parsed = parseAttributeName(word, data.version);

    // hx-on:<event>, hx-on::<event> or hx-on--<event> (JSX)
    if (parsed?.key === 'hx-on' && parsed.eventName !== undefined) {
      return this.provideHxOnHover(word, parsed, range, data);
    }

    const attr = parsed ? data.attributes.get(parsed.key) : undefined;
    if (!parsed || !attr) {
      return undefined;
    }

    const md = new vscode.MarkdownString();
    md.isTrusted = true;
    md.supportHtml = true;

    // Header
    md.appendMarkdown(`### \`${word}\`\n\n`);

    // Deprecated badge
    if (attr.deprecated) {
      md.appendMarkdown('**⚠ Deprecated**\n\n');
    }

    // Description
    md.appendMarkdown(`${attr.description}\n\n`);

    if (attr.extension) {
      md.appendMarkdown(`*Requires the \`${attr.extension}\` extension.*\n\n`);
    }

    // htmx 4 name parts
    if (data.version === '4') {
      this.appendHtmx4NameDetails(md, parsed);
    }

    // Values table
    if (attr.values && attr.values.length > 0) {
      md.appendMarkdown('**Values:**\n\n');
      for (const v of attr.values) {
        md.appendMarkdown(`- \`${v.value}\` ${v.description}\n`);
      }
      md.appendMarkdown('\n');
    }

    // Value hint
    if (attr.valueHint) {
      md.appendMarkdown(`**Accepts:** ${attr.valueHint}\n\n`);
    }

    // Modifiers for hx-swap
    if (parsed.key === 'hx-swap') {
      md.appendMarkdown('**Modifiers** (space-separated after the swap strategy):\n\n');
      for (const mod of data.swapModifiers) {
        md.appendMarkdown(`- \`${mod.value}\` ${mod.description}\n`);
      }
      md.appendMarkdown('\n');
      md.appendMarkdown('**Example:** `hx-swap="innerHTML swap:500ms settle:100ms"`\n\n');
    }

    // Modifiers for hx-trigger
    if (parsed.key === 'hx-trigger') {
      md.appendMarkdown('**Modifiers** (space-separated after the event):\n\n');
      for (const mod of data.triggerModifiers) {
        md.appendMarkdown(`- \`${mod.value}\` ${mod.description}\n`);
      }
      md.appendMarkdown('\n');
      md.appendMarkdown('**Examples:**\n');
      md.appendMarkdown('- `hx-trigger="click"`\n');
      md.appendMarkdown('- `hx-trigger="keyup changed delay:500ms"`\n');
      md.appendMarkdown('- `hx-trigger="every 2s"`\n');
      md.appendMarkdown('- `hx-trigger="intersect once"`\n\n');
    }

    // Extension list for hx-ext
    if (parsed.key === 'hx-ext') {
      md.appendMarkdown('**Known extensions:**\n\n');
      for (const ext of data.extensions) {
        md.appendMarkdown(`- \`${ext.name}\` ${ext.description}\n`);
      }
      md.appendMarkdown('\n');
    }

    // Examples for common attributes
    const example = this.getExample(parsed.key, data);
    if (example) {
      md.appendMarkdown(`**Example:**\n\n`);
      md.appendCodeblock(example, 'html');
      md.appendMarkdown('\n');
    }

    // Version info
    if (attr.since) {
      md.appendMarkdown(`*Since HTMX ${attr.since}*\n\n`);
    }

    // Docs link
    md.appendMarkdown(`[Official Documentation](${attr.docsUrl})`);

    return new vscode.Hover(md, range);
  }

  /**
   * htmx 4: explains the :inherited / :append modifiers and hx-status codes.
   */
  private appendHtmx4NameDetails(md: vscode.MarkdownString, parsed: ParsedAttributeName): void {
    if (parsed.statusCode) {
      md.appendMarkdown(`**Status code:** \`${parsed.statusCode}\`\n\n`);
    }

    const sep = parsed.separator;
    if (parsed.modifiers.includes('inherited')) {
      md.appendMarkdown(`**\`${sep}inherited\`**: the value is inherited by descendant elements (htmx 4 inheritance is explicit).\n\n`);
    }
    if (parsed.modifiers.includes('append')) {
      md.appendMarkdown(`**\`${sep}append\`**: the value is appended to the value inherited from an ancestor instead of replacing it.\n\n`);
    }
    for (const mod of getUnknownModifiers(parsed)) {
      md.appendMarkdown(`**⚠ Unknown modifier \`${sep}${mod}\`**: htmx 4 only understands \`${sep}inherited\` and \`${sep}append\`.\n\n`);
    }
  }

  /**
   * htmx 4: hover for attributes removed or renamed since htmx 2.
   */
  private provideRemovedHover(word: string, removed: { message: string; replacement?: string }, range: vscode.Range): vscode.Hover {
    const md = new vscode.MarkdownString();
    md.isTrusted = true;
    md.appendMarkdown(`### \`${word}\`\n\n`);
    md.appendMarkdown(`**⚠ Not available in htmx 4.** ${removed.message}\n\n`);
    md.appendMarkdown('[What\'s new in htmx 4](https://four.htmx.org/docs/whats-new-in-htmx-4/)');
    return new vscode.Hover(md, range);
  }

  /**
   * htmx 4: hover for the <hx-partial> response tag.
   */
  private providePartialTagHover(range: vscode.Range): vscode.Hover {
    const md = new vscode.MarkdownString();
    md.isTrusted = true;
    md.appendMarkdown('### `<hx-partial>`\n\n');
    md.appendMarkdown('Response tag that swaps its content into a target element. A response can contain several partials, each swapped independently. ');
    md.appendMarkdown('Attributes: `hx-target` (or `id` as shorthand for `#id`) and `hx-swap` (default `innerHTML`). ');
    md.appendMarkdown('A response made only of partials leaves the main target untouched.\n\n');
    md.appendCodeblock('<hx-partial hx-target="#messages" hx-swap="beforeend">\n  <div>New message</div>\n</hx-partial>', 'html');
    md.appendMarkdown('\nTemplate engines that strip unknown tags can use `<template hx type="partial" hx-target="...">`.\n\n');
    md.appendMarkdown('[Official Documentation](https://four.htmx.org/reference/tags/hx-partial/)');
    return new vscode.Hover(md, range);
  }

  /**
   * Provides hover info for hx-on:<event> attributes.
   */
  private provideHxOnHover(word: string, parsed: ParsedAttributeName, range: vscode.Range, data: HtmxDataSet): vscode.Hover {
    const eventName = parsed.eventName ?? '';
    const docsUrl = data.attributes.get('hx-on')?.docsUrl ?? 'https://htmx.org/attributes/hx-on/';
    const md = new vscode.MarkdownString();
    md.isTrusted = true;

    md.appendMarkdown(`### \`${word}\`\n\n`);
    md.appendMarkdown(`Inline event handler for the \`${eventName}\` event.\n\n`);
    md.appendMarkdown(`The handler receives the event object as \`event\`.\n\n`);

    if (/^htmx[:-]/.test(eventName)) {
      md.appendMarkdown(`This is an HTMX lifecycle event. It fires during HTMX request processing.\n\n`);
      if (data.version === '4' && parsed.separator === ':') {
        const known = data.htmxEvents.find(e => e.name.toLowerCase() === eventName.toLowerCase());
        if (known) {
          md.appendMarkdown(`${known.description}\n\n`);
        }
        const rename = getHtmx4EventRename(eventName);
        if (rename) {
          md.appendMarkdown(`**⚠ htmx 2 event name.** In htmx 4 use \`${rename}\`.\n\n`);
        } else if (rename === null) {
          md.appendMarkdown('**⚠ This event was removed in htmx 4.**\n\n');
        }
        if (word.toLowerCase().startsWith('hx-on:htmx:')) {
          md.appendMarkdown(`Shorthand: \`hx-on::${eventName.substring(5)}\`\n\n`);
        }
      }
    } else {
      md.appendMarkdown(`This is a standard DOM event.\n\n`);
    }

    md.appendMarkdown('**Example:**\n\n');
    md.appendCodeblock(`<button ${word}="alert(event.type)">Click</button>`, 'html');
    md.appendMarkdown('\n');
    md.appendMarkdown(`[Official Documentation](${docsUrl})`);

    return new vscode.Hover(md, range);
  }

  /**
   * Returns an HTML example for the given attribute.
   */
  private getExample(attrName: string, data: HtmxDataSet): string | undefined {
    const examples: Record<string, string> = {
      'hx-get': '<button hx-get="/api/data" hx-target="#result">Load</button>',
      'hx-post': '<form hx-post="/api/submit" hx-target="#result">\n  <input name="email" />\n  <button>Submit</button>\n</form>',
      'hx-put': '<form hx-put="/api/items/1" hx-target="#item-1">Update</form>',
      'hx-patch': '<button hx-patch="/api/items/1" hx-target="#item-1">Patch</button>',
      'hx-delete': '<button hx-delete="/api/items/1" hx-confirm="Are you sure?">Delete</button>',
      'hx-target': '<div hx-get="/data" hx-target="#results">Load into #results</div>',
      'hx-swap': '<div hx-get="/items" hx-swap="beforeend">Append items</div>',
      'hx-trigger': '<input hx-get="/search" hx-trigger="keyup changed delay:500ms" />',
      'hx-boost': '<nav hx-boost="true">\n  <a href="/page">Boosted link</a>\n</nav>',
      'hx-indicator': '<button hx-get="/slow" hx-indicator="#spinner">Load</button>\n<div id="spinner" class="htmx-indicator">Loading...</div>',
      'hx-confirm': '<button hx-delete="/item/1" hx-confirm="Delete this item?">Delete</button>',
      'hx-include': '<button hx-post="/submit" hx-include="[name=token]">Submit</button>',
      'hx-vals': '<button hx-post="/action" hx-vals=\'{"key": "value"}\'>Go</button>',
      'hx-push-url': '<a hx-get="/page" hx-push-url="true">Navigate</a>',
      'hx-select': '<div hx-get="/page" hx-select="#content">Load partial</div>',
      'hx-ext': '<body hx-ext="json-enc">\n  <form hx-post="/api">...</form>\n</body>',
      'hx-sync': '<input hx-get="/search" hx-trigger="keyup" hx-sync="closest form:abort" />',
      'hx-preserve': '<video id="player" hx-preserve="true">...</video>',
    };

    const htmx4Examples: Record<string, string> = {
      'hx-boost': '<nav hx-boost:inherited="true">\n  <a href="/page">Boosted link</a>\n</nav>',
      'hx-query': '<button hx-query="/search">Search</button>',
      'hx-action': '<form hx-action="/contacts" method="post" hx-target="#results">\n  <input name="name" required>\n  <button>Create</button>\n</form>',
      'hx-method': '<button hx-action="/api/users/1" hx-method="delete">Delete</button>',
      'hx-status': '<form hx-post="/save" hx-status:422="target:#errors select:#errors" hx-status:5xx="swap:none">...</form>',
      'hx-config': '<button hx-get="/slow-report" hx-config="timeout:30s">Report</button>',
      'hx-disable': '<form hx-post="/save" hx-disable="find button">\n  <button>Save</button>\n</form>',
      'hx-ignore': '<div hx-ignore>\n  <!-- htmx does not process anything here -->\n</div>',
      'hx-morph-skip': '<custom-widget hx-morph-skip>...</custom-widget>',
      'hx-morph-skip-children': '<div class="chart" hx-morph-skip-children>...</div>',
      'hx-history-elt': '<main hx-history-elt>...</main>',
      'hx-sse:connect': '<div hx-sse:connect="/events" hx-sse:close="done"></div>',
      'hx-ws:connect': '<div hx-ws:connect="/chat" hx-target="#messages" hx-swap="beforeend">\n  <form hx-ws:send><input name="message"></form>\n  <div id="messages"></div>\n</div>',
      'hx-ws:send': '<form hx-ws:send><input name="message"></form>',
      'hx-preload': '<button hx-get="/details" hx-preload="mouseover">Details</button>',
      'hx-pending': '<form hx-post="/message" hx-target="#messages" hx-swap="beforeend" hx-pending="#sending">...</form>',
      'hx-include': '<main hx-include:inherited="#csrf">\n  <button hx-post="/save" hx-include:append="[name=email]">Save</button>\n</main>',
      'hx-confirm': '<div hx-confirm:inherited="Are you sure?">\n  <button hx-delete="/account">Delete</button>\n</div>',
      'hx-sync': '<input hx-get="/search" hx-trigger="input changed delay:500ms" hx-sync="this:replace" />',
    };

    if (data.version === '4') {
      return htmx4Examples[attrName] ?? (attrName === 'hx-ext' ? undefined : examples[attrName]);
    }
    return examples[attrName];
  }
}

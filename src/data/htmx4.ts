import type { HtmxAttribute, HtmxAttributeValue } from './attributes';
import type { EventDefinition } from './events';
import type { HtmxExtension } from './extensions';

/**
 * HTMX 4 data set.
 * Sourced from https://four.htmx.org/reference/ and the htmx 4 source
 * (https://github.com/bigskysoftware/htmx/tree/four).
 */

const DOCS = 'https://four.htmx.org/reference/attributes';
const EXT_DOCS = 'https://four.htmx.org/extensions';

const attrDocs = (name: string): string => `${DOCS}/${name}/`;
const extDocs = (name: string): string => `${EXT_DOCS}/${name}/`;

/** Swap styles shared by hx-swap, hx-swap-oob, hx-status swap:, etc. */
export const htmx4SwapStyles: HtmxAttributeValue[] = [
  { value: 'innerHTML', description: 'Replace the content inside the target (default)' },
  { value: 'outerHTML', description: 'Replace the entire target element' },
  { value: 'textContent', description: 'Replace the text content of the target, without parsing HTML' },
  { value: 'beforebegin', description: 'Insert before the target element (alias: before)' },
  { value: 'afterbegin', description: 'Insert as the first child of the target (alias: prepend)' },
  { value: 'beforeend', description: 'Insert as the last child of the target (alias: append)' },
  { value: 'afterend', description: 'Insert after the target element (alias: after)' },
  { value: 'before', description: 'Alias of beforebegin' },
  { value: 'prepend', description: 'Alias of afterbegin' },
  { value: 'append', description: 'Alias of beforeend' },
  { value: 'after', description: 'Alias of afterend' },
  { value: 'innerMorph', description: 'Morph the content inside the target, preserving state and focus' },
  { value: 'outerMorph', description: 'Morph the entire target element, preserving state and focus' },
  { value: 'outerSync', description: 'Morph the target attributes, then replace its children' },
  { value: 'delete', description: 'Remove the target element, ignoring the response' },
  { value: 'none', description: 'Insert nothing (out-of-band and partial swaps still run)' },
  { value: 'upsert', description: 'Update elements by id and insert new ones (requires the hx-upsert extension)' },
  { value: 'download', description: 'Save the response as a file download (requires the hx-download extension)' },
];

export const htmx4ValidSwapValues = new Set(htmx4SwapStyles.map(s => s.value));

/** hx-swap modifiers (htmx 4 names, camelCase) */
export const htmx4SwapModifiers: HtmxAttributeValue[] = [
  { value: 'transition:', description: 'Use the View Transitions API for this swap (transition:true)' },
  { value: 'swap:', description: 'Delay before the swap (e.g. swap:500ms, default 0ms)' },
  { value: 'settle:', description: 'Delay between swap and settle (e.g. settle:200ms, default 1ms)' },
  { value: 'ignoreTitle:', description: 'Do not update the page <title> from the response (ignoreTitle:true)' },
  { value: 'scroll:', description: 'Scroll the target (or scrollTarget) to top or bottom (scroll:top, scroll:bottom)' },
  { value: 'scrollTarget:', description: 'Element to scroll, CSS or extended selector (e.g. scrollTarget:window)' },
  { value: 'show:', description: 'Scroll to show the target (or showTarget) in the viewport (show:top, show:bottom, show:none)' },
  { value: 'showTarget:', description: 'Element to show, CSS or extended selector (e.g. showTarget:#other)' },
  { value: 'focusScroll:', description: 'Scroll the focused element into view after the swap (focusScroll:true)' },
  { value: 'target:', description: 'Swap target, alternative to hx-target (e.g. target:#results)' },
  { value: 'strip:', description: 'Remove the outer element of the response (strip:true)' },
  { value: 'swapEmpty', description: 'Swap the main target even when no main content remains after OOB/partial extraction' },
];

/** Modifier keys valid in hx-swap, including those added by core extensions. */
export const htmx4SwapModifierKeys = new Set([
  ...htmx4SwapModifiers.map(m => m.value.replace(/:$/, '')),
  // hx-upsert extension
  'sort', 'key', 'prepend',
]);

/** hx-trigger modifiers in htmx 4 */
export const htmx4TriggerModifiers: HtmxAttributeValue[] = [
  { value: 'once', description: 'Fire once, then stop listening' },
  { value: 'changed', description: "Only fire if the element's value changed" },
  { value: 'delay:', description: 'Wait before firing; resets if the event fires again (debounce)' },
  { value: 'throttle:', description: 'Fire, then ignore further events for the interval' },
  { value: 'from:', description: 'Listen on another element (CSS or extended selector, or self / outside)' },
  { value: 'target:', description: 'Only fire if event.target matches the CSS selector' },
  { value: 'prevent', description: 'Call event.preventDefault()' },
  { value: 'stop', description: 'Call event.stopPropagation() (alias: consume)' },
  { value: 'consume', description: 'Call event.stopPropagation() (alias: stop)' },
  { value: 'halt', description: 'Shorthand for prevent stop' },
  { value: 'capture', description: 'Listen during the capture phase' },
  { value: 'passive', description: 'Register a passive listener' },
  { value: 'root:', description: 'intersect/revealed: scrollable container used as the intersection root' },
  { value: 'rootMargin:', description: 'intersect/revealed: expand or shrink the root bounds' },
  { value: 'threshold:', description: 'intersect/revealed: minimum visible fraction (0-1) before firing' },
];

/** Extended selectors usable in hx-target, hx-include, hx-indicator, hx-disable, etc. */
export const htmx4TargetValues: { value: string; description: string; snippet: string }[] = [
  { value: 'this', description: 'The element itself (default target)', snippet: 'this' },
  { value: 'closest ', description: 'Nearest ancestor (or the element itself) matching the selector', snippet: 'closest ${1:selector}' },
  { value: 'find ', description: 'First descendant matching the selector', snippet: 'find ${1:selector}' },
  { value: 'findAll ', description: 'All descendants matching the selector', snippet: 'findAll ${1:selector}' },
  { value: 'next', description: 'Next sibling element, or with a selector the first match after this element', snippet: 'next' },
  { value: 'previous', description: 'Previous sibling element, or with a selector the first match before this element', snippet: 'previous' },
  { value: 'body', description: 'The document body', snippet: 'body' },
  { value: 'document', description: 'The document', snippet: 'document' },
  { value: 'window', description: 'The window', snippet: 'window' },
  { value: 'host', description: 'The shadow root host (inside a web component)', snippet: 'host' },
];

/** hx-sync strategies */
export const htmx4SyncValues: { value: string; description: string; snippet: string }[] = [
  { value: 'this:drop', description: 'Ignore new requests while another is running (default)', snippet: 'this:drop' },
  { value: 'this:abort', description: 'Drop this request if another is running; abort it if another starts', snippet: 'this:abort' },
  { value: 'this:replace', description: 'Abort the running request and start the new one', snippet: 'this:replace' },
  { value: 'this:queue', description: 'Queue new requests', snippet: 'this:queue' },
  { value: 'this:queue first', description: 'Queue: keep the first waiting request', snippet: 'this:queue first' },
  { value: 'this:queue last', description: 'Queue: keep the last waiting request', snippet: 'this:queue last' },
  { value: 'this:queue all', description: 'Queue: keep every waiting request', snippet: 'this:queue all' },
  { value: 'closest form:abort', description: 'Share the closest form queue; abort if the form submits', snippet: 'closest ${1:form}:abort' },
  { value: 'closest form:drop', description: 'Share the closest form queue; drop while the form request runs', snippet: 'closest ${1:form}:drop' },
  { value: 'closest form:replace', description: 'Share the closest form queue; replace the running request', snippet: 'closest ${1:form}:replace' },
];

/** hx-config option keys (HCON or JSON) */
export const htmx4ConfigKeys: HtmxAttributeValue[] = [
  { value: 'timeout:', description: 'Request timeout (e.g. timeout:5s or 5000 ms)' },
  { value: 'credentials:', description: 'Fetch credentials mode: omit, same-origin, include' },
  { value: 'cache:', description: 'Fetch cache mode: default, no-cache, reload, ...' },
  { value: 'redirect:', description: 'Fetch redirect mode: follow, error, manual' },
  { value: 'referrer:', description: 'Referrer URL or no-referrer' },
  { value: 'integrity:', description: 'Subresource integrity value' },
  { value: 'validate:', description: 'Whether to validate the form before submission (true/false)' },
];

/** hx-status:<code> value keys */
export const htmx4StatusKeys: HtmxAttributeValue[] = [
  { value: 'swap:', description: 'Swap style for this status code (e.g. swap:none)' },
  { value: 'target:', description: 'CSS selector for the swap target (overrides hx-target)' },
  { value: 'select:', description: 'CSS selector to pick content from the response (overrides hx-select)' },
  { value: 'push:', description: 'Push a URL into history: true, false or a URL' },
  { value: 'replace:', description: 'Replace the current URL: true, false or a URL' },
  { value: 'transition:', description: 'Use the View Transitions API for this swap (true/false)' },
];

/** Values accepted by hx-method */
export const htmx4MethodValues: HtmxAttributeValue[] = [
  { value: 'get', description: 'HTTP GET' },
  { value: 'post', description: 'HTTP POST' },
  { value: 'put', description: 'HTTP PUT' },
  { value: 'patch', description: 'HTTP PATCH' },
  { value: 'delete', description: 'HTTP DELETE' },
  { value: 'query', description: 'HTTP QUERY (safe, idempotent, sends a body)' },
];

/** The only attribute name modifiers htmx 4 understands. */
export const htmx4AttributeModifiers: HtmxAttributeValue[] = [
  { value: 'inherited', description: 'Make this value inherited by descendant elements (htmx 4 inheritance is explicit)' },
  { value: 'append', description: 'Append this value to the inherited value instead of replacing it' },
];

const verb = (method: string, extra = ''): HtmxAttribute => ({
  name: method,
  description: `Issues a ${method.toUpperCase()} request to the given URL and swaps the response into the DOM using hx-target and hx-swap.${extra}`,
  valueHint: 'URL path (e.g. /api/items)',
  docsUrl: attrDocs(`hx-${method}`),
  since: '4.0.0',
});

/**
 * HTMX 4 attributes keyed by their full name.
 * Namespaced extension attributes are keyed as "hx-<ns>:<name>" (e.g. hx-sse:connect).
 */
export const htmx4Attributes: Map<string, HtmxAttribute> = new Map<string, HtmxAttribute>([
  // ── Requests ────────────────────────────────────────────
  ['hx-get', verb('get')],
  ['hx-post', verb('post')],
  ['hx-put', verb('put')],
  ['hx-patch', verb('patch')],
  ['hx-delete', verb('delete', ' In htmx 4 it no longer includes the enclosing form data.')],
  ['hx-query', verb('query', ' QUERY is a safe, idempotent method that sends parameters in the request body.')],
  ['hx-action', {
    name: 'action',
    description: 'Specifies the URL that receives the request, mirroring the native action attribute. The method comes from hx-method, formmethod, the form method, or defaults to GET.',
    valueHint: 'URL path (e.g. /contacts)',
    docsUrl: attrDocs('hx-action'),
    since: '4.0.0',
  }],
  ['hx-method', {
    name: 'method',
    description: 'Specifies the HTTP method for the request, typically paired with hx-action. Overrides formmethod and the native form method; shorthand attributes like hx-post win over it.',
    values: htmx4MethodValues,
    docsUrl: attrDocs('hx-method'),
    since: '4.0.0',
  }],

  // ── Request control ────────────────────────────────────
  ['hx-trigger', {
    name: 'trigger',
    description: 'Controls which events trigger the request. Defaults to change for inputs, submit for forms and click for everything else. Syntax: <event>[<filter>] <modifiers> [, ...].',
    values: [
      { value: 'click', description: 'Mouse click (default for most elements)' },
      { value: 'submit', description: 'Form submission (default for forms)' },
      { value: 'change', description: 'Value change (default for inputs)' },
      { value: 'input', description: 'Every input change' },
      { value: 'keyup', description: 'Key release' },
      { value: 'load', description: 'When the element is loaded into the DOM' },
      { value: 'revealed', description: 'When the element enters the viewport (fires once)' },
      { value: 'intersect', description: 'Every time the element intersects the viewport' },
      { value: 'every 1s', description: 'Poll on an interval (e.g. every 2s)' },
    ],
    valueHint: 'event[filter] [modifiers][, ...]',
    docsUrl: attrDocs('hx-trigger'),
    hasModifiers: true,
  }],
  ['hx-swap', {
    name: 'swap',
    description: 'Controls how the response is inserted relative to the target. Defaults to innerHTML (htmx.config.defaultSwap). Accepts space-separated modifiers.',
    values: htmx4SwapStyles,
    docsUrl: attrDocs('hx-swap'),
    hasModifiers: true,
  }],
  ['hx-target', {
    name: 'target',
    description: 'Specifies where to insert the response. Defaults to this. Accepts a CSS selector or an extended selector (closest, find, findAll, next, previous, ...).',
    values: htmx4TargetValues.map(t => ({ value: t.value, description: t.description })),
    valueHint: 'CSS or extended selector',
    docsUrl: attrDocs('hx-target'),
  }],
  ['hx-select', {
    name: 'select',
    description: 'Selects the part of the response to swap, using a CSS selector matched against the response.',
    valueHint: 'CSS selector (e.g. #content)',
    docsUrl: attrDocs('hx-select'),
  }],
  ['hx-swap-oob', {
    name: 'swap-oob',
    description: 'Marks response content to be swapped outside the main target, by matching id or a selector. OOB swaps run after the main swap in htmx 4.',
    values: [
      { value: 'true', description: 'Swap this element inline by matching its id (same as outerHTML)' },
      ...htmx4SwapStyles.filter(s => !['upsert', 'download', 'before', 'after', 'prepend', 'append'].includes(s.value)),
    ],
    valueHint: 'true, a swap style, or <swap style>:<CSS selector>',
    docsUrl: attrDocs('hx-swap-oob'),
  }],
  ['hx-select-oob', {
    name: 'select-oob',
    description: 'Selects response elements to swap outside the main target. Comma-separated CSS selectors, each with an optional :<swap style> (default outerHTML).',
    valueHint: 'Selectors, e.g. #alert,#sidebar:afterbegin',
    docsUrl: attrDocs('hx-select-oob'),
  }],
  ['hx-confirm', {
    name: 'confirm',
    description: 'Asks for confirmation (window.confirm by default) before issuing the request. Fires the htmx:confirm event.',
    valueHint: 'Confirmation message text',
    docsUrl: attrDocs('hx-confirm'),
  }],
  ['hx-on', {
    name: 'on',
    description: 'Runs inline JavaScript when an event fires. Simple form: hx-on:<event>="code" (hx-on::before:request is shorthand for hx-on:htmx:before:request). Extended form: hx-on="<event> <modifiers> -> code". Not inherited.',
    valueHint: 'JavaScript (or "event [modifiers] -> code" in the extended form)',
    docsUrl: attrDocs('hx-on'),
    inheritable: false,
  }],

  // ── Data ───────────────────────────────────────────────
  ['hx-vals', {
    name: 'vals',
    description: 'Adds values to the request parameters. Accepts JSON or a js: prefixed expression (evaluated at request time, may return a Promise). Use :append to merge with inherited values.',
    valueHint: 'JSON object or js:{...}',
    docsUrl: attrDocs('hx-vals'),
  }],
  ['hx-include', {
    name: 'include',
    description: 'Includes additional element values in the request. Takes a CSS or extended selector; non-input elements include all their inputs.',
    valueHint: 'CSS or extended selector',
    docsUrl: attrDocs('hx-include'),
  }],
  ['hx-headers', {
    name: 'headers',
    description: 'Adds headers to the request. Accepts JSON, or a js:/javascript: prefixed expression. Not inherited unless :inherited is used.',
    valueHint: 'JSON object or js:{...}',
    docsUrl: attrDocs('hx-headers'),
  }],
  ['hx-encoding', {
    name: 'encoding',
    description: 'Changes the request encoding. Requests use application/x-www-form-urlencoded by default; use multipart/form-data for file uploads.',
    values: [{ value: 'multipart/form-data', description: 'Multipart encoding (required for file uploads)' }],
    docsUrl: attrDocs('hx-encoding'),
  }],

  // ── History ────────────────────────────────────────────
  ['hx-push-url', {
    name: 'push-url',
    description: 'Pushes a URL into browser history. Core htmx restores history by re-fetching the URL (use the hx-history-cache extension for DOM snapshots).',
    values: [
      { value: 'true', description: 'Push the fetched URL' },
      { value: 'false', description: 'Do not push (overrides inheritance or hx-boost)' },
    ],
    valueHint: 'true, false, or a URL',
    docsUrl: attrDocs('hx-push-url'),
  }],
  ['hx-replace-url', {
    name: 'replace-url',
    description: 'Replaces the current URL in browser history without adding an entry.',
    values: [
      { value: 'true', description: 'Replace with the fetched URL' },
      { value: 'false', description: 'Do not replace (overrides inheritance)' },
    ],
    valueHint: 'true, false, or a URL',
    docsUrl: attrDocs('hx-replace-url'),
  }],
  ['hx-history-elt', {
    name: 'history-elt',
    description: 'Marks the element that is swapped on history restore. Falls back to <body> when absent.',
    docsUrl: attrDocs('hx-history-elt'),
    booleanAttribute: true,
    inheritable: false,
  }],

  // ── Enhancements ───────────────────────────────────────
  ['hx-boost', {
    name: 'boost',
    description: 'Makes links and forms use AJAX: GET/POST to href/action, push URL, swap into <body> with outerSync. Accepts true/false or a config string (swap:STYLE target:SELECTOR select:SELECTOR).',
    values: [
      { value: 'true', description: 'Boost this element (use hx-boost:inherited for descendants)' },
      { value: 'false', description: 'Disable boosting' },
    ],
    valueHint: 'true, false, or "swap:... target:... select:..."',
    docsUrl: attrDocs('hx-boost'),
  }],

  // ── Advanced ───────────────────────────────────────────
  ['hx-indicator', {
    name: 'indicator',
    description: 'Selects the elements that receive the htmx-request class during the request. Defaults to the requesting element.',
    valueHint: 'CSS or extended selector (e.g. #spinner, closest form)',
    docsUrl: attrDocs('hx-indicator'),
  }],
  ['hx-status', {
    name: 'status',
    description: 'Overrides swap behavior by HTTP status code: hx-status:<code>="key:value ...". Codes can be exact (404), or wildcards (50x, 5xx). Keys: swap, target, select, push, replace, transition.',
    valueHint: 'space-separated key:value pairs (e.g. swap:none)',
    docsUrl: attrDocs('hx-status'),
  }],
  ['hx-sync', {
    name: 'sync',
    description: 'Coordinates concurrent requests between elements. Syntax: SELECTOR:STRATEGY with strategies drop (default), abort, replace, queue [first|last|all].',
    values: htmx4SyncValues.map(s => ({ value: s.value, description: s.description })),
    valueHint: 'SELECTOR:STRATEGY',
    docsUrl: attrDocs('hx-sync'),
  }],
  ['hx-validate', {
    name: 'validate',
    description: 'Validates the element with the HTML5 Validation API before sending the request. Forms validate by default; set to true on <input>, <textarea> or <select>.',
    values: [
      { value: 'true', description: 'Validate before issuing the request' },
      { value: 'false', description: 'Do not validate' },
    ],
    docsUrl: attrDocs('hx-validate'),
  }],
  ['hx-disable', {
    name: 'disable',
    description: 'Adds the disabled attribute to the selected elements while the request is in flight (this was hx-disabled-elt in htmx 2). To stop htmx processing an element use hx-ignore.',
    values: htmx4TargetValues
      .filter(t => ['this', 'closest ', 'find ', 'next', 'previous'].includes(t.value))
      .map(t => ({ value: t.value, description: t.description })),
    valueHint: 'CSS or extended selector, comma-separated',
    docsUrl: attrDocs('hx-disable'),
    since: '4.0.0',
  }],
  ['hx-ignore', {
    name: 'ignore',
    description: 'Disables htmx processing for the element and all its children (this was hx-disable in htmx 2). The value is ignored and it cannot be reversed by descendants.',
    docsUrl: attrDocs('hx-ignore'),
    booleanAttribute: true,
    inheritable: false,
    since: '4.0.0',
  }],
  ['hx-preserve', {
    name: 'preserve',
    description: 'Keeps the element unchanged when an ancestor is swapped. Matches by id, so use a stable id and include it in the response.',
    values: [{ value: 'true', description: 'Preserve this element during swaps' }],
    docsUrl: attrDocs('hx-preserve'),
    booleanAttribute: true,
    inheritable: false,
  }],
  ['hx-morph-skip', {
    name: 'morph-skip',
    description: 'Leaves the element (attributes and children) untouched during morph swaps (innerMorph, outerMorph). The value is ignored.',
    docsUrl: attrDocs('hx-morph-skip'),
    booleanAttribute: true,
    inheritable: false,
    since: '4.0.0',
  }],
  ['hx-morph-skip-children', {
    name: 'morph-skip-children',
    description: 'Morphs the element attributes but leaves its children untouched during morph swaps. The value is ignored.',
    docsUrl: attrDocs('hx-morph-skip-children'),
    booleanAttribute: true,
    inheritable: false,
    since: '4.0.0',
  }],
  ['hx-config', {
    name: 'config',
    description: 'Configures request behavior with HCON (timeout:5s) or JSON ({"timeout":5000}). Options: timeout, credentials, cache, redirect, referrer, integrity, validate. Replaces htmx 2 hx-request.',
    valueHint: 'HCON (key:value ...) or JSON',
    docsUrl: attrDocs('hx-config'),
    since: '4.0.0',
  }],

  // ── Extension attributes ───────────────────────────────
  ['hx-preload', {
    name: 'preload',
    description: 'Preloads the request before the user triggers it (default on mousedown). All preload requests send HX-Preloaded: true.',
    values: [
      { value: 'mousedown', description: 'Preload on mousedown (default)' },
      { value: 'mouseover', description: 'Preload on hover' },
      { value: 'focus', description: 'Preload on focus' },
      { value: 'touchstart', description: 'Preload on touch start' },
    ],
    docsUrl: extDocs('hx-preload'),
    extension: 'hx-preload',
    booleanAttribute: true,
  }],
  ['hx-pending', {
    name: 'pending',
    description: 'Shows custom content (a <template> selected by CSS selector) while the request is in flight; replaced by the response or removed on error.',
    valueHint: 'CSS selector of a template (e.g. #sending)',
    docsUrl: extDocs('hx-pending'),
    extension: 'hx-pending',
  }],
  ['hx-sse:connect', {
    name: 'sse:connect',
    description: 'Opens a persistent Server-Sent Events connection with a GET request (replaces sse-connect). Unnamed messages swap using hx-target/hx-swap; named messages dispatch DOM events.',
    valueHint: 'URL path (e.g. /events)',
    docsUrl: extDocs('hx-sse'),
    extension: 'hx-sse',
  }],
  ['hx-sse:close', {
    name: 'sse:close',
    description: 'Closes the SSE connection after a matching named event arrives (replaces sse-close).',
    valueHint: 'Event name (e.g. done)',
    docsUrl: extDocs('hx-sse'),
    extension: 'hx-sse',
  }],
  ['hx-ws:connect', {
    name: 'ws:connect',
    description: 'Opens a WebSocket connection (replaces ws-connect). Incoming HTML swaps using the connection hx-target/hx-swap.',
    valueHint: 'URL path (e.g. /chat)',
    docsUrl: extDocs('hx-ws'),
    extension: 'hx-ws',
  }],
  ['hx-ws:send', {
    name: 'ws:send',
    description: 'Sends form data and hx-vals as JSON over the nearest hx-ws:connect (replaces ws-send). The value is ignored.',
    docsUrl: extDocs('hx-ws'),
    extension: 'hx-ws',
    booleanAttribute: true,
  }],
  ['hx-multipart:connect', {
    name: 'multipart:connect',
    description: 'Opens a persistent GET request that streams a multipart/mixed response and reconnects when it ends.',
    valueHint: 'URL path (e.g. /events)',
    docsUrl: extDocs('hx-multipart'),
    extension: 'hx-multipart',
  }],
  ['hx-multipart:close', {
    name: 'multipart:close',
    description: 'Closes the multipart connection after a part fires the named HX-Trigger event.',
    valueHint: 'Event name (e.g. done)',
    docsUrl: extDocs('hx-multipart'),
    extension: 'hx-multipart',
  }],
  ['hx-head', {
    name: 'head',
    description: 'Set on a response <head> (or a head child) to choose how the document head is updated.',
    values: [
      { value: 'merge', description: 'Add new elements and remove those missing from the response (default when targeting body)' },
      { value: 'append', description: 'Add new elements without removing existing ones (default otherwise)' },
      { value: 're-eval', description: 'On a head child: replace and re-run it on every response' },
    ],
    docsUrl: extDocs('hx-head'),
    extension: 'hx-head',
    inheritable: false,
  }],
  ['hx-live', {
    name: 'live',
    description: 'Runs reactive JavaScript that re-evaluates as the page changes. Bind attributes with hx-live:<attr>="expr" (or the :<attr> short form).',
    valueHint: 'JavaScript',
    docsUrl: extDocs('hx-live'),
    extension: 'hx-live',
    inheritable: false,
  }],
  ['hx-targets', {
    name: 'targets',
    description: 'Swaps the same response into every element matching the selector. Overrides hx-target.',
    valueHint: 'CSS or extended selector (e.g. .alert-box)',
    docsUrl: extDocs('hx-targets'),
    extension: 'hx-targets',
  }],
  ['hx-ptag', {
    name: 'ptag',
    description: 'Initial polling tag sent as the HX-PTag request header, so the server can answer 304 when nothing changed.',
    valueHint: 'Tag value (e.g. v42 or a timestamp)',
    docsUrl: extDocs('hx-ptag'),
    extension: 'hx-ptag',
  }],
  ['hx-browser-indicator', {
    name: 'browser-indicator',
    description: 'Shows the browser native loading indicator (tab spinner) during the request. Requires the Navigation API.',
    values: [{ value: 'true', description: 'Show the browser indicator' }],
    docsUrl: extDocs('hx-browser-indicator'),
    extension: 'hx-browser-indicator',
  }],
  ['hx-nonce', {
    name: 'nonce',
    description: 'CSP nonce proving the element was rendered by trusted server code. Elements without a matching nonce have their htmx attributes stripped.',
    valueHint: 'The page CSP nonce',
    docsUrl: extDocs('hx-csp'),
    extension: 'hx-csp',
    inheritable: false,
  }],
  ['hx-prompt', {
    name: 'prompt',
    description: 'Shows a browser prompt before the request and sends the answer in the HX-Prompt header. Removed from core in htmx 4: requires the hx-prompt extension.',
    valueHint: 'Prompt text',
    docsUrl: extDocs('hx-prompt'),
    extension: 'hx-prompt',
  }],
]);

/** Attribute prefixes whose suffix is free-form (hx-on:<event>, hx-live:<attr>). */
export const htmx4DynamicPrefixes: { prefix: string; key: string }[] = [
  { prefix: 'hx-on', key: 'hx-on' },
  { prefix: 'hx-live', key: 'hx-live' },
];

/** Attributes with a sub-name after the first colon (hx-sse:connect, hx-status:404). */
export const htmx4Namespaces = new Set(['hx-sse', 'hx-ws', 'hx-multipart']);

/** htmx 2 attributes removed or renamed in htmx 4. */
export const htmx4RemovedAttributes: Map<string, { message: string; replacement?: string }> = new Map([
  ['hx-disabled-elt', { message: 'Renamed to hx-disable in htmx 4.', replacement: 'hx-disable' }],
  ['hx-vars', { message: 'Removed in htmx 4. Use hx-vals with the js: prefix.', replacement: 'hx-vals' }],
  ['hx-params', { message: 'Removed in htmx 4. Filter parameters in an htmx:config:request listener.' }],
  ['hx-ext', { message: 'Removed in htmx 4. Load an extension by including its script after htmx (optionally restrict with htmx.config.extensions).' }],
  ['hx-disinherit', { message: 'Removed in htmx 4: inheritance is explicit. Use the :inherited modifier on the parent (e.g. hx-target:inherited).' }],
  ['hx-inherit', { message: 'Removed in htmx 4: inheritance is explicit. Use the :inherited modifier on the parent (e.g. hx-target:inherited).' }],
  ['hx-request', { message: 'Removed in htmx 4. Use hx-config (e.g. hx-config="timeout:5s").', replacement: 'hx-config' }],
  ['hx-history', { message: 'Removed in htmx 4: there is no localStorage history cache. Use the hx-history-cache extension if needed.' }],
  ['hx-sse', { message: 'In htmx 4 use hx-sse:connect and hx-sse:close (hx-sse extension).', replacement: 'hx-sse:connect' }],
  ['hx-ws', { message: 'In htmx 4 use hx-ws:connect and hx-ws:send (hx-ws extension).', replacement: 'hx-ws:connect' }],
]);

/** htmx 4 core events */
export const htmx4Events: EventDefinition[] = [
  // Request lifecycle
  { name: 'htmx:config:request', description: 'Fires before request data is encoded (configure parameters and headers here)' },
  { name: 'htmx:confirm', description: 'Fires before handling hx-confirm' },
  { name: 'htmx:before:request', description: 'Fires immediately before fetch()' },
  { name: 'htmx:before:response', description: 'Fires after fetch(), before the body is read (cancellable)' },
  { name: 'htmx:after:request', description: 'Fires after the response body is read' },
  { name: 'htmx:response:error', description: 'Fires for HTTP status 400 or higher' },
  { name: 'htmx:before:swap', description: 'Fires before the DOM update' },
  { name: 'htmx:before:settle', description: 'Fires after DOM insertion, before settle tasks' },
  { name: 'htmx:after:settle', description: 'Fires after settle tasks' },
  { name: 'htmx:after:swap', description: 'Fires after the DOM update' },
  { name: 'htmx:finally:swap', description: 'Fires at the end of the swap lifecycle' },
  { name: 'htmx:finally:request', description: 'Fires after the request lifecycle ends, including failures' },
  { name: 'htmx:error', description: 'Fires after a request or swap exception' },
  { name: 'htmx:abort', description: 'Send to an element to abort its in-flight request' },
  // Elements
  { name: 'htmx:before:init', description: 'Fires before element initialization' },
  { name: 'htmx:after:init', description: 'Fires after element initialization' },
  { name: 'htmx:before:process', description: 'Fires before DOM node processing' },
  { name: 'htmx:after:process', description: 'Fires after DOM node processing' },
  { name: 'htmx:before:on:init', description: 'Fires before htmx wires the hx-on attributes on an element' },
  { name: 'htmx:before:cleanup', description: 'Fires before element data removal' },
  { name: 'htmx:after:cleanup', description: 'Fires after element data removal' },
  // History
  { name: 'htmx:before:history:update', description: 'Fires before a browser history update' },
  { name: 'htmx:after:history:update', description: 'Fires after a browser history update' },
  { name: 'htmx:after:history:push', description: 'Fires after a history push' },
  { name: 'htmx:after:history:replace', description: 'Fires after a history replacement' },
  { name: 'htmx:before:history:restore', description: 'Fires before history restoration' },
  // View transitions
  { name: 'htmx:before:viewTransition', description: 'Fires before a view transition starts' },
  { name: 'htmx:after:viewTransition', description: 'Fires after a view transition completes' },
];

/** Events fired by htmx 4 core extensions */
export const htmx4ExtensionEvents: EventDefinition[] = [
  { name: 'htmx:sse:before:connection', description: '(hx-sse) Before an SSE connection opens' },
  { name: 'htmx:sse:after:connection', description: '(hx-sse) After an SSE connection opens' },
  { name: 'htmx:sse:before:message', description: '(hx-sse) Before an SSE message is processed' },
  { name: 'htmx:sse:after:message', description: '(hx-sse) After an SSE message is processed' },
  { name: 'htmx:sse:close', description: '(hx-sse) When an SSE connection closes' },
  { name: 'htmx:sse:error', description: '(hx-sse) When an SSE error occurs' },
  { name: 'htmx:ws:before:connection', description: '(hx-ws) Before a WebSocket connection opens' },
  { name: 'htmx:ws:after:connection', description: '(hx-ws) After a WebSocket connection opens' },
  { name: 'htmx:ws:before:message:outgoing', description: '(hx-ws) Before a message is sent' },
  { name: 'htmx:ws:after:message:outgoing', description: '(hx-ws) After a message is sent' },
  { name: 'htmx:ws:before:message:incoming', description: '(hx-ws) Before an incoming message is swapped' },
  { name: 'htmx:ws:after:message:incoming', description: '(hx-ws) After an incoming message is swapped' },
  { name: 'htmx:ws:close', description: '(hx-ws) When a WebSocket connection closes' },
  { name: 'htmx:ws:error', description: '(hx-ws) When a WebSocket error occurs' },
  { name: 'htmx:multipart:before:connection', description: '(hx-multipart) Before a multipart connection opens' },
  { name: 'htmx:multipart:after:connection', description: '(hx-multipart) After a multipart connection opens' },
  { name: 'htmx:multipart:before:part', description: '(hx-multipart) Before a part is processed' },
  { name: 'htmx:multipart:after:part', description: '(hx-multipart) After a part is processed' },
  { name: 'htmx:multipart:close', description: '(hx-multipart) When a multipart connection closes' },
  { name: 'htmx:multipart:error', description: '(hx-multipart) When a multipart error occurs' },
  { name: 'htmx:head:before:merge', description: '(hx-head) Before the head is merged' },
  { name: 'htmx:head:before:add', description: '(hx-head) Before a head element is added' },
  { name: 'htmx:head:before:remove', description: '(hx-head) Before a head element is removed' },
  { name: 'htmx:head:after:merge', description: '(hx-head) After the head is merged' },
  { name: 'htmx:history:cache:before:save', description: '(hx-history-cache) Before the page is saved (cancellable)' },
  { name: 'htmx:history:cache:after:save', description: '(hx-history-cache) After the page is saved' },
  { name: 'htmx:history:cache:miss', description: '(hx-history-cache) The history entry is not in the cache' },
  { name: 'htmx:history:cache:hit', description: '(hx-history-cache) A cache entry was found (cancellable)' },
  { name: 'htmx:history:cache:before:restore', description: '(hx-history-cache) Before cached content is restored' },
  { name: 'htmx:history:cache:after:restore', description: '(hx-history-cache) After cached content is restored' },
  { name: 'htmx:download:start', description: '(hx-download) Response headers received, streaming begins' },
  { name: 'htmx:download:progress', description: '(hx-download) Fired for each chunk received' },
  { name: 'htmx:download:complete', description: '(hx-download) File download triggered in the browser' },
  { name: 'htmx:security:strip', description: '(hx-csp) Element stripped due to a missing or mismatched nonce' },
  { name: 'htmx:security:violation', description: '(hx-csp) Nonce mismatch at eval time or unsafe action URL' },
  { name: 'htmx:prompt', description: '(hx-prompt) Fired after the prompt is answered (cancellable)' },
];

/**
 * htmx 2 event names (camelCase, without the htmx: prefix) and their htmx 4 replacement.
 * A null replacement means the event was removed.
 * Source: https://four.htmx.org/docs/whats-new-in-htmx-4/#events
 */
export const htmx4EventRenames: Map<string, string | null> = new Map([
  ['afterOnLoad', 'htmx:after:request'],
  ['afterProcessNode', 'htmx:after:init'],
  ['afterRequest', 'htmx:after:request'],
  ['afterSettle', 'htmx:after:settle'],
  ['afterSwap', 'htmx:after:swap'],
  ['beforeCleanupElement', 'htmx:before:cleanup'],
  ['beforeHistorySave', 'htmx:before:history:update'],
  ['beforeOnLoad', 'htmx:before:response'],
  ['beforeProcessNode', 'htmx:before:init'],
  ['beforeRequest', 'htmx:before:request'],
  ['beforeSwap', 'htmx:before:swap'],
  ['configRequest', 'htmx:config:request'],
  ['historyCacheMiss', 'htmx:before:history:restore'],
  ['historyRestore', 'htmx:before:history:restore'],
  ['load', 'htmx:after:process'],
  ['oobAfterSwap', 'htmx:after:swap'],
  ['oobBeforeSwap', 'htmx:before:swap'],
  ['pushedIntoHistory', 'htmx:after:history:push'],
  ['replacedInHistory', 'htmx:after:history:replace'],
  ['responseError', 'htmx:response:error'],
  ['sendError', 'htmx:error'],
  ['swapError', 'htmx:error'],
  ['targetError', 'htmx:error'],
  ['timeout', 'htmx:error'],
  ['validation:validate', null],
  ['validation:failed', null],
  ['validation:halted', null],
  ['xhr:loadstart', null],
  ['xhr:loadend', 'htmx:finally:request'],
  ['xhr:progress', null],
  ['xhr:abort', 'htmx:error'],
  // htmx 2 sse/ws extension events
  ['sseOpen', 'htmx:sse:after:connection'],
  ['sseError', 'htmx:sse:error'],
  ['sseBeforeMessage', 'htmx:sse:before:message'],
  ['sseMessage', 'htmx:sse:after:message'],
  ['sseClose', 'htmx:sse:close'],
  ['wsConnecting', null],
  ['wsOpen', 'htmx:ws:after:connection'],
  ['wsClose', 'htmx:ws:close'],
  ['wsError', 'htmx:ws:error'],
  ['wsBeforeMessage', 'htmx:ws:before:message:incoming'],
  ['wsAfterMessage', 'htmx:ws:after:message:incoming'],
  ['wsConfigSend', 'htmx:ws:before:message:outgoing'],
  ['wsBeforeSend', 'htmx:ws:before:message:outgoing'],
  ['wsAfterSend', 'htmx:ws:after:message:outgoing'],
]);

/** htmx 4 core extensions (loaded by including their script; there is no hx-ext). */
export const htmx4Extensions: HtmxExtension[] = [
  { name: 'hx-multipart', description: 'Stream HTML with multipart/mixed', docsUrl: extDocs('hx-multipart') },
  { name: 'hx-sse', description: 'Stream HTML with text/event-stream (Server-Sent Events)', docsUrl: extDocs('hx-sse') },
  { name: 'hx-ws', description: 'Stream HTML and send data over WebSockets', docsUrl: extDocs('hx-ws') },
  { name: 'hx-head', description: 'Merge or append the response <head>', docsUrl: extDocs('hx-head') },
  { name: 'hx-preload', description: 'Preload requests on mousedown, hover or any event', docsUrl: extDocs('hx-preload') },
  { name: 'hx-live', description: 'Reactive attribute bindings and inline logic', docsUrl: extDocs('hx-live') },
  { name: 'hx-pending', description: 'Show custom content during requests', docsUrl: extDocs('hx-pending') },
  { name: 'hx-upsert', description: "Update or insert elements with hx-swap='upsert'", docsUrl: extDocs('hx-upsert') },
  { name: 'hx-targets', description: 'Swap the response into many elements', docsUrl: extDocs('hx-targets') },
  { name: 'hx-ptag', description: 'Skip unchanged polls with HX-PTag', docsUrl: extDocs('hx-ptag') },
  { name: 'hx-browser-indicator', description: 'Show the browser tab spinner during requests', docsUrl: extDocs('hx-browser-indicator') },
  { name: 'hx-alpine-compat', description: 'Alpine.js compatibility', docsUrl: extDocs('hx-alpine-compat') },
  { name: 'hx-history-cache', description: 'Restore history from DOM snapshots', docsUrl: extDocs('hx-history-cache') },
  { name: 'hx-csp', description: 'Run htmx under a strict Content Security Policy', docsUrl: extDocs('hx-csp') },
  { name: 'hx-download', description: "Download files with hx-swap='download'", docsUrl: extDocs('hx-download') },
  { name: 'hx-prompt', description: 'Restore htmx 2 hx-prompt', docsUrl: extDocs('hx-prompt') },
  { name: 'htmx-2-compat', description: 'Restore htmx 2 defaults and event names on htmx 4', docsUrl: extDocs('htmx-2-compat') },
];

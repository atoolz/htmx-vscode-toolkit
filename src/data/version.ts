import {
  HtmxAttribute,
  HtmxAttributeValue,
  htmxAttributes,
  swapModifiers,
  triggerModifiers,
  validSwapValues,
} from './attributes';
import { EventDefinition, htmxEvents, htmxEventsLegacy } from './events';
import { HtmxExtension, htmxExtensions } from './extensions';
import {
  htmx4Attributes,
  htmx4DynamicPrefixes,
  htmx4EventRenames,
  htmx4Events,
  htmx4ExtensionEvents,
  htmx4Extensions,
  htmx4Namespaces,
  htmx4SwapModifiers,
  htmx4TriggerModifiers,
  htmx4ValidSwapValues,
} from './htmx4';

/** Supported HTMX major versions. */
export type HtmxVersion = '2' | '4';

export const DEFAULT_HTMX_VERSION: HtmxVersion = '2';

/** Everything the providers need to know about one HTMX major version. */
export interface HtmxDataSet {
  version: HtmxVersion;
  attributes: Map<string, HtmxAttribute>;
  validSwapValues: Set<string>;
  swapModifiers: HtmxAttributeValue[];
  triggerModifiers: HtmxAttributeValue[];
  htmxEvents: EventDefinition[];
  extensions: HtmxExtension[];
}

const htmx2Data: HtmxDataSet = {
  version: '2',
  attributes: htmxAttributes,
  validSwapValues,
  swapModifiers,
  triggerModifiers,
  htmxEvents: [...htmxEvents, ...htmxEventsLegacy],
  extensions: htmxExtensions,
};

const htmx4Data: HtmxDataSet = {
  version: '4',
  attributes: htmx4Attributes,
  validSwapValues: htmx4ValidSwapValues,
  swapModifiers: htmx4SwapModifiers,
  triggerModifiers: htmx4TriggerModifiers,
  htmxEvents: [...htmx4Events, ...htmx4ExtensionEvents],
  extensions: htmx4Extensions,
};

/** Normalizes a configuration value to a supported version. */
export function normalizeVersion(value: unknown): HtmxVersion {
  return value === '4' || value === 4 ? '4' : DEFAULT_HTMX_VERSION;
}

export function getDataSet(version: HtmxVersion): HtmxDataSet {
  return version === '4' ? htmx4Data : htmx2Data;
}

/** Result of parsing an hx-* attribute name. */
export interface ParsedAttributeName {
  /** The attribute name as written */
  raw: string;
  /** Key of the definition in the data set (e.g. hx-vals, hx-sse:connect, hx-status, hx-on) */
  key: string;
  /** Name modifiers in order (htmx 4: inherited, append) */
  modifiers: string[];
  /** Status code pattern for hx-status:<code> */
  statusCode?: string;
  /** Event name for hx-on:<event> (htmx: prefix expanded for the :: shorthand) */
  eventName?: string;
  /** Free-form suffix for prefixes such as hx-live:<attr> */
  suffix?: string;
  /** The meta character used to separate the name parts */
  separator: ':' | '-';
}

const KNOWN_MODIFIERS = new Set(['inherited', 'append']);
const STATUS_CODE = /^[1-5](?:[0-9]{2}|[0-9]x|xx)$/i;

/**
 * Parses an hx-* attribute name for the given version.
 * Returns undefined when the name is not a known attribute.
 *
 * htmx 2: exact names plus hx-on:<event> / hx-on-<event>.
 * htmx 4: also hx-<attr>:inherited, hx-<attr>:append, hx-<attr>:inherited:append,
 * hx-status:<code>, namespaced extension attributes (hx-sse:connect) and the same
 * names written with "-" as meta character (htmx.config.metaCharacter = "-").
 * Unknown modifiers are returned in `modifiers` so callers can report them.
 */
export function parseAttributeName(raw: string, version: HtmxVersion): ParsedAttributeName | undefined {
  const name = raw.toLowerCase();
  const data = getDataSet(version);

  if (version === '2') {
    if (data.attributes.has(name)) {
      return { raw, key: name, modifiers: [], separator: ':' };
    }
    if (name.startsWith('hx-on:') || name.startsWith('hx-on-')) {
      // hx-on--<event> is the JSX-friendly form of hx-on:<event>
      const eventName = name.startsWith('hx-on--') ? raw.substring(7) : raw.substring(6);
      return { raw, key: 'hx-on', modifiers: [], eventName, separator: name[5] as ':' | '-' };
    }
    return undefined;
  }

  // ── htmx 4 ──
  if (data.attributes.has(name)) {
    return { raw, key: name, modifiers: [], separator: ':' };
  }

  // hx-on:<event>, hx-on::<event>, hx-on-<event> (metaCharacter "-")
  if (name.startsWith('hx-on:') || name.startsWith('hx-on-')) {
    const separator = name[5] as ':' | '-';
    let eventName = raw.substring(6);
    if (eventName.startsWith(separator)) {
      eventName = 'htmx' + separator + eventName.substring(1);
    }
    return { raw, key: 'hx-on', modifiers: [], eventName, separator };
  }

  return parseHtmx4Name(raw, name, ':') ?? parseHtmx4Name(raw, name, '-');
}

function parseHtmx4Name(raw: string, name: string, separator: ':' | '-'): ParsedAttributeName | undefined {
  const attributes = htmx4Attributes;

  // Find the longest known base name followed by the separator.
  let base: string | undefined;
  if (separator === ':') {
    const idx = name.indexOf(':');
    if (idx === -1) return undefined;
    base = name.substring(0, idx);
  } else {
    for (const candidate of [...attributes.keys(), 'hx-status', ...htmx4Namespaces, ...htmx4DynamicPrefixes.map(p => p.prefix)]) {
      const plain = candidate.split(':')[0];
      if (name.startsWith(plain + '-') && (!base || plain.length > base.length)) {
        base = plain;
      }
    }
    if (!base) return undefined;
  }

  const rest = name.substring(base.length + 1);
  if (!rest) return undefined;
  const parts = rest.split(separator);

  // hx-live:<attr> (free-form suffix)
  const dynamic = htmx4DynamicPrefixes.find(p => p.prefix === base && p.key !== 'hx-on');
  if (dynamic) {
    return { raw, key: dynamic.key, modifiers: [], suffix: raw.substring(base.length + 1), separator };
  }

  // hx-status:<code>[:modifiers]
  if (base === 'hx-status') {
    const code = parts.shift()!;
    if (!STATUS_CODE.test(code)) {
      return separator === ':' ? { raw, key: 'hx-status', modifiers: parts, statusCode: code, separator } : undefined;
    }
    return checkModifiers({ raw, key: 'hx-status', modifiers: parts, statusCode: code, separator });
  }

  // hx-sse:connect, hx-ws:send, ...
  if (htmx4Namespaces.has(base)) {
    const key = `${base}:${parts.shift()}`;
    if (!attributes.has(key)) return undefined;
    return checkModifiers({ raw, key, modifiers: parts, separator });
  }

  if (!attributes.has(base)) return undefined;
  return checkModifiers({ raw, key: base, modifiers: parts, separator });
}

/**
 * With ":" every modifier is reported (unknown ones become diagnostics).
 * With "-" the name is only accepted when all parts are known modifiers,
 * so that typos such as hx-target-foo are still reported as unknown attributes.
 */
function checkModifiers(parsed: ParsedAttributeName): ParsedAttributeName | undefined {
  if (parsed.separator === '-' && !parsed.modifiers.every(m => KNOWN_MODIFIERS.has(m))) {
    return undefined;
  }
  return parsed;
}

/** Returns the modifiers of a parsed name that htmx 4 does not understand. */
export function getUnknownModifiers(parsed: ParsedAttributeName): string[] {
  return parsed.modifiers.filter(m => !KNOWN_MODIFIERS.has(m));
}

/** Validates an hx-status code pattern (404, 50x, 5xx). */
export function isValidStatusCode(code: string): boolean {
  return STATUS_CODE.test(code);
}

/** Returns the definition for an attribute name, or undefined when unknown. */
export function getAttributeDefinitionFor(raw: string, version: HtmxVersion): HtmxAttribute | undefined {
  const parsed = parseAttributeName(raw, version);
  return parsed ? getDataSet(version).attributes.get(parsed.key) : undefined;
}

/**
 * htmx 4: returns the replacement for an htmx 2 event name, or null if it was removed.
 * Returns undefined when the event was not renamed (custom or htmx 4 events).
 * Accepts camelCase (htmx:afterSwap), kebab-case (htmx:after-swap) and lower-cased
 * names (browsers lowercase attribute names).
 */
export function getHtmx4EventRename(eventName: string): string | null | undefined {
  const match = eventName.match(/^htmx[:-](.+)$/i);
  if (!match) return undefined;
  const name = match[1];
  if (/^(before|after|finally|config|response|error|abort|confirm)[:]/.test(name) || htmx4KnownEventNames.has(`htmx:${name}`)) {
    return undefined;
  }
  const normalized = name.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase()).toLowerCase();
  for (const [oldName, replacement] of htmx4EventRenames) {
    if (oldName.toLowerCase() === normalized) {
      return replacement;
    }
  }
  return undefined;
}

const htmx4KnownEventNames = new Set([...htmx4Events, ...htmx4ExtensionEvents].map(e => e.name));

import * as assert from 'assert';
import { htmxAttributes, getAttributeDefinition, getAllAttributeNames } from '../data/attributes';
import { domEvents, htmxEvents, htmxEventsLegacy, getAllEventNames } from '../data/events';
import { htmxExtensions } from '../data/extensions';
import {
  htmx4Attributes,
  htmx4Events,
  htmx4Extensions,
  htmx4RemovedAttributes,
  htmx4SwapModifierKeys,
  htmx4TriggerModifiers,
  htmx4ValidSwapValues,
} from '../data/htmx4';
import {
  DEFAULT_HTMX_VERSION,
  getAttributeDefinitionFor,
  getDataSet,
  getHtmx4EventRename,
  getUnknownModifiers,
  isValidStatusCode,
  normalizeVersion,
  parseAttributeName,
} from '../data/version';

/**
 * Basic test suite for HTMX IntelliSense data integrity.
 * Run with: npm test
 */
function runTests(): void {
  console.log('Running HTMX IntelliSense tests...\n');

  let passed = 0;
  let failed = 0;

  function test(name: string, fn: () => void): void {
    try {
      fn();
      console.log(`  ✓ ${name}`);
      passed++;
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      console.log(`  ✗ ${name}: ${msg}`);
      failed++;
    }
  }

  // Attribute data tests
  console.log('Attribute Data:');

  test('should have at least 25 attributes defined', () => {
    assert.ok(htmxAttributes.size >= 25, `Only ${htmxAttributes.size} attributes found`);
  });

  test('should include all HTTP verb attributes', () => {
    const verbs = ['hx-get', 'hx-post', 'hx-put', 'hx-patch', 'hx-delete'];
    for (const verb of verbs) {
      assert.ok(htmxAttributes.has(verb), `Missing ${verb}`);
    }
  });

  test('should include core attributes', () => {
    const core = ['hx-trigger', 'hx-target', 'hx-swap', 'hx-select', 'hx-boost'];
    for (const attr of core) {
      assert.ok(htmxAttributes.has(attr), `Missing ${attr}`);
    }
  });

  test('every attribute should have a description', () => {
    for (const [name, attr] of htmxAttributes) {
      assert.ok(attr.description.length > 0, `${name} has empty description`);
    }
  });

  test('every attribute should have a docs URL', () => {
    for (const [name, attr] of htmxAttributes) {
      assert.ok(attr.docsUrl.startsWith('https://htmx.org/'), `${name} has invalid docsUrl`);
    }
  });

  test('getAttributeDefinition should resolve hx-on:click to hx-on', () => {
    const def = getAttributeDefinition('hx-on:click');
    assert.ok(def !== undefined, 'Should resolve hx-on:click');
    assert.strictEqual(def!.name, 'on');
  });

  test('getAttributeDefinition should return undefined for unknown attributes', () => {
    const def = getAttributeDefinition('hx-nonexistent');
    assert.strictEqual(def, undefined);
  });

  test('getAllAttributeNames should return an array of strings', () => {
    const names = getAllAttributeNames();
    assert.ok(Array.isArray(names));
    assert.ok(names.length > 0);
    assert.ok(names.every(n => typeof n === 'string'));
  });

  test('hx-swap should have values defined', () => {
    const swap = htmxAttributes.get('hx-swap');
    assert.ok(swap !== undefined);
    assert.ok(swap!.values !== undefined);
    assert.ok(swap!.values!.length >= 9, `Only ${swap!.values!.length} swap values`);
  });

  test('hx-trigger should have values defined', () => {
    const trigger = htmxAttributes.get('hx-trigger');
    assert.ok(trigger !== undefined);
    assert.ok(trigger!.values !== undefined);
    assert.ok(trigger!.values!.length >= 5);
  });

  // Event data tests
  console.log('\nEvent Data:');

  test('should have DOM events defined', () => {
    assert.ok(domEvents.length >= 20, `Only ${domEvents.length} DOM events`);
  });

  test('should have HTMX events defined', () => {
    assert.ok(htmxEvents.length >= 20, `Only ${htmxEvents.length} HTMX events`);
  });

  test('DOM events should include common events', () => {
    const names = domEvents.map(e => e.name);
    assert.ok(names.includes('click'));
    assert.ok(names.includes('submit'));
    assert.ok(names.includes('change'));
    assert.ok(names.includes('keyup'));
  });

  test('HTMX events should include lifecycle events (v2 kebab-case)', () => {
    const names = htmxEvents.map(e => e.name);
    assert.ok(names.includes('htmx:before-request'));
    assert.ok(names.includes('htmx:after-request'));
    assert.ok(names.includes('htmx:before-swap'));
    assert.ok(names.includes('htmx:after-swap'));
  });

  test('HTMX legacy events should include v1 camelCase names', () => {
    const names = htmxEventsLegacy.map(e => e.name);
    assert.ok(names.includes('htmx:beforeRequest'));
    assert.ok(names.includes('htmx:afterRequest'));
    assert.ok(names.includes('htmx:beforeSwap'));
    assert.ok(names.includes('htmx:afterSwap'));
  });

  test('getAllEventNames should return combined list', () => {
    const all = getAllEventNames();
    assert.ok(all.length === domEvents.length + htmxEvents.length + htmxEventsLegacy.length);
  });

  // Extension data tests
  console.log('\nExtension Data:');

  test('should have extensions defined', () => {
    assert.ok(htmxExtensions.length >= 10, `Only ${htmxExtensions.length} extensions`);
  });

  test('should include common extensions', () => {
    const names = htmxExtensions.map(e => e.name);
    assert.ok(names.includes('json-enc'));
    assert.ok(names.includes('sse'));
    assert.ok(names.includes('ws'));
    assert.ok(names.includes('preload'));
  });

  test('every extension should have a docs URL', () => {
    for (const ext of htmxExtensions) {
      assert.ok(ext.docsUrl.startsWith('https://'), `${ext.name} has invalid docsUrl`);
    }
  });

  // htmx 4 data tests
  console.log('\nHTMX 4 Data:');

  test('htmx 2 is the default version', () => {
    assert.strictEqual(DEFAULT_HTMX_VERSION, '2');
    assert.strictEqual(normalizeVersion(undefined), '2');
    assert.strictEqual(normalizeVersion('3'), '2');
    assert.strictEqual(normalizeVersion('4'), '4');
  });

  test('getDataSet returns the htmx 2 data unchanged', () => {
    const data = getDataSet('2');
    assert.strictEqual(data.attributes, htmxAttributes);
  });

  test('htmx 4 includes the new attributes', () => {
    const names = ['hx-action', 'hx-method', 'hx-query', 'hx-config', 'hx-status', 'hx-ignore',
      'hx-morph-skip', 'hx-morph-skip-children', 'hx-validate', 'hx-disable', 'hx-history-elt'];
    for (const name of names) {
      assert.ok(htmx4Attributes.has(name), `Missing ${name}`);
    }
  });

  test('htmx 4 includes the core extension attributes', () => {
    const names = ['hx-sse:connect', 'hx-sse:close', 'hx-ws:connect', 'hx-ws:send', 'hx-multipart:connect',
      'hx-preload', 'hx-pending', 'hx-head', 'hx-targets', 'hx-ptag', 'hx-prompt', 'hx-nonce'];
    for (const name of names) {
      const attr = htmx4Attributes.get(name);
      assert.ok(attr, `Missing ${name}`);
      assert.ok(attr!.extension, `${name} should name its extension`);
    }
  });

  test('htmx 4 does not include removed attributes', () => {
    for (const name of ['hx-vars', 'hx-params', 'hx-ext', 'hx-disinherit', 'hx-inherit', 'hx-request', 'hx-history', 'hx-disabled-elt']) {
      assert.ok(!htmx4Attributes.has(name), `${name} should not be an htmx 4 attribute`);
      assert.ok(htmx4RemovedAttributes.has(name), `${name} should have a removal message`);
    }
  });

  test('every htmx 4 attribute links to four.htmx.org', () => {
    for (const [name, attr] of htmx4Attributes) {
      assert.ok(attr.description.length > 0, `${name} has empty description`);
      assert.ok(attr.docsUrl.startsWith('https://four.htmx.org/'), `${name} has invalid docsUrl`);
      assert.ok(attr.docsUrl.endsWith('/'), `${name} docsUrl should end with /`);
    }
  });

  test('htmx 4 swap styles include aliases and morph styles', () => {
    for (const style of ['innerHTML', 'outerHTML', 'before', 'after', 'prepend', 'append', 'innerMorph', 'outerMorph', 'outerSync', 'textContent', 'delete', 'none']) {
      assert.ok(htmx4ValidSwapValues.has(style), `Missing swap style ${style}`);
    }
  });

  test('htmx 4 swap modifiers use camelCase names', () => {
    for (const key of ['ignoreTitle', 'focusScroll', 'scrollTarget', 'showTarget', 'swapEmpty', 'strip', 'target']) {
      assert.ok(htmx4SwapModifierKeys.has(key), `Missing swap modifier ${key}`);
    }
    assert.ok(!htmx4SwapModifierKeys.has('focus-scroll'));
  });

  test('htmx 4 trigger modifiers drop queue and add prevent/halt', () => {
    const values = htmx4TriggerModifiers.map(m => m.value);
    assert.ok(!values.includes('queue:'));
    for (const v of ['prevent', 'stop', 'halt', 'capture', 'passive']) {
      assert.ok(values.includes(v), `Missing trigger modifier ${v}`);
    }
  });

  test('htmx 4 events use colon-separated names', () => {
    const names = htmx4Events.map(e => e.name);
    for (const n of ['htmx:before:request', 'htmx:after:swap', 'htmx:config:request', 'htmx:finally:request', 'htmx:response:error']) {
      assert.ok(names.includes(n), `Missing event ${n}`);
    }
    assert.ok(!names.includes('htmx:beforeRequest'));
  });

  test('htmx 4 extension list has no hx-ext style names', () => {
    const names = htmx4Extensions.map(e => e.name);
    assert.ok(names.includes('hx-sse'));
    assert.ok(names.includes('hx-ws'));
    assert.ok(!names.includes('json-enc'));
  });

  // Attribute name parsing
  console.log('\nAttribute Name Parsing:');

  test('htmx 2 parsing matches the htmx 2 attribute names', () => {
    assert.strictEqual(parseAttributeName('hx-get', '2')?.key, 'hx-get');
    assert.strictEqual(parseAttributeName('hx-on:click', '2')?.key, 'hx-on');
    assert.strictEqual(parseAttributeName('hx-on--after-request', '2')?.eventName, 'after-request');
    assert.strictEqual(parseAttributeName('hx-target:inherited', '2'), undefined);
    assert.strictEqual(parseAttributeName('hx-action', '2'), undefined);
  });

  test('htmx 4 parses :inherited and :append', () => {
    const p = parseAttributeName('hx-vals:inherited:append', '4');
    assert.strictEqual(p?.key, 'hx-vals');
    assert.deepStrictEqual(p?.modifiers, ['inherited', 'append']);
    assert.deepStrictEqual(parseAttributeName('hx-include:append', '4')?.modifiers, ['append']);
  });

  test('htmx 4 reports unknown modifiers', () => {
    const p = parseAttributeName('hx-disable:merge', '4');
    assert.strictEqual(p?.key, 'hx-disable');
    assert.deepStrictEqual(getUnknownModifiers(p!), ['merge']);
  });

  test('htmx 4 parses hx-status codes', () => {
    assert.strictEqual(parseAttributeName('hx-status:422', '4')?.statusCode, '422');
    assert.strictEqual(parseAttributeName('hx-status:5xx', '4')?.statusCode, '5xx');
    assert.strictEqual(parseAttributeName('hx-status:50x', '4')?.statusCode, '50x');
    assert.ok(isValidStatusCode('404'));
    assert.ok(!isValidStatusCode('abc'));
    assert.ok(!isValidStatusCode('600'));
  });

  test('htmx 4 parses namespaced extension attributes', () => {
    assert.strictEqual(parseAttributeName('hx-sse:connect', '4')?.key, 'hx-sse:connect');
    assert.strictEqual(parseAttributeName('hx-ws:send', '4')?.key, 'hx-ws:send');
    assert.strictEqual(parseAttributeName('hx-sse:bogus', '4'), undefined);
  });

  test('htmx 4 parses hx-on forms', () => {
    assert.strictEqual(parseAttributeName('hx-on:click', '4')?.eventName, 'click');
    assert.strictEqual(parseAttributeName('hx-on::before:request', '4')?.eventName, 'htmx:before:request');
    assert.strictEqual(parseAttributeName('hx-on:htmx:after:swap', '4')?.eventName, 'htmx:after:swap');
    assert.strictEqual(parseAttributeName('hx-on', '4')?.key, 'hx-on');
  });

  test('htmx 4 parses the "-" meta character', () => {
    assert.deepStrictEqual(parseAttributeName('hx-confirm-inherited', '4')?.modifiers, ['inherited']);
    assert.strictEqual(parseAttributeName('hx-confirm-inherited', '4')?.key, 'hx-confirm');
    assert.strictEqual(parseAttributeName('hx-ws-connect', '4')?.key, 'hx-ws:connect');
    assert.strictEqual(parseAttributeName('hx-status-404', '4')?.statusCode, '404');
    assert.strictEqual(parseAttributeName('hx-target-foo', '4'), undefined);
  });

  test('htmx 4 parses hx-live bindings', () => {
    assert.strictEqual(parseAttributeName('hx-live:disabled', '4')?.key, 'hx-live');
  });

  test('htmx 4 rejects unknown attributes', () => {
    assert.strictEqual(parseAttributeName('hx-gett', '4'), undefined);
    assert.strictEqual(parseAttributeName('hx-vars', '4'), undefined);
  });

  test('getAttributeDefinitionFor resolves modifiers to the base definition', () => {
    assert.strictEqual(getAttributeDefinitionFor('hx-target:inherited', '4')?.name, 'target');
    assert.strictEqual(getAttributeDefinitionFor('hx-target:inherited', '2'), undefined);
  });

  // Event renames
  console.log('\nHTMX 4 Event Renames:');

  test('maps htmx 2 camelCase events', () => {
    assert.strictEqual(getHtmx4EventRename('htmx:afterSwap'), 'htmx:after:swap');
    assert.strictEqual(getHtmx4EventRename('htmx:beforeRequest'), 'htmx:before:request');
    assert.strictEqual(getHtmx4EventRename('htmx:load'), 'htmx:after:process');
    assert.strictEqual(getHtmx4EventRename('htmx:sendError'), 'htmx:error');
  });

  test('maps lower-cased and kebab-case htmx 2 events', () => {
    assert.strictEqual(getHtmx4EventRename('htmx:afterswap'), 'htmx:after:swap');
    assert.strictEqual(getHtmx4EventRename('htmx:after-swap'), 'htmx:after:swap');
    assert.strictEqual(getHtmx4EventRename('htmx:config-request'), 'htmx:config:request');
  });

  test('reports removed events as null', () => {
    assert.strictEqual(getHtmx4EventRename('htmx:validation:failed'), null);
    assert.strictEqual(getHtmx4EventRename('htmx:xhr:progress'), null);
  });

  test('leaves htmx 4 and custom events alone', () => {
    assert.strictEqual(getHtmx4EventRename('htmx:before:request'), undefined);
    assert.strictEqual(getHtmx4EventRename('htmx:error'), undefined);
    assert.strictEqual(getHtmx4EventRename('htmx:abort'), undefined);
    assert.strictEqual(getHtmx4EventRename('htmx:sse:after:message'), undefined);
    assert.strictEqual(getHtmx4EventRename('click'), undefined);
    assert.strictEqual(getHtmx4EventRename('my-event'), undefined);
  });

  // Summary
  console.log(`\n${passed + failed} tests, ${passed} passed, ${failed} failed`);

  if (failed > 0) {
    process.exit(1);
  }
}

runTests();

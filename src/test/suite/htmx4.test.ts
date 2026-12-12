import * as assert from 'assert';
import * as vscode from 'vscode';
import * as path from 'path';

suite('HTMX 4 support (htmxIntelliSense.htmxVersion = "4")', () => {
    const fixturesPath = path.resolve(__dirname, '../../../test-fixtures');

    suiteSetup(async () => {
        const htmlUri = vscode.Uri.file(path.join(fixturesPath, 'test.html'));
        const doc = await vscode.workspace.openTextDocument(htmlUri);
        await vscode.window.showTextDocument(doc);
        await vscode.workspace.getConfiguration('htmxIntelliSense')
            .update('htmxVersion', '4', vscode.ConfigurationTarget.Global);
        await sleep(2000);
    });

    suiteTeardown(async () => {
        await vscode.workspace.getConfiguration('htmxIntelliSense')
            .update('htmxVersion', undefined, vscode.ConfigurationTarget.Global);
    });

    async function openDoc(content: string, lang = 'html'): Promise<vscode.TextDocument> {
        const doc = await vscode.workspace.openTextDocument({ content, language: lang });
        await vscode.window.showTextDocument(doc);
        return doc;
    }

    async function getDiagnostics(content: string): Promise<vscode.Diagnostic[]> {
        const doc = await openDoc(content);
        await sleep(1500);
        return vscode.languages.getDiagnostics(doc.uri).filter(d => d.source === 'htmx');
    }

    async function getCompletionLabels(content: string, line: number, character: number, trigger?: string): Promise<string[]> {
        const doc = await openDoc(content);
        await sleep(300);
        const list = await vscode.commands.executeCommand<vscode.CompletionList>(
            'vscode.executeCompletionItemProvider', doc.uri, new vscode.Position(line, character), trigger);
        return list.items.map(i => typeof i.label === 'string' ? i.label : i.label.label);
    }

    async function getHoverText(content: string, line: number, character: number): Promise<string> {
        const doc = await openDoc(content);
        await sleep(300);
        const hovers = await vscode.commands.executeCommand<vscode.Hover[]>(
            'vscode.executeHoverProvider', doc.uri, new vscode.Position(line, character));
        return hovers.map(h => h.contents.map(c => typeof c === 'string' ? c : (c as vscode.MarkdownString).value).join('\n')).join('\n');
    }

    // ── Completion ─────────────────────────────────────────

    test('completes htmx 4 attribute names', async () => {
        const labels = await getCompletionLabels('<div hx-></div>', 0, 8);
        for (const name of ['hx-action', 'hx-method', 'hx-query', 'hx-config', 'hx-status', 'hx-ignore', 'hx-morph-skip', 'hx-sse:connect', 'hx-on::']) {
            assert.ok(labels.includes(name), `Should include ${name}`);
        }
    });

    test('does not complete attributes removed in htmx 4', async () => {
        const labels = await getCompletionLabels('<div hx-></div>', 0, 8);
        for (const name of ['hx-vars', 'hx-params', 'hx-ext', 'hx-disinherit', 'hx-request', 'hx-history', 'hx-disabled-elt']) {
            assert.ok(!labels.includes(name), `Should not include ${name}`);
        }
    });

    test('completes htmx 4 swap styles', async () => {
        const labels = await getCompletionLabels('<div hx-swap=""></div>', 0, 14);
        for (const v of ['innerMorph', 'outerMorph', 'outerSync', 'append', 'prepend']) {
            assert.ok(labels.includes(v), `Should include ${v}`);
        }
    });

    test('completes htmx 4 swap modifiers', async () => {
        const labels = await getCompletionLabels('<div hx-swap="innerHTML "></div>', 0, 24);
        for (const v of ['focusScroll:', 'scrollTarget:', 'showTarget:', 'ignoreTitle:', 'swapEmpty']) {
            assert.ok(labels.includes(v), `Should include ${v}`);
        }
        assert.ok(!labels.includes('focus-scroll:'), 'Should not include the htmx 2 focus-scroll modifier');
    });

    test('completes htmx 4 trigger modifiers without queue', async () => {
        const labels = await getCompletionLabels('<div hx-trigger="click "></div>', 0, 23);
        assert.ok(labels.includes('halt'), 'Should include halt');
        assert.ok(labels.includes('prevent'), 'Should include prevent');
        assert.ok(!labels.includes('queue:'), 'Should not include queue:');
    });

    test('completes extended selectors for hx-target', async () => {
        const labels = await getCompletionLabels('<div hx-target=""></div>', 0, 16);
        for (const v of ['this', 'closest ', 'findAll ', 'document', 'window', 'host']) {
            assert.ok(labels.includes(v), `Should include ${v}`);
        }
    });

    test('completes hx-method values', async () => {
        const labels = await getCompletionLabels('<div hx-method=""></div>', 0, 16);
        for (const v of ['get', 'post', 'put', 'patch', 'delete', 'query']) {
            assert.ok(labels.includes(v), `Should include ${v}`);
        }
    });

    test('completes hx-config keys', async () => {
        const labels = await getCompletionLabels('<div hx-config=""></div>', 0, 16);
        assert.ok(labels.includes('timeout:'), 'Should include timeout:');
        assert.ok(labels.includes('credentials:'), 'Should include credentials:');
    });

    test('completes hx-status keys for hx-status:<code>', async () => {
        const labels = await getCompletionLabels('<div hx-status:422=""></div>', 0, 20);
        assert.ok(labels.includes('swap:'), 'Should include swap:');
        assert.ok(labels.includes('target:'), 'Should include target:');
    });

    test('completes values for attributes with :inherited', async () => {
        const labels = await getCompletionLabels('<div hx-swap:inherited=""></div>', 0, 24);
        assert.ok(labels.includes('innerHTML'), 'Should include innerHTML');
    });

    test('completes :inherited and :append modifiers', async () => {
        const labels = await getCompletionLabels('<div hx-target:></div>', 0, 15, ':');
        assert.ok(labels.includes('hx-target:inherited'), 'Should include hx-target:inherited');
        assert.ok(labels.includes('hx-target:append'), 'Should include hx-target:append');
    });

    test('completes hx-sse sub-attributes', async () => {
        const labels = await getCompletionLabels('<div hx-sse:></div>', 0, 12, ':');
        assert.ok(labels.includes('hx-sse:connect'), 'Should include hx-sse:connect');
        assert.ok(labels.includes('hx-sse:close'), 'Should include hx-sse:close');
    });

    test('completes htmx 4 events after hx-on:', async () => {
        const labels = await getCompletionLabels('<div hx-on:></div>', 0, 11, ':');
        assert.ok(labels.includes('hx-on:htmx:before:request'), 'Should include hx-on:htmx:before:request');
        assert.ok(!labels.includes('hx-on:htmx:beforeRequest'), 'Should not include htmx 2 event names');
    });

    test('completes the hx-on:: shorthand', async () => {
        const labels = await getCompletionLabels('<div hx-on::></div>', 0, 12, ':');
        assert.ok(labels.includes('hx-on::before:request'), 'Should include hx-on::before:request');
        assert.ok(labels.includes('hx-on::after:swap'), 'Should include hx-on::after:swap');
    });

    // ── Hover ──────────────────────────────────────────────

    test('hovers new htmx 4 attributes with four.htmx.org links', async () => {
        const text = await getHoverText('<button hx-action="/x" hx-method="post">Go</button>', 0, 10);
        assert.ok(text.includes('hx-action'), 'Should describe hx-action');
        assert.ok(text.includes('four.htmx.org'), 'Should link to the htmx 4 docs');
    });

    test('hovers attributes with :inherited', async () => {
        const text = await getHoverText('<div hx-target:inherited="#main"></div>', 0, 8);
        assert.ok(text.includes('inherited by descendant'), 'Should explain :inherited');
    });

    test('hovers removed attributes with the replacement', async () => {
        const text = await getHoverText('<div hx-disabled-elt="this"></div>', 0, 8);
        assert.ok(text.includes('Not available in htmx 4'), 'Should flag removal');
        assert.ok(text.includes('hx-disable'), 'Should name the replacement');
    });

    test('hovers hx-on with htmx 2 event names', async () => {
        const text = await getHoverText('<div hx-on:htmx:afterSwap="x()"></div>', 0, 8);
        assert.ok(text.includes('htmx:after:swap'), 'Should suggest the htmx 4 event');
    });

    test('hovers the <hx-partial> tag', async () => {
        const text = await getHoverText('<hx-partial hx-target="#count">5</hx-partial>', 0, 4);
        assert.ok(text.includes('<hx-partial>'), 'Should describe the tag');
        assert.ok(text.includes('four.htmx.org/reference/tags/hx-partial'), 'Should link to the tag docs');
    });

    // ── Diagnostics ────────────────────────────────────────

    test('does not treat the <hx-partial> tag as an attribute', async () => {
        const diags = await getDiagnostics('<hx-partial hx-target="#count" hx-swap="innerHTML">5</hx-partial>');
        assert.strictEqual(diags.length, 0, `Unexpected: ${diags.map(d => d.message).join('; ')}`);
    });


    test('accepts valid htmx 4 markup', async () => {
        const diags = await getDiagnostics(
            '<form hx-action="/c" hx-method="post" hx-target:inherited="#r" hx-vals:inherited:append=\'{"a":1}\' ' +
            'hx-status:422="target:#errors" hx-status:5xx="swap:none" hx-config="timeout:5s" hx-disable="find button" ' +
            'hx-swap="outerMorph transition:true scrollTarget:window scroll:top" hx-on::before:request="go()" ' +
            'hx-sync="this:replace" hx-boost="swap:outerSync target:#main"></form>' +
            '<div hx-ignore></div><div hx-sse:connect="/events" hx-sse:close="done"></div>' +
            '<div hx-swap="show:none"></div><div hx-confirm-inherited="Sure?"></div>'
        );
        assert.deepStrictEqual(diags.map(d => `${d.code}: ${d.message}`), []);
    });

    test('flags attributes removed in htmx 4', async () => {
        const diags = await getDiagnostics('<div hx-vars="a:1" hx-ext="sse" hx-disabled-elt="this" hx-request=\'{"timeout":1}\'></div>');
        const removed = diags.filter(d => d.code === 'removed-attribute');
        assert.strictEqual(removed.length, 4, `Expected 4 removed attributes, got ${removed.length}`);
        assert.ok(removed.some(d => d.message.includes('hx-config')), 'hx-request should point to hx-config');
    });

    test('flags hx-disable used as htmx 2 boolean', async () => {
        const diags = await getDiagnostics('<div hx-disable></div>');
        assert.ok(diags.some(d => d.code === 'hx-disable-changed'), 'Should explain the hx-disable change');
        assert.ok(diags.some(d => d.message.includes('hx-ignore')), 'Should suggest hx-ignore');
    });

    test('flags unknown attribute modifiers', async () => {
        const diags = await getDiagnostics('<main hx-disable:merge="find button"></main>');
        assert.ok(diags.some(d => d.code === 'unknown-modifier'), 'Should flag :merge');
    });

    test('flags modifiers on non-inherited attributes', async () => {
        const diags = await getDiagnostics('<div hx-ignore:inherited></div>');
        assert.ok(diags.some(d => d.code === 'modifier-not-supported'), 'Should flag :inherited on hx-ignore');
    });

    test('flags invalid hx-status codes', async () => {
        const diags = await getDiagnostics('<div hx-status:abc="swap:none"></div>');
        assert.ok(diags.some(d => d.code === 'invalid-status-code'), 'Should flag invalid code');
    });

    test('flags htmx 2 event names in hx-on', async () => {
        const diags = await getDiagnostics('<div hx-on:htmx:beforeRequest="x()" hx-on:htmx:after-swap="y()"></div>');
        const renamed = diags.filter(d => d.code === 'renamed-event');
        assert.strictEqual(renamed.length, 2, `Expected 2 renamed events, got ${renamed.length}`);
        assert.ok(renamed.some(d => d.message.includes('htmx:before:request')));
    });

    test('flags invalid htmx 4 swap values and modifiers', async () => {
        const diags = await getDiagnostics('<div hx-swap="morph focus-scroll:true"></div>');
        assert.ok(diags.some(d => d.code === 'invalid-swap-value'), 'Should flag invalid style');
        assert.ok(diags.some(d => d.code === 'unknown-swap-modifier' && d.message.includes('focusScroll')), 'Should suggest focusScroll');
    });

    test('flags the htmx 2 show:<selector>:<position> syntax', async () => {
        const diags = await getDiagnostics('<div hx-swap="innerHTML show:#other:top"></div>');
        const legacy = diags.find(d => d.code === 'legacy-scroll-syntax');
        assert.ok(legacy, 'Should flag legacy show syntax');
        assert.ok(legacy!.message.includes('show:top showTarget:#other'), 'Should suggest the htmx 4 syntax');
    });

    test('flags the removed hx-trigger queue modifier', async () => {
        const diags = await getDiagnostics('<input hx-get="/s" hx-trigger="keyup queue:all">');
        assert.ok(diags.some(d => d.code === 'removed-trigger-modifier'), 'Should flag queue:');
    });

    test('flags invalid hx-method values', async () => {
        const diags = await getDiagnostics('<div hx-method="fetch"></div>');
        assert.ok(diags.some(d => d.code === 'invalid-method-value'), 'Should flag invalid method');
    });

    test('flags mode in hx-config', async () => {
        const diags = await getDiagnostics('<div hx-config=\'{"mode":"cors"}\'></div>');
        assert.ok(diags.some(d => d.code === 'config-mode-ignored'), 'Should flag mode');
    });

    test('suggests htmx 4 names for typos', async () => {
        const diags = await getDiagnostics('<div hx-actoin="/x"></div>');
        assert.ok(diags.some(d => d.code === 'unknown-attribute' && d.message.includes('hx-action')), 'Should suggest hx-action');
    });

    test('htmx4.html fixture: valid section is clean, every problem line is flagged', async () => {
        const doc = await vscode.workspace.openTextDocument(vscode.Uri.file(path.join(fixturesPath, 'htmx4.html')));
        await vscode.window.showTextDocument(doc);
        await sleep(1500);
        const diags = vscode.languages.getDiagnostics(doc.uri).filter(d => d.source === 'htmx');

        const lines = doc.getText().split('\n');
        const problemsStart = lines.findIndex(l => l.includes('Problems: each line below'));
        assert.ok(problemsStart > 0, 'Fixture should have a problems section');

        const early = diags.filter(d => d.range.start.line < problemsStart);
        assert.deepStrictEqual(early.map(d => `${d.range.start.line + 1}: ${d.message}`), [], 'Valid section should have no diagnostics');

        const problemLines = lines
            .map((l, i) => ({ l, i }))
            .filter(({ l, i }) => i > problemsStart && /^\s*<(div|main|button|input)\b/.test(l))
            .map(({ i }) => i);
        for (const line of problemLines) {
            assert.ok(diags.some(d => d.range.start.line === line), `Line ${line + 1} should have a diagnostic: ${lines[line].trim()}`);
        }
    });

    test('skips value checks for template expressions', async () => {
        const diags = await getDiagnostics('<div hx-method="{{ method }}" hx-swap="{{ swap }}"></div>');
        assert.strictEqual(diags.length, 0, 'Should not validate template expressions');
    });
});

function sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
}

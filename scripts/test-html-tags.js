'use strict';

const assert = require('assert');
const path = require('path');
const { validateHtmlResourceTags } = require('./validate-html-tags');

const rootDir = path.resolve(__dirname, '..');
const htmlFile = path.join(rootDir, 'index.html');

const existingFiles = new Set([
    path.join(rootDir, 'shared', 'hub.js'),
    path.join(rootDir, 'shared', 'ui.css'),
    path.join(rootDir, 'shared', 'audio.js')
]);
const existsFn = (p) => existingFiles.has(path.normalize(p));

let passed = 0;
function test(name, fn) {
    fn();
    passed++;
}

test('accepts well-formed script and link tags pointing to existing files', () => {
    const html = [
        '<!DOCTYPE html>',
        '<html><head>',
        '  <link rel="stylesheet" href="shared/ui.css">',
        '  <link rel="icon" href="data:image/svg+xml,<svg xmlns=\'http://www.w3.org/2000/svg\'></svg>">',
        '</head><body>',
        '  <script src="shared/audio.js?v=2"></script>',
        '  <script src=\'shared/hub.js#init\' defer></script>',
        '</body></html>'
    ].join('\n');
    const errors = validateHtmlResourceTags(html, htmlFile, rootDir, { existsFn });
    assert.deepStrictEqual(errors, []);
});

test('catches AUDIT-9 malformed script tag (unclosed quote + leading whitespace)', () => {
    const html = '<body>\n  <script src=" shared/hub.js></script>\n</body>';
    const errors = validateHtmlResourceTags(html, htmlFile, rootDir, { existsFn });
    assert.ok(errors.length >= 1, 'Expected error for malformed AUDIT-9 script tag');
    assert.ok(errors.some((e) => /malformed|unbalanced|quote/i.test(e)), `Unexpected errors: ${errors.join('; ')}`);
});

test('catches leading and trailing whitespace in script src and link href', () => {
    const cases = [
        '<script src=" shared/hub.js"></script>',
        '<script src="shared/hub.js "></script>',
        '<link rel="stylesheet" href=" shared/ui.css">',
        '<link rel="stylesheet" href="shared/ui.css ">'
    ];
    for (const tag of cases) {
        const errors = validateHtmlResourceTags(tag, htmlFile, rootDir, { existsFn });
        assert.ok(errors.length >= 1, `Expected error for: ${tag}`);
        assert.ok(errors.some((e) => /whitespace/i.test(e)), `Expected whitespace error for ${tag}, got: ${errors.join('; ')}`);
    }
});

test('catches unbalanced or mismatched quotes on script and link tags', () => {
    const cases = [
        '<script src="shared/hub.js\'></script>',
        '<script src=\'shared/hub.js></script>',
        '<link rel="stylesheet" href="shared/ui.css>',
        '<link rel="stylesheet" href=\'shared/ui.css">'
    ];
    for (const tag of cases) {
        const errors = validateHtmlResourceTags(tag, htmlFile, rootDir, { existsFn });
        assert.ok(errors.length >= 1, `Expected error for: ${tag}`);
        assert.ok(errors.some((e) => /malformed|unbalanced|quote/i.test(e)), `Expected quote error for ${tag}, got: ${errors.join('; ')}`);
    }
});

test('catches empty or valueless script src and link href', () => {
    const cases = [
        '<script src=""></script>',
        '<link rel="stylesheet" href="">',
        '<script src="   "></script>',
        '<script src></script>',
        '<link rel="stylesheet" href>'
    ];
    for (const tag of cases) {
        const errors = validateHtmlResourceTags(tag, htmlFile, rootDir, { existsFn });
        assert.ok(errors.length >= 1, `Expected error for: ${tag}`);
    }
});

test('catches missing target files for script src and link href', () => {
    const html = [
        '<link rel="stylesheet" href="shared/missing.css">',
        '<script src="shared/missing.js"></script>'
    ].join('\n');
    const errors = validateHtmlResourceTags(html, htmlFile, rootDir, { existsFn });
    assert.strictEqual(errors.length, 2, `Expected 2 missing-file errors, got: ${errors.join('; ')}`);
    assert.ok(errors.every((e) => /missing|not found|broken/i.test(e)), `Unexpected errors: ${errors.join('; ')}`);
});

test('ignores HTML comments and inline script bodies', () => {
    const html = [
        '<!-- <script src=" shared/broken.js></script> -->',
        '<!-- <link rel="stylesheet" href="shared/nope.css"> -->',
        '<script>',
        '  const s = "<script src=\\" shared/fake.js><\\/script>";',
        '  const l = "<link href=\\"shared/fake.css\\">";',
        '</script>',
        '<script src="shared/hub.js"></script>'
    ].join('\n');
    const errors = validateHtmlResourceTags(html, htmlFile, rootDir, { existsFn });
    assert.deepStrictEqual(errors, []);
});

test('skips template literals and external/data URIs for existence check', () => {
    const html = [
        '<link rel="preconnect" href="https://example.com">',
        '<script src="${dynamicPath}"></script>'
    ].join('\n');
    const errors = validateHtmlResourceTags(html, htmlFile, rootDir, { existsFn });
    assert.deepStrictEqual(errors, []);
});

test('catches malformed script tag even without closing > before EOF', () => {
    const html = '<body>\n  <script src="shared/hub.js';
    const errors = validateHtmlResourceTags(html, htmlFile, rootDir, { existsFn });
    assert.ok(errors.length >= 1, 'Expected error for unclosed <script> tag');
});

test('allows valid multiline quoted non-resource attributes', () => {
    const html = '<script\n  data-note="line one\nline two"\n  src="shared/hub.js"></script>';
    const errors = validateHtmlResourceTags(html, htmlFile, rootDir, { existsFn });
    assert.deepStrictEqual(errors, []);
});

test('resolves root-relative paths against rootDir', () => {
    const gameHtml = path.join(rootDir, 'games', 'demo', 'index.html');
    const okHtml = '<script src="/shared/hub.js"></script>';
    assert.deepStrictEqual(validateHtmlResourceTags(okHtml, gameHtml, rootDir, { existsFn }), []);

    const badHtml = '<script src="/shared/missing.js"></script>';
    const errors = validateHtmlResourceTags(badHtml, gameHtml, rootDir, { existsFn });
    assert.strictEqual(errors.length, 1);
    assert.ok(/missing/i.test(errors[0]));
});

console.log(`test-html-tags OK: ${passed} tests passed.`);

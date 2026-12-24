'use strict';

const fs = require('fs');
const path = require('path');

function stripHtmlComments(html) {
    return html.replace(/<!--[\s\S]*?-->/g, (comment) => comment.replace(/[^\n]/g, ' '));
}

function getLineNumber(text, index) {
    let line = 1;
    for (let i = 0; i < index; i++) {
        if (text.charCodeAt(i) === 10) line++;
    }
    return line;
}

function scanOpeningTag(html, startIndex) {
    let i = startIndex + 1;
    let inQuote = null;
    let inDataUri = false;

    while (i < html.length) {
        const ch = html[i];
        if (inQuote) {
            if (ch === inQuote) {
                inQuote = null;
                inDataUri = false;
            } else if (ch === '>' && !inDataUri) {
                return { raw: html.slice(startIndex, i + 1), endIndex: i + 1, unclosedTag: false, unclosedQuote: inQuote };
            }
        } else if (ch === '"' || ch === "'") {
            inQuote = ch;
            inDataUri = /^data:/i.test(html.slice(i + 1, i + 6));
        } else if (ch === '>') {
            return { raw: html.slice(startIndex, i + 1), endIndex: i + 1, unclosedTag: false, unclosedQuote: null };
        }
        i++;
    }

    return { raw: html.slice(startIndex), endIndex: html.length, unclosedTag: true, unclosedQuote: inQuote };
}

function parseAttributes(attrString, ctx) {
    const { relPath, lineNum, tagName, errors } = ctx;
    const attrs = {};
    let i = 0;
    const len = attrString.length;

    while (i < len) {
        while (i < len && /\s/.test(attrString[i])) i++;
        if (i >= len || attrString[i] === '/') break;

        const nameStart = i;
        while (i < len && !/[\s=/>]/.test(attrString[i])) i++;
        const name = attrString.slice(nameStart, i).toLowerCase();
        if (!name) {
            i++;
            continue;
        }

        while (i < len && /\s/.test(attrString[i])) i++;
        if (attrString[i] !== '=') {
            attrs[name] = true;
            continue;
        }
        i++; // skip '='
        while (i < len && /\s/.test(attrString[i])) i++;

        let value = '';
        if (attrString[i] === '"' || attrString[i] === "'") {
            const quote = attrString[i];
            i++;
            const valStart = i;
            while (i < len && attrString[i] !== quote) i++;
            if (i >= len) {
                errors.push(`${relPath}:${lineNum}: malformed <${tagName}> tag (unbalanced ${quote} quote in ${name} attribute)`);
                attrs[name] = attrString.slice(valStart);
                return attrs;
            }
            value = attrString.slice(valStart, i);
            i++; // skip closing quote
        } else {
            const valStart = i;
            while (i < len && !/[\s>]/.test(attrString[i])) i++;
            value = attrString.slice(valStart, i);
        }
        attrs[name] = value;
    }

    return attrs;
}

function resolveLocalPath(sourceFile, rawRef, rootDir) {
    const cleanRef = rawRef.trim().split(/[?#]/)[0];
    if (!cleanRef || /^(https?:|data:|mailto:|javascript:|#)/i.test(cleanRef)) return null;
    if (cleanRef.includes('${')) return null;
    if (cleanRef.startsWith('/')) {
        return path.resolve(rootDir, cleanRef.slice(1));
    }
    return path.resolve(path.dirname(sourceFile), cleanRef);
}

function validateResourceAttr(rawVal, attrName, ctx) {
    const { htmlFile, rootDir, relPath, lineNum, tagName, existsFn, errors } = ctx;
    if (typeof rawVal !== 'string' || rawVal.length === 0) {
        errors.push(`${relPath}:${lineNum}: malformed <${tagName}> tag (missing/empty ${attrName} value)`);
        return;
    }
    if (/^\s|\s$/.test(rawVal)) {
        errors.push(`${relPath}:${lineNum}: malformed <${tagName}> tag (leading/trailing whitespace in ${attrName}="${rawVal}")`);
        return;
    }
    const resolved = resolveLocalPath(htmlFile, rawVal, rootDir);
    if (!resolved) return;
    if (!existsFn(resolved)) {
        errors.push(`${relPath}:${lineNum}: missing <${tagName}> ${attrName} file "${rawVal}" (resolved to ${path.relative(rootDir, resolved)})`);
    }
}

function validateHtmlResourceTags(html, htmlFile, rootDir, options = {}) {
    const existsFn = options.existsFn || fs.existsSync;
    const relPath = path.relative(rootDir, htmlFile);
    const stripped = stripHtmlComments(html);
    const errors = [];

    const tagRe = /<(script|link)(?=[\s/>]|$)/gi;
    let match;
    while ((match = tagRe.exec(stripped)) !== null) {
        const tagName = match[1].toLowerCase();
        const lineNum = getLineNumber(stripped, match.index);
        const scanned = scanOpeningTag(stripped, match.index);

        if (scanned.unclosedTag) {
            const detail = scanned.unclosedQuote
                ? `unbalanced ${scanned.unclosedQuote} quote / unclosed tag`
                : 'unclosed tag';
            errors.push(`${relPath}:${lineNum}: malformed <${tagName}> tag (${detail}): ${scanned.raw.trim()}`);
            tagRe.lastIndex = scanned.endIndex;
            continue;
        }

        if (scanned.unclosedQuote) {
            errors.push(`${relPath}:${lineNum}: malformed <${tagName}> tag (unbalanced ${scanned.unclosedQuote} quote): ${scanned.raw.trim()}`);
            tagRe.lastIndex = scanned.endIndex;
            continue;
        }

        const inner = scanned.raw.slice(1 + tagName.length, -1);
        const ctx = { htmlFile, rootDir, relPath, lineNum, tagName, existsFn, errors };
        const attrs = parseAttributes(inner, ctx);

        if (tagName === 'script' && Object.prototype.hasOwnProperty.call(attrs, 'src')) {
            validateResourceAttr(attrs.src, 'src', ctx);
        } else if (tagName === 'link' && Object.prototype.hasOwnProperty.call(attrs, 'href')) {
            validateResourceAttr(attrs.href, 'href', ctx);
        }

        if (tagName === 'script') {
            const closeIdx = stripped.slice(scanned.endIndex).search(/<\/script\s*>/i);
            tagRe.lastIndex = closeIdx === -1 ? scanned.endIndex : scanned.endIndex + closeIdx + 9;
        } else {
            tagRe.lastIndex = scanned.endIndex;
        }
    }

    return errors;
}

module.exports = { resolveLocalPath, validateHtmlResourceTags };

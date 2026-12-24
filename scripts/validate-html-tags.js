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
    let quoteStart = -1;
    let inDataUri = false;

    while (i < html.length) {
        const ch = html[i];
        if (inQuote) {
            if (ch === inQuote) {
                inQuote = null;
                quoteStart = -1;
                inDataUri = false;
            } else if (ch === '\n' && !inDataUri) {
                return { raw: html.slice(startIndex, i), endIndex: i, unclosedTag: true, unclosedQuote: inQuote };
            } else if (ch === '>' && !inDataUri) {
                return { raw: html.slice(startIndex, i + 1), endIndex: i + 1, unclosedTag: false, unclosedQuote: inQuote };
            }
        } else if (ch === '"' || ch === "'") {
            inQuote = ch;
            quoteStart = i + 1;
            inDataUri = /^data:/i.test(html.slice(quoteStart, quoteStart + 5));
        } else if (ch === '>') {
            return { raw: html.slice(startIndex, i + 1), endIndex: i + 1, unclosedTag: false, unclosedQuote: null };
        }
        i++;
    }

    return { raw: html.slice(startIndex), endIndex: html.length, unclosedTag: true, unclosedQuote: inQuote };
}

function parseAttributes(attrString, relPath, lineNum, tagName, errors) {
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

function validateResourceAttr(rawVal, attrName, tagName, htmlFile, rootDir, relPath, lineNum, existsFn, errors) {
    if (typeof rawVal !== 'string') return;
    if (rawVal.length === 0) {
        errors.push(`${relPath}:${lineNum}: malformed <${tagName}> tag (empty ${attrName} attribute)`);
        return;
    }
    if (/^\s|\s$/.test(rawVal)) {
        errors.push(`${relPath}:${lineNum}: malformed <${tagName}> tag (leading/trailing whitespace in ${attrName}="${rawVal}")`);
        return;
    }
    const cleanRef = rawVal.split(/[?#]/)[0];
    if (!cleanRef || /^(https?:|data:|mailto:|javascript:|#)/i.test(cleanRef)) return;
    if (cleanRef.includes('${')) return;

    const resolved = path.resolve(path.dirname(htmlFile), cleanRef);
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
        const attrs = parseAttributes(inner, relPath, lineNum, tagName, errors);

        if (tagName === 'script' && Object.prototype.hasOwnProperty.call(attrs, 'src')) {
            validateResourceAttr(attrs.src, 'src', tagName, htmlFile, rootDir, relPath, lineNum, existsFn, errors);
        } else if (tagName === 'link' && Object.prototype.hasOwnProperty.call(attrs, 'href')) {
            validateResourceAttr(attrs.href, 'href', tagName, htmlFile, rootDir, relPath, lineNum, existsFn, errors);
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

module.exports = { validateHtmlResourceTags };

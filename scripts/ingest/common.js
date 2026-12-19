'use strict';

const fs = require('fs');
const path = require('path');

const rootDir = path.join(__dirname, '..', '..');
const dbDir = path.join(rootDir, 'db');
const fixturesDir = path.join(__dirname, 'fixtures');

const BANNED_META_CHOICE_RE = /^(?:all|none)\s+of\s+the\s+above\.?$|^both\s+[a-d]\s+and\s+[a-d]\.?$/i;
const APPROVED_LICENSES = new Set(['Public Domain', 'CC0-1.0', 'CC BY 4.0', 'MIT', 'BSD', 'Datamuse', 'Arcade Original']);

function loadCatalog() {
    const data = JSON.parse(fs.readFileSync(path.join(dbDir, 'standards-catalog.json'), 'utf8'));
    const index = new Map();
    for (const entry of data.standards || []) {
        const grades = Array.isArray(entry.grades) ? entry.grades : [entry.grade];
        index.set(entry.code.toUpperCase(), { entry, grades });
        for (const al of entry.aliases || []) {
            index.set(String(al).toUpperCase(), { entry, grades });
        }
    }
    return { data, index };
}

function loadSources() {
    const data = JSON.parse(fs.readFileSync(path.join(dbDir, 'sources.json'), 'utf8'));
    const byId = new Map();
    for (const src of data.sources || []) {
        byId.set(src.id, src);
    }
    return { data, byId };
}

function validateLicense(sourceId, sourcesById) {
    const src = sourcesById.get(sourceId);
    if (!src) {
        throw new Error(`Unknown source "${sourceId}" (not in db/sources.json)`);
    }
    if (src.commercialSafe !== true || /BY-NC|BY-SA/i.test(String(src.license)) || !APPROVED_LICENSES.has(src.license)) {
        throw new Error(`Source "${sourceId}" has non-commercial or ShareAlike license "${src.license}"`);
    }
    return src;
}

function validateStandardForGrade(standard, grade, catalogIndex) {
    if (![3, 4, 5].includes(grade)) {
        throw new Error(`Invalid grade "${grade}" (expected 3, 4, or 5)`);
    }
    const list = Array.isArray(standard) ? standard : [standard];
    if (list.length === 0 || !list[0]) {
        throw new Error('Missing standard code');
    }
    for (const raw of list) {
        const code = String(raw || '').trim().toUpperCase();
        const found = catalogIndex.get(code);
        if (!found) {
            throw new Error(`Unknown standard "${raw}" (not in db/standards-catalog.json)`);
        }
        if (!found.grades.includes(grade)) {
            throw new Error(`Standard "${raw}" (G${found.grades.join('/')}) does not match grade ${grade}`);
        }
    }
}

function lintMcqItem(item, label) {
    const choices = item.choices;
    if (!Array.isArray(choices) || choices.length !== 4) {
        throw new Error(`${label}: expected 4 choices`);
    }
    const trimmed = choices.map((c) => String(c == null ? '' : c).trim());
    if (trimmed.some((c) => !c)) {
        throw new Error(`${label}: empty or whitespace-only choice`);
    }
    if (new Set(trimmed).size !== 4) {
        throw new Error(`${label}: duplicate choices`);
    }
    for (const c of trimmed) {
        if (BANNED_META_CHOICE_RE.test(c)) {
            throw new Error(`${label}: banned meta-choice "${c}"`);
        }
    }
    const ans = item.answer !== undefined
        ? String(item.answer).trim()
        : (Number.isInteger(item.answerIndex) ? trimmed[item.answerIndex] : '');
    if (!ans || !trimmed.includes(ans)) {
        throw new Error(`${label}: answer not in choices`);
    }
    const explanation = item.explanation || item.explain || '';
    if (typeof explanation !== 'string' || !explanation.trim()) {
        throw new Error(`${label}: missing explanation/explain`);
    }
    const distLens = trimmed.filter((c) => c !== ans).map((c) => c.length);
    const minDist = Math.min(...distLens);
    if (ans.length >= 20 && minDist > 0 && ans.length / minDist > 2.5) {
        throw new Error(`${label}: distractor length skew (${ans.length} vs ${minDist} chars)`);
    }
}

function checkGradeIsolation(records, keyFn) {
    const seen = new Map();
    for (const rec of records) {
        const key = String(keyFn(rec) || '').trim().toLowerCase();
        if (!key) continue;
        if (seen.has(key)) {
            throw new Error(`Duplicate record across grades/pool: "${key}" (G${seen.get(key)} vs G${rec.grade})`);
        }
        seen.set(key, rec.grade);
    }
}

function parseArgs(argv) {
    const args = { dryRun: false, input: null, out: null };
    for (let i = 0; i < argv.length; i++) {
        const a = argv[i];
        if (a === '--dry-run') args.dryRun = true;
        else if (a === '--input' && argv[i + 1]) args.input = argv[++i];
        else if (a === '--out' && argv[i + 1]) args.out = argv[++i];
    }
    return args;
}

function readFixtureOrInput(defaultFixtureName, opts) {
    const targetPath = opts.input
        ? path.resolve(opts.input)
        : path.join(fixturesDir, defaultFixtureName);
    if (!fs.existsSync(targetPath)) {
        throw new Error(`Input file not found: ${targetPath}`);
    }
    return JSON.parse(fs.readFileSync(targetPath, 'utf8'));
}

function writeOrPrint(adapterName, records, opts) {
    const json = JSON.stringify(records, null, 2);
    if (opts.out) {
        const outPath = path.resolve(opts.out);
        fs.mkdirSync(path.dirname(outPath), { recursive: true });
        fs.writeFileSync(outPath, `${json}\n`, 'utf8');
        console.log(`${adapterName} OK: wrote ${records.length} validated records to ${outPath}`);
    } else {
        console.log(`${adapterName} OK (${opts.dryRun ? 'dry-run' : 'live'}): ${records.length} validated records.`);
    }
}

function runMcqAdapter(config, argv = process.argv.slice(2)) {
    const opts = parseArgs(argv);
    const { index: catalogIndex } = loadCatalog();
    const { byId: sourcesById } = loadSources();
    const raw = readFixtureOrInput(config.fixtureName, opts);
    if (!Array.isArray(raw)) {
        throw new Error(`Expected array of ${config.adapterName} items`);
    }

    const normalized = raw.map((item, idx) => {
        const label = `${config.adapterName}[${idx}]`;
        const src = validateLicense(item.source || config.defaultSource, sourcesById);
        validateStandardForGrade(item.standard, item.grade, catalogIndex);
        lintMcqItem(item, label);
        const extras = typeof config.mapExtra === 'function' ? config.mapExtra(item) : {};
        return {
            grade: item.grade,
            ...extras,
            standard: String(item.standard).trim().toUpperCase(),
            source: src.id,
            prompt: String(item.prompt).trim(),
            choices: item.choices.map((c) => String(c).trim()),
            answer: String(item.answer).trim(),
            explain: String(item.explain || item.explanation).trim()
        };
    });

    checkGradeIsolation(normalized, (r) => r.prompt);
    writeOrPrint(config.adapterName, normalized, opts);
    return normalized;
}

module.exports = {
    BANNED_META_CHOICE_RE,
    APPROVED_LICENSES,
    loadCatalog,
    loadSources,
    validateLicense,
    validateStandardForGrade,
    lintMcqItem,
    checkGradeIsolation,
    parseArgs,
    readFixtureOrInput,
    writeOrPrint,
    runMcqAdapter
};

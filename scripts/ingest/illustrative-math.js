'use strict';

const {
    loadCatalog,
    loadSources,
    validateLicense,
    validateStandardForGrade,
    lintMcqItem,
    checkGradeIsolation,
    parseArgs,
    readFixtureOrInput,
    writeOrPrint
} = require('./common');

function run(argv = process.argv.slice(2)) {
    const opts = parseArgs(argv);
    const { index: catalogIndex } = loadCatalog();
    const { byId: sourcesById } = loadSources();
    const raw = readFixtureOrInput('illustrative-math.json', opts);
    if (!Array.isArray(raw)) throw new Error('Expected array of Illustrative Math items');

    const normalized = raw.map((item, idx) => {
        const label = `illustrative-math[${idx}]`;
        const src = validateLicense(item.source || 'illustrative-math', sourcesById);
        validateStandardForGrade(item.standard, item.grade, catalogIndex);
        lintMcqItem(item, label);
        return {
            grade: item.grade,
            standard: String(item.standard).trim().toUpperCase(),
            source: src.id,
            prompt: String(item.prompt).trim(),
            choices: item.choices.map((c) => String(c).trim()),
            answer: String(item.answer).trim(),
            explain: String(item.explain || item.explanation).trim()
        };
    });

    checkGradeIsolation(normalized, (r) => r.prompt);
    writeOrPrint('illustrative-math', normalized, opts);
    return normalized;
}

if (require.main === module) {
    run();
}

module.exports = { run };

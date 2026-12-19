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
    const raw = readFixtureOrInput('openscied.json', opts);
    if (!Array.isArray(raw)) throw new Error('Expected array of OpenSciEd items');

    const normalized = raw.map((item, idx) => {
        const label = `openscied[${idx}]`;
        const src = validateLicense(item.source || 'openscied', sourcesById);
        validateStandardForGrade(item.standard, item.grade, catalogIndex);
        lintMcqItem(item, label);
        return {
            grade: item.grade,
            topic: String(item.topic || 'phenomena').trim(),
            standard: String(item.standard).trim().toUpperCase(),
            source: src.id,
            prompt: String(item.prompt).trim(),
            choices: item.choices.map((c) => String(c).trim()),
            answer: String(item.answer).trim(),
            explain: String(item.explain || item.explanation).trim()
        };
    });

    checkGradeIsolation(normalized, (r) => r.prompt);
    writeOrPrint('openscied', normalized, opts);
    return normalized;
}

if (require.main === module) {
    run();
}

module.exports = { run };

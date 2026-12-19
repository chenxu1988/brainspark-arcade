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
    const raw = readFixtureOrInput('nasa-loc.json', opts);
    if (!Array.isArray(raw)) throw new Error('Expected array of NASA/NOAA/USGS/LoC items');

    const normalized = raw.map((item, idx) => {
        const label = `nasa-loc[${idx}]`;
        const src = validateLicense(item.source || 'nasa-noaa-usgs', sourcesById);
        validateStandardForGrade(item.standard, item.grade, catalogIndex);
        lintMcqItem(item, label);
        return {
            grade: item.grade,
            domain: String(item.domain || 'science').trim(),
            standard: String(item.standard).trim().toUpperCase(),
            source: src.id,
            prompt: String(item.prompt).trim(),
            choices: item.choices.map((c) => String(c).trim()),
            answer: String(item.answer).trim(),
            explain: String(item.explain || item.explanation).trim()
        };
    });

    checkGradeIsolation(normalized, (r) => r.prompt);
    writeOrPrint('nasa-loc', normalized, opts);
    return normalized;
}

if (require.main === module) {
    run();
}

module.exports = { run };

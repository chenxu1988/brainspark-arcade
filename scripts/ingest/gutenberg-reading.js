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

const WORD_BOUNDS = { 3: [70, 110], 4: [100, 150], 5: [130, 180] };
const EXPECTED_SCAFFOLD = [
    { skill: 'inference', type: 'mcq' },
    { skill: 'evidence', type: 'evidence' },
    { skill: 'main_idea', type: 'mcq' }
];

function run(argv = process.argv.slice(2)) {
    const opts = parseArgs(argv);
    const { index: catalogIndex } = loadCatalog();
    const { byId: sourcesById } = loadSources();
    const raw = readFixtureOrInput('gutenberg-reading.json', opts);
    if (!Array.isArray(raw)) throw new Error('Expected array of Project Gutenberg passages');

    const normalized = raw.map((p, idx) => {
        const label = `gutenberg-reading[${idx}] (${p && p.id || 'no-id'})`;
        const src = validateLicense(p.source || 'project-gutenberg', sourcesById);
        if (![3, 4, 5].includes(p.grade)) throw new Error(`${label}: invalid grade "${p.grade}"`);
        if (p.genre !== 'RL' && p.genre !== 'RI') throw new Error(`${label}: invalid genre "${p.genre}"`);
        if (!Array.isArray(p.sentences) || p.sentences.length < 4) {
            throw new Error(`${label}: expected >= 4 sentences`);
        }
        const wordCount = p.sentences.join(' ').trim().split(/\s+/).filter(Boolean).length;
        const [minW, maxW] = WORD_BOUNDS[p.grade];
        if (wordCount < minW || wordCount > maxW) {
            throw new Error(`${label}: word count ${wordCount} outside Grade ${p.grade} bounds [${minW}, ${maxW}]`);
        }
        if (!Array.isArray(p.questions) || p.questions.length !== 3) {
            throw new Error(`${label}: expected 3 scaffolded questions`);
        }
        p.questions.forEach((q, qIdx) => {
            const qLabel = `${label}.q[${qIdx}]`;
            const exp = EXPECTED_SCAFFOLD[qIdx];
            if (q.skill !== exp.skill || q.type !== exp.type) {
                throw new Error(`${qLabel}: expected (${exp.skill}/${exp.type}), got (${q.skill}/${q.type})`);
            }
            validateStandardForGrade(q.standard, p.grade, catalogIndex);
            if (!Array.isArray(q.evidenceSentences) || q.evidenceSentences.length === 0) {
                throw new Error(`${qLabel}: missing evidenceSentences`);
            }
            for (const sIdx of q.evidenceSentences) {
                if (!Number.isInteger(sIdx) || sIdx < 0 || sIdx >= p.sentences.length) {
                    throw new Error(`${qLabel}: evidenceSentences index ${sIdx} out of bounds`);
                }
            }
            if (q.type === 'mcq') {
                lintMcqItem(q, qLabel);
            } else if (!q.explanation || typeof q.explanation !== 'string' || !q.explanation.trim()) {
                throw new Error(`${qLabel}: missing explanation`);
            }
        });

        return {
            ...p,
            source: src.id
        };
    });

    checkGradeIsolation(normalized, (r) => r.id);
    checkGradeIsolation(normalized, (r) => r.title);
    writeOrPrint('gutenberg-reading', normalized, opts);
    return normalized;
}

if (require.main === module) {
    run();
}

module.exports = { run };

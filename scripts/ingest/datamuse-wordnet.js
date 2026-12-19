'use strict';

const { runMcqAdapter } = require('./common');

function run(argv = process.argv.slice(2)) {
    return runMcqAdapter({
        adapterName: 'datamuse-wordnet',
        fixtureName: 'datamuse-wordnet.json',
        defaultSource: 'princeton-wordnet',
        mapExtra: (item) => ({
            mode: String(item.mode || 'context').trim(),
            category: String(item.category || 'CONTEXT CLUES').trim(),
            key: String(item.key || '').trim()
        })
    }, argv);
}

if (require.main === module) {
    run();
}

module.exports = { run };

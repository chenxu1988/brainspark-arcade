'use strict';

const { runMcqAdapter } = require('./common');

function run(argv = process.argv.slice(2)) {
    return runMcqAdapter({
        adapterName: 'openscied',
        fixtureName: 'openscied.json',
        defaultSource: 'openscied',
        mapExtra: (item) => ({ topic: String(item.topic || 'phenomena').trim() })
    }, argv);
}

if (require.main === module) {
    run();
}

module.exports = { run };

'use strict';

const { runMcqAdapter } = require('./common');

function run(argv = process.argv.slice(2)) {
    return runMcqAdapter({
        adapterName: 'illustrative-math',
        fixtureName: 'illustrative-math.json',
        defaultSource: 'illustrative-math'
    }, argv);
}

if (require.main === module) {
    run();
}

module.exports = { run };

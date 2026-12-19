'use strict';

const { runMcqAdapter } = require('./common');

function run(argv = process.argv.slice(2)) {
    return runMcqAdapter({
        adapterName: 'nasa-loc',
        fixtureName: 'nasa-loc.json',
        defaultSource: 'nasa-noaa-usgs',
        mapExtra: (item) => ({ domain: String(item.domain || 'science').trim() })
    }, argv);
}

if (require.main === module) {
    run();
}

module.exports = { run };

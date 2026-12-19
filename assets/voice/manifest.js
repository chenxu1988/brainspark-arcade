(function (global) {
    'use strict';
    const manifest = {
        "version": 1,
        "baseDir": "assets/voice",
        "clips": {}
    };
    global.ArcadeVoiceManifest = manifest;
    if (global.ArcadeAudio && typeof global.ArcadeAudio.registerVoiceClips === 'function') {
        global.ArcadeAudio.registerVoiceClips(manifest);
    }
})(window);

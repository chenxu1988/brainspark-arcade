'use strict';

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { resolveLocalPath, validateHtmlResourceTags } = require('./validate-html-tags');

const rootDir = path.join(__dirname, '..');
const gamesDir = path.join(rootDir, 'games');
let failures = 0;

function fail(msg) {
    console.error('FAIL:', msg);
    failures++;
}

function listJsFiles(dir) {
    if (!fs.existsSync(dir)) return [];
    return fs.readdirSync(dir)
        .filter((f) => f.endsWith('.js'))
        .map((f) => path.join(dir, f));
}

function listJsFilesRecursive(dir) {
    if (!fs.existsSync(dir)) return [];
    const out = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            out.push(...listJsFilesRecursive(full));
        } else if (entry.isFile() && entry.name.endsWith('.js')) {
            out.push(full);
        }
    }
    return out;
}

function listGameDirs() {
    if (!fs.existsSync(gamesDir)) return [];
    return fs.readdirSync(gamesDir)
        .map((name) => path.join(gamesDir, name))
        .filter((p) => fs.statSync(p).isDirectory());
}

function checkRelativePath(sourceFile, rawRef) {
    const resolved = resolveLocalPath(sourceFile, rawRef, rootDir);
    if (!resolved) return;
    if (!fs.existsSync(resolved)) {
        fail(`${path.relative(rootDir, sourceFile)}: broken path "${rawRef}" (resolved to ${path.relative(rootDir, resolved)})`);
    }
}

function validateHtmlPaths(htmlFile) {
    const html = fs.readFileSync(htmlFile, 'utf8');
    for (const err of validateHtmlResourceTags(html, htmlFile, rootDir)) {
        fail(err);
    }
    const withoutResourceTags = html.replace(/<(script|link)(?=[\s/>]|$)[^>]*>/gi, '');
    let m;
    const attrRe = /\b(?:href|src|data-base-href)=["']([^"']+)["']/g;
    while ((m = attrRe.exec(withoutResourceTags)) !== null) {
        checkRelativePath(htmlFile, m[1]);
    }
    const urlRe = /url\(\s*['"]?([^'")]+)['"]?\s*\)/g;
    while ((m = urlRe.exec(html)) !== null) {
        checkRelativePath(htmlFile, m[1]);
    }
    const externalScriptRe = /<script\b[^>]*\bsrc=["']\s*(?:https?:)?\/\/[^"']+["'][^>]*>/gi;
    while ((m = externalScriptRe.exec(html)) !== null) {
        fail(`${path.relative(rootDir, htmlFile)}: external third-party script blocked (COPPA / zero-tracker rule): ${m[0]}`);
    }
}

function validateCssPaths(cssFile) {
    const css = fs.readFileSync(cssFile, 'utf8');
    let m;
    const urlRe = /url\(\s*['"]?([^'")]+)['"]?\s*\)/g;
    while ((m = urlRe.exec(css)) !== null) {
        checkRelativePath(cssFile, m[1]);
    }
}

const AD_TRACKER_URL_RE = /https?:\/\/[^\s'"`]*(?:googlesyndication|doubleclick|googletagmanager|google-analytics|facebook\.net|connect\.facebook|adservice|adnxs|taboola|outbrain|hotjar|mixpanel|segment\.com|amplitude\.com)[^\s'"`]*/gi;

function validateJsSafety(jsFile) {
    const js = fs.readFileSync(jsFile, 'utf8');
    const rel = path.relative(rootDir, jsFile);
    let m;
    AD_TRACKER_URL_RE.lastIndex = 0;
    while ((m = AD_TRACKER_URL_RE.exec(js)) !== null) {
        fail(`${rel}: external ad/tracker URL blocked (COPPA / zero-tracker rule): ${m[0]}`);
    }
    const isProfileModule = rel === path.join('shared', 'profile.js');
    const isScriptTool = rel.startsWith(`scripts${path.sep}`);
    if (!isProfileModule && !isScriptTool && /\blocalStorage\b/.test(js)) {
        fail(`${rel}: direct localStorage usage found (route through shared/profile.js)`);
    }
}

function validateJsPaths(jsFile) {
    const js = fs.readFileSync(jsFile, 'utf8');
    let m;
    const refRe = /['"`]((?:\.\.\/)*(?:assets\/|bgm\.ogg|index\.html|shared\/|db\/)[^'"`\s?#]*)['"`]/g;
    while ((m = refRe.exec(js)) !== null) {
        checkRelativePath(jsFile, m[1]);
    }
}

const gameDirs = listGameDirs();
const gameJsFiles = listJsFilesRecursive(gamesDir);

// 1. Syntax check every JS file in games/*/, shared/, db/, functions/api/**, workers/**, scripts/
const jsFiles = [
    ...gameJsFiles,
    ...listJsFiles(path.join(rootDir, 'shared')),
    ...listJsFiles(path.join(rootDir, 'db')),
    ...listJsFiles(path.join(rootDir, 'assets', 'voice')),
    ...listJsFilesRecursive(path.join(rootDir, 'functions', 'api')),
    ...listJsFilesRecursive(path.join(rootDir, 'workers')),
    ...listJsFiles(path.join(rootDir, 'scripts')),
    ...listJsFiles(path.join(rootDir, 'scripts', 'ingest'))
];

for (const file of jsFiles) {
    const res = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
    if (res.status !== 0) {
        fail(`node --check failed for ${path.relative(rootDir, file)}\n${res.stderr || res.stdout}`);
    }
    validateJsSafety(file);
}

// 2. Run DB validator
const dbRes = spawnSync(process.execPath, [path.join(__dirname, 'validate-db.js')], { encoding: 'utf8' });
if (dbRes.status !== 0) {
    fail(`validate-db.js failed:\n${dbRes.stderr || dbRes.stdout}`);
} else if (dbRes.stdout.trim()) {
    console.log(dbRes.stdout.trim());
}

// 2a. Run Arcade Farm PLAT-9 asset hygiene & NPC catalog validators
const farmAssetsValidator = path.join(__dirname, 'validate-farm-assets.js');
if (fs.existsSync(farmAssetsValidator)) {
    const farmAssetRes = spawnSync(process.execPath, [farmAssetsValidator], { encoding: 'utf8' });
    if (farmAssetRes.status !== 0) {
        fail(`validate-farm-assets.js failed:\n${farmAssetRes.stderr || farmAssetRes.stdout}`);
    } else if (farmAssetRes.stdout.trim()) {
        console.log(farmAssetRes.stdout.trim());
    }
}
const farmNpcsValidator = path.join(__dirname, 'validate-farm-npcs.js');
if (fs.existsSync(farmNpcsValidator)) {
    const farmNpcRes = spawnSync(process.execPath, [farmNpcsValidator], { encoding: 'utf8' });
    if (farmNpcRes.status !== 0) {
        fail(`validate-farm-npcs.js failed:\n${farmNpcRes.stderr || farmNpcRes.stdout}`);
    } else if (farmNpcRes.stdout.trim()) {
        console.log(farmNpcRes.stdout.trim());
    }
}

// 2b. Run ArcadeProfile, ArcadeShell, Cloud API, PERF-2, Pattern Factory, Smart Review, Standards Catalog, Farm, and Audio unit test harnesses
for (const harnessFile of ['test-profile.js', 'test-skills-profile.js', 'test-retention.js', 'test-standards-catalog.js', 'test-mastery-schedule.js', 'test-shell.js', 'test-logic-patterns.js', 'test-star-market.js', 'test-reading.js', 'test-us-states.js', 'test-spelling-bee.js', 'test-plane-game.js', 'test-fossil-miner.js', 'test-smart-review.js', 'test-farm.js', 'test-farm-npcs.js', 'test-audio.js', 'test-voice.js', 'test-cloud-api.js', 'test-perf2.js', 'test-math-tanks.js', 'test-spark-dash.js', 'test-diagnostics.js', 'test-html-tags.js']) {
    const harnessPath = path.join(__dirname, harnessFile);
    if (fs.existsSync(harnessPath)) {
        const res = spawnSync(process.execPath, [harnessPath], { encoding: 'utf8' });
        if (res.status !== 0) {
            fail(`${harnessFile} failed:\n${res.stderr || res.stdout}`);
        }
    }
}

const seedCheckPath = path.join(__dirname, 'seed-paid-banks.js');
if (fs.existsSync(seedCheckPath)) {
    const seedRes = spawnSync(process.execPath, [seedCheckPath, '--check'], { encoding: 'utf8' });
    if (seedRes.status !== 0) {
        fail(`seed-paid-banks.js --check failed:\n${seedRes.stderr || seedRes.stdout}`);
    }
}

// 3. Static parity & path checks across root index.html, privacy.html, _headers, and all games/<slug>/
const rootIndexPath = path.join(rootDir, 'index.html');
validateHtmlPaths(rootIndexPath);
const rootIndexHtml = fs.readFileSync(rootIndexPath, 'utf8');
if (/\blocalStorage\b/.test(rootIndexHtml)) {
    fail('index.html: direct localStorage usage found (route through shared/profile.js)');
}

const privacyPath = path.join(rootDir, 'privacy.html');
if (!fs.existsSync(privacyPath)) {
    fail('privacy.html: missing root Privacy Notice page');
} else {
    validateHtmlPaths(privacyPath);
    const privacyHtml = fs.readFileSync(privacyPath, 'utf8');
    if (/\blocalStorage\b/.test(privacyHtml)) {
        fail('privacy.html: direct localStorage usage found');
    }
}

const parentPath = path.join(rootDir, 'parent.html');
if (!fs.existsSync(parentPath)) {
    fail('parent.html: missing root Parent & Teacher Portal page');
} else {
    validateHtmlPaths(parentPath);
    const parentHtml = fs.readFileSync(parentPath, 'utf8');
    if (/\blocalStorage\b/.test(parentHtml)) {
        fail('parent.html: direct localStorage usage found');
    }
}

const headersPath = path.join(rootDir, '_headers');
if (!fs.existsSync(headersPath)) {
    fail('_headers: missing Cloudflare Pages HTTP headers file');
} else {
    const headersText = fs.readFileSync(headersPath, 'utf8');
    for (const requiredHeader of ['X-Content-Type-Options', 'Referrer-Policy', 'Permissions-Policy', 'Content-Security-Policy']) {
        if (!new RegExp(`^\\s*${requiredHeader}:`, 'mi').test(headersText)) {
            fail(`_headers: missing required security header ${requiredHeader}`);
        }
    }
}

// 2c. Load canonical Skill Area IDs from shared/skills.js
const vm = require('vm');
const skillsPath = path.join(rootDir, 'shared', 'skills.js');
let canonicalSkillIds = new Set();
if (!fs.existsSync(skillsPath)) {
    fail('shared/skills.js: missing canonical Skill Area registry');
} else {
    try {
        const sandbox = { Object, Map, Set, Array, String, console };
        sandbox.window = sandbox;
        sandbox.globalThis = sandbox;
        vm.createContext(sandbox);
        vm.runInContext(fs.readFileSync(skillsPath, 'utf8'), sandbox, { filename: 'shared/skills.js' });
        const skillsList = sandbox.ArcadeSkills && sandbox.ArcadeSkills.SKILLS;
        if (!Array.isArray(skillsList) || skillsList.length !== 20) {
            fail(`shared/skills.js: expected 20 canonical Skill Areas, found ${Array.isArray(skillsList) ? skillsList.length : 'invalid'}`);
        } else {
            skillsList.forEach((s) => {
                if (!s || !s.id || canonicalSkillIds.has(s.id)) {
                    fail(`shared/skills.js: duplicate or missing skill id "${s && s.id}"`);
                } else {
                    canonicalSkillIds.add(s.id);
                }
            });
            const catalogPath = path.join(rootDir, 'db', 'standards-catalog.json');
            if (fs.existsSync(catalogPath)) {
                const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
                (catalog.standards || []).forEach((entry, idx) => {
                    if (!canonicalSkillIds.has(entry.skillId)) {
                        fail(`db/standards-catalog.json[${idx}] (${entry.code}): unknown skillId "${entry.skillId}" (not in shared/skills.js)`);
                    } else if (sandbox.ArcadeSkills.getSkillForStandard(entry.code) !== entry.skillId) {
                        fail(`db/standards-catalog.json[${idx}] (${entry.code}): shared/skills.js getSkillForStandard mismatch`);
                    }
                });
            }
        }
    } catch (err) {
        fail(`shared/skills.js: failed to load registry: ${err.message}`);
    }
}

function validateSkillIdsInGame(slug, code) {
    if (canonicalSkillIds.size === 0) return;
    const checks = [
        { re: /\bskillId\s*:\s*['"]([^'"]+)['"]/g, label: 'skillId property' },
        { re: /\b(?:getSkillPerformance|isFastTrackActive)\s*\(\s*['"]([^'"]+)['"]/g, label: 'skill helper call' }
    ];
    for (const { re, label } of checks) {
        let m;
        while ((m = re.exec(code)) !== null) {
            if (!canonicalSkillIds.has(m[1])) {
                fail(`games/${slug}/game.js: unknown canonical ${label} "${m[1]}" (not in shared/skills.js)`);
            }
        }
    }
    const listRe = /\b(?:getSkillWeights|pickWeightedSkill)\s*\(\s*\[([^\]]*)\]/g;
    let listMatch;
    while ((listMatch = listRe.exec(code)) !== null) {
        const strRe = /['"]([^'"]+)['"]/g;
        let sm;
        while ((sm = strRe.exec(listMatch[1])) !== null) {
            if (!canonicalSkillIds.has(sm[1])) {
                fail(`games/${slug}/game.js: unknown canonical skillId "${sm[1]}" in weighted selection (not in shared/skills.js)`);
            }
        }
    }
    const breakdownRe = /\bskillBreakdown\s*:\s*\{([^{}]*)\}/g;
    let bdMatch;
    while ((bdMatch = breakdownRe.exec(code)) !== null) {
        const keyRe = /(?:^|,)\s*(?:['"]([^'"]+)['"]|([A-Za-z0-9_$-]+))\s*:/g;
        let km;
        while ((km = keyRe.exec(bdMatch[1])) !== null) {
            const key = km[1] || km[2];
            if (key && !canonicalSkillIds.has(key)) {
                fail(`games/${slug}/game.js: unknown canonical skillBreakdown key "${key}" (not in shared/skills.js)`);
            }
        }
    }
}

const legacyLocalStorageAllowlist = new Set();
const SANCTUARY_GAMES = new Set(['arcade-farm']);

for (const dir of gameDirs) {
    const slug = path.basename(dir);
    const isSanctuary = SANCTUARY_GAMES.has(slug);
    const htmlFile = path.join(dir, 'index.html');
    const cssFile = path.join(dir, 'style.css');
    const jsFile = path.join(dir, 'game.js');

    if (!fs.existsSync(htmlFile)) fail(`games/${slug}: missing index.html`);
    if (!fs.existsSync(cssFile)) fail(`games/${slug}: missing style.css`);
    if (!fs.existsSync(jsFile)) {
        fail(`games/${slug}: missing game.js`);
        continue;
    }

    const code = fs.readFileSync(jsFile, 'utf8');

    // IIFE encapsulation check (enforced on all games)
    if (!/^\s*(?:\/\/[^\n]*\n|\s*\/\*[\s\S]*?\*\/\s*)*(?:['"]use strict['"];\s*)?\(\s*(?:function\s*\(|\(\s*\)\s*=>)/m.test(code)) {
        fail(`games/${slug}/game.js: missing IIFE wrapper`);
    }

    // Shared Game Shell (ARCH-2 / ARCH-5) adoption check (enforced on all games)
    if (!/\bArcadeShell\.create\s*\(/.test(code)) {
        fail(`games/${slug}/game.js: missing ArcadeShell.create() adoption`);
    }

    // Post-game Arcade Farm reward bridge check (enforced on all learning games)
    if (!isSanctuary && !/\brenderFarmRewardBar\s*\(/.test(code)) {
        fail(`games/${slug}/game.js: missing renderFarmRewardBar() post-game Farm reward wiring`);
    }

    // TTS cleanup parity check
    if (!code.includes('stopSpeech')) {
        fail(`games/${slug}/game.js: missing stopSpeech() cleanup`);
    }

    // Direct localStorage guard (no new bypasses outside legacy allowlist)
    if (!legacyLocalStorageAllowlist.has(slug) && /\blocalStorage\b/.test(code)) {
        fail(`games/${slug}/game.js: direct localStorage usage found (route through shared/profile.js)`);
    }

    validateJsPaths(jsFile);
    validateSkillIdsInGame(slug, code);

    if (fs.existsSync(cssFile)) {
        validateCssPaths(cssFile);
    }

    if (fs.existsSync(htmlFile)) {
        const html = fs.readFileSync(htmlFile, 'utf8');
        if (!isSanctuary && !/MAIN MENU/i.test(html)) {
            fail(`games/${slug}/index.html: missing MAIN MENU control`);
        }
        if (!/shared\/ui\.css/.test(html)) {
            fail(`games/${slug}/index.html: missing shared/ui.css stylesheet include`);
        }
        const hubAnchorRe = /<a\b([^>]*\bhref=["']\.\.\/\.\.\/index\.html["'][^>]*)>([\s\S]*?)<\/a>/gi;
        const headerMatch = html.match(/<header\b[^>]*>[\s\S]*?<\/header>/i);
        const headerHtml = headerMatch ? headerMatch[0] : '';
        let hubHudCount = 0;
        let hubBackCount = 0;
        let hubMatch;
        while ((hubMatch = hubAnchorRe.exec(html)) !== null) {
            const attrs = hubMatch[1];
            const label = hubMatch[2].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
            const classMatch = attrs.match(/\bclass=["']([^"']+)["']/i);
            const classes = classMatch ? classMatch[1].trim().split(/\s+/) : [];
            if (!classes.includes('arcade-btn') || !classes.includes('secondary')) {
                fail(`games/${slug}/index.html: Back-to-Hub link "${label}" must use class="arcade-btn secondary" (UI-1)`);
            }
            if (label === '🏠 Hub') {
                hubHudCount++;
            } else if (label === '🏠 Back to Arcade Hub') {
                hubBackCount++;
            } else {
                fail(`games/${slug}/index.html: non-canonical Back-to-Hub label "${label}" (expected "🏠 Hub" or "🏠 Back to Arcade Hub", UI-1)`);
            }
        }
        if (hubHudCount < 1 || !/<a\b[^>]*\bhref=["']\.\.\/\.\.\/index\.html["'][^>]*>\s*🏠 Hub\s*<\/a>/i.test(headerHtml)) {
            fail(`games/${slug}/index.html: missing HUD <header> Back-to-Hub button labeled "🏠 Hub" (UI-1)`);
        }
        if (!isSanctuary && hubBackCount < 2) {
            fail(`games/${slug}/index.html: expected at least 2 "🏠 Back to Arcade Hub" buttons (start menu + end modal), found ${hubBackCount} (UI-1)`);
        }
        const profilePos = html.search(/<script\b[^>]*\bsrc=["'][^"']*shared\/profile\.js["']/i);
        if (profilePos === -1) {
            fail(`games/${slug}/index.html: missing shared/profile.js script include`);
        } else {
            const dependentPos = html.search(/<script\b[^>]*\bsrc=["'][^"']*(?:shared\/(?:cloud-adapter|game-shell)\.js|db\/[^"']+\.js)["']/i);
            if (dependentPos !== -1 && profilePos > dependentPos) {
                fail(`games/${slug}/index.html: shared/profile.js must load before cloud-adapter.js, game-shell.js, and db/*.js`);
            }
        }
        if (!/shared\/game-shell\.js/.test(html)) {
            fail(`games/${slug}/index.html: missing shared/game-shell.js script include`);
        }
        if (/\blocalStorage\b/.test(html)) {
            fail(`games/${slug}/index.html: direct localStorage usage found (route through shared/profile.js)`);
        }
        validateHtmlPaths(htmlFile);
    }
}

const fxTest = spawnSync(process.execPath, [path.join(__dirname, 'test-fx.js')], { stdio: 'inherit' });
if (fxTest.status !== 0) {
    fail('scripts/test-fx.js failed');
}

if (failures > 0) {
    console.error(`\ncheck-all FAILED (${failures} issue${failures === 1 ? '' : 's'})`);
    process.exit(1);
}

console.log(`check-all OK: ${jsFiles.length} JS files syntax-checked, ${gameDirs.length} games passed parity & path checks.`);

'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const rootDir = path.join(__dirname, '..');
const catalogJsonPath = path.join(rootDir, 'db', 'standards-catalog.json');
const sourcesJsonPath = path.join(rootDir, 'db', 'sources.json');
const skillsPath = path.join(rootDir, 'shared', 'skills.js');

function loadCanonicalSkillIds() {
    const sandbox = { Object, Map, Set, Array, String, console };
    sandbox.window = sandbox;
    sandbox.globalThis = sandbox;
    vm.createContext(sandbox);
    vm.runInContext(fs.readFileSync(skillsPath, 'utf8'), sandbox, { filename: 'shared/skills.js' });
    return {
        ArcadeSkills: sandbox.ArcadeSkills,
        ids: new Set(sandbox.ArcadeSkills.SKILLS.map((s) => s.id))
    };
}

const tests = [];
function test(name, fn) {
    tests.push({ name, fn });
}

test('db/standards-catalog.json covers CA CCSS Math/ELA, CA NGSS, and CA HSS across Grades 3-5 with valid skillIds', () => {
    assert.ok(fs.existsSync(catalogJsonPath), 'Missing db/standards-catalog.json');
    const catalog = JSON.parse(fs.readFileSync(catalogJsonPath, 'utf8'));
    assert.strictEqual(catalog.version, 1);
    assert.ok(typeof catalog.updatedAt === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(catalog.updatedAt), 'updatedAt must be YYYY-MM-DD');
    assert.ok(Array.isArray(catalog.standards) && catalog.standards.length >= 60, 'Expected comprehensive G3-5 standards catalog');

    const { ids: canonicalSkillIds } = loadCanonicalSkillIds();
    const validFrameworks = new Set(['CA-CCSS-Math', 'CA-CCSS-ELA', 'CA-NGSS', 'CA-HSS']);
    const seenCodes = new Set();
    const seenFrameworks = new Set();
    const seenGrades = new Set();
    const seenSkillIds = new Set();
    const seenDomains = new Set();

    for (const entry of catalog.standards) {
        assert.ok(entry && typeof entry === 'object', 'Standard entry must be an object');
        assert.ok(typeof entry.code === 'string' && entry.code.trim().length > 0, 'Standard code required');
        assert.strictEqual(entry.code, entry.code.trim().toUpperCase(), `Code must be uppercase-normalized: ${entry.code}`);
        assert.ok(!entry.code.startsWith('CA.CCSS.'), `Code must not use CA.CCSS. prefix: ${entry.code}`);
        assert.ok(!seenCodes.has(entry.code), `Duplicate standard code: ${entry.code}`);
        seenCodes.add(entry.code);

        assert.ok(validFrameworks.has(entry.framework), `Invalid framework ${entry.framework} on ${entry.code}`);
        seenFrameworks.add(entry.framework);

        assert.ok([3, 4, 5].includes(entry.grade), `Invalid grade ${entry.grade} on ${entry.code}`);
        seenGrades.add(entry.grade);
        if (entry.grades !== undefined) {
            assert.ok(Array.isArray(entry.grades) && entry.grades.every((g) => [3, 4, 5].includes(g)), `Invalid grades[] on ${entry.code}`);
        }

        assert.ok(typeof entry.domain === 'string' && entry.domain.trim().length > 0, `Domain required on ${entry.code}`);
        seenDomains.add(entry.domain);

        assert.ok(typeof entry.shortTitle === 'string' && entry.shortTitle.trim().length > 0, `shortTitle required on ${entry.code}`);
        assert.ok(canonicalSkillIds.has(entry.skillId), `Unknown skillId "${entry.skillId}" on ${entry.code}`);
        seenSkillIds.add(entry.skillId);
    }

    for (const fw of validFrameworks) {
        assert.ok(seenFrameworks.has(fw), `Missing framework ${fw}`);
    }
    for (const g of [3, 4, 5]) {
        assert.ok(seenGrades.has(g), `Missing grade ${g}`);
    }
    for (const sid of canonicalSkillIds) {
        assert.ok(seenSkillIds.has(sid), `Skill Area "${sid}" has zero mapped standards in catalog`);
    }
    for (const dom of ['OA', 'NBT', 'NF', 'MD', 'G', 'RL', 'RI', 'RF', 'W', 'SL', 'L']) {
        assert.ok(seenDomains.has(dom), `Missing CCSS domain ${dom}`);
    }
    for (const requiredCode of ['3.NF.1', '4.NBT.3', '5.NBT.3', '5.NF.3', 'RL.3.1', 'RI.5.2', '3-PS2-1', '3-PS2-4', '4-PS3-1', '4-PS3-3', '4-PS4-3', '4-ESS1-1', '4-ESS2-2', '4-ESS3-2', '5-PS1-2', '5-PS1-3', '5-PS1-4', '5-ESS2-2', '3-5-ETS1-1', 'HSS.3.1', 'HSS.4.1', 'HSS.5.9']) {
        assert.ok(seenCodes.has(requiredCode), `Missing required standard ${requiredCode}`);
    }
});

test('db/sources.json enforces commercial-safe non-ShareAlike licenses and required fields', () => {
    assert.ok(fs.existsSync(sourcesJsonPath), 'Missing db/sources.json');
    const registry = JSON.parse(fs.readFileSync(sourcesJsonPath, 'utf8'));
    assert.strictEqual(registry.version, 1);
    assert.ok(Array.isArray(registry.sources) && registry.sources.length >= 10);

    const approvedLicenses = new Set(['Public Domain', 'CC0-1.0', 'CC BY 4.0', 'MIT', 'BSD', 'Datamuse', 'Arcade Original']);
    const seenIds = new Set();

    for (const src of registry.sources) {
        assert.ok(src && typeof src.id === 'string' && src.id.trim().length > 0, 'Source id required');
        assert.ok(!seenIds.has(src.id), `Duplicate source id: ${src.id}`);
        seenIds.add(src.id);

        assert.ok(typeof src.name === 'string' && src.name.trim().length > 0, `Source name required on ${src.id}`);
        assert.strictEqual(src.commercialSafe, true, `Source ${src.id} must have commercialSafe: true`);
        assert.ok(!/BY-NC|BY-SA/i.test(String(src.license)), `Prohibited NC/SA license on ${src.id}: ${src.license}`);
        assert.ok(approvedLicenses.has(src.license), `Unapproved license "${src.license}" on ${src.id}`);
        assert.strictEqual(typeof src.attributionRequired, 'boolean', `attributionRequired must be boolean on ${src.id}`);
        assert.strictEqual(typeof src.attributionText, 'string', `attributionText must be string on ${src.id}`);
        assert.strictEqual(typeof src.url, 'string', `url must be string on ${src.id}`);
        assert.strictEqual(typeof src.notes, 'string', `notes must be string on ${src.id}`);
        if (src.attributionRequired) {
            assert.ok(src.attributionText.trim().length > 0, `attributionText required when attributionRequired is true on ${src.id}`);
        }
    }

    for (const reqId of [
        'arcade-original', 'public-domain-us-federal', 'learning-commons-kg', 'ca-cde-frameworks',
        'illustrative-math', 'openscied', 'princeton-wordnet', 'datamuse-api',
        'project-gutenberg', 'nasa-noaa-usgs', 'library-of-congress', 'wikimedia-cc0-us-map'
    ]) {
        assert.ok(seenIds.has(reqId), `Missing required source id: ${reqId}`);
    }
});

test('scripts/sync-catalog-js.js generates file://-safe JS wrappers matching JSON sources', () => {
    const syncScriptPath = path.join(rootDir, 'scripts', 'sync-catalog-js.js');
    const catalogJsPath = path.join(rootDir, 'db', 'standards-catalog.js');
    const sourcesJsPath = path.join(rootDir, 'db', 'sources.js');
    assert.ok(fs.existsSync(syncScriptPath), 'Missing scripts/sync-catalog-js.js');

    const syncMod = require(syncScriptPath);
    assert.strictEqual(typeof syncMod.generateCatalogJs, 'function');
    assert.strictEqual(typeof syncMod.generateSourcesJs, 'function');
    assert.strictEqual(typeof syncMod.checkSync, 'function');

    const syncRes = syncMod.checkSync();
    assert.strictEqual(syncRes.ok, true, `Catalog/sources JS wrappers out of sync: ${(syncRes.outOfSync || []).join(', ')}`);

    assert.ok(fs.existsSync(catalogJsPath), 'Missing db/standards-catalog.js');
    assert.ok(fs.existsSync(sourcesJsPath), 'Missing db/sources.js');

    const sandbox = { Object };
    sandbox.window = sandbox;
    sandbox.globalThis = sandbox;
    vm.createContext(sandbox);
    vm.runInContext(fs.readFileSync(catalogJsPath, 'utf8'), sandbox, { filename: 'db/standards-catalog.js' });
    vm.runInContext(fs.readFileSync(sourcesJsPath, 'utf8'), sandbox, { filename: 'db/sources.js' });

    const catalogJson = JSON.parse(fs.readFileSync(catalogJsonPath, 'utf8'));
    const sourcesJson = JSON.parse(fs.readFileSync(sourcesJsonPath, 'utf8'));
    assert.deepStrictEqual(JSON.parse(JSON.stringify(sandbox.window.ArcadeDB.standardsCatalog)), catalogJson);
    assert.deepStrictEqual(JSON.parse(JSON.stringify(sandbox.window.ArcadeDB.sources)), sourcesJson);
});

test('shared/skills.js populates standards[] and resolves every cataloged standard and alias via getSkillForStandard()', () => {
    const catalog = JSON.parse(fs.readFileSync(catalogJsonPath, 'utf8'));
    const { ArcadeSkills } = loadCanonicalSkillIds();

    for (const entry of catalog.standards) {
        const skill = ArcadeSkills.getSkill(entry.skillId);
        assert.ok(skill, `Missing skill ${entry.skillId}`);
        assert.ok(skill.standards.includes(entry.code), `${entry.skillId}.standards missing ${entry.code}`);
        assert.strictEqual(ArcadeSkills.getSkillForStandard(entry.code), entry.skillId, `getSkillForStandard(${entry.code}) mismatch`);
        assert.strictEqual(ArcadeSkills.getSkillForStandard(` ${entry.code.toLowerCase()} `), entry.skillId, `Case/whitespace lookup failed for ${entry.code}`);
        if (Array.isArray(entry.aliases)) {
            for (const alias of entry.aliases) {
                assert.strictEqual(ArcadeSkills.getSkillForStandard(alias), entry.skillId, `Alias lookup failed for ${alias}`);
            }
        }
    }

    assert.strictEqual(ArcadeSkills.getSkillForStandard(' 3.nf.1 '), 'math_fractions');
    assert.strictEqual(ArcadeSkills.getSkillForStandard('4.NBT.A.3'), 'math_place_value');
    assert.strictEqual(ArcadeSkills.getSkillForStandard('HSS.5.9'), 'social_geography');
    assert.strictEqual(ArcadeSkills.getSkillForStandard('CA.CCSS.3.OA.A.1'), null);
    assert.strictEqual(ArcadeSkills.getSkillForStandard(''), null);
});

let failed = 0;
for (const t of tests) {
    try {
        t.fn();
    } catch (err) {
        failed++;
        console.error(`FAIL [${t.name}]:`, err && err.message ? err.message : err);
    }
}
if (failed > 0) {
    process.exit(1);
}
console.log(`test-standards-catalog OK: ${tests.length}/${tests.length} tests passed.`);

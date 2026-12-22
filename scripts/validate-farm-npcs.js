'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const rootDir = path.join(__dirname, '..');
const catalogPath = path.join(rootDir, 'db', 'farm-catalog.js');
const npcsPath = path.join(rootDir, 'db', 'farm-npcs.js');
const assetsDir = path.join(rootDir, 'assets', 'farm');

let failures = 0;
function fail(msg) {
    console.error('FAIL:', msg);
    failures++;
}

if (!fs.existsSync(npcsPath)) {
    fail('db/farm-npcs.js does not exist');
    process.exit(1);
}

const sandbox = { Object, Array, Set, Map, String, Number, Math, Date, console };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);

try {
    vm.runInContext(fs.readFileSync(catalogPath, 'utf8'), sandbox, { filename: 'db/farm-catalog.js' });
    vm.runInContext(fs.readFileSync(npcsPath, 'utf8'), sandbox, { filename: 'db/farm-npcs.js' });
} catch (err) {
    fail(`Failed to evaluate catalog/npcs: ${err.message}`);
    process.exit(1);
}

const FARM_CATALOG = sandbox.ArcadeDB && sandbox.ArcadeDB.FARM_CATALOG;
const FARM_NPCS = sandbox.ArcadeDB && sandbox.ArcadeDB.FARM_NPCS;
if (!FARM_CATALOG || !FARM_NPCS) {
    fail('Missing window.ArcadeDB.FARM_CATALOG or window.ArcadeDB.FARM_NPCS');
    process.exit(1);
}

const EXPECTED_HOSTS = ['rosa', 'leo', 'gus', 'mei', 'nia'];
const VALID_EXPRS = new Set(['neutral', 'happy', 'excited', 'thinking']);
const ALLOWED_TOKENS = new Set(['player', 'item', 'room', 'game', 'badge', 'days', 'craving']);
const EXPECTED_HOLIDAYS = ['new_year', 'lunar_new_year', 'earth_day', 'halloween', 'thanksgiving', 'christmas'];
const EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/u;
const TOKEN_RE = /\{([^}]+)\}/g;

// 1. Validate HOSTS and 1:1 11-room coverage
const hostIds = Object.keys(FARM_NPCS.HOSTS || {});
if (hostIds.length !== 5 || !EXPECTED_HOSTS.every((id) => hostIds.includes(id))) {
    fail(`HOSTS must contain exactly ${EXPECTED_HOSTS.join(', ')}; got ${hostIds.join(', ')}`);
}

const roomScenes = Object.keys(FARM_CATALOG.ROOM_SCENES || {});
const assignedRooms = new Map();
const giftableItems = new Set(
    Object.values(FARM_CATALOG.ITEM_MAP || {})
        .filter((it) => it && (it.kind === 'crop' || it.kind === 'animal' || it.kind === 'crafted'))
        .map((it) => it.id)
);

for (const hostId of EXPECTED_HOSTS) {
    const host = FARM_NPCS.HOSTS[hostId];
    if (!host) continue;
    if (!host.name || !host.role) fail(`Host ${hostId}: missing name or role`);
    if (!Array.isArray(host.rooms) || host.rooms.length === 0) {
        fail(`Host ${hostId}: missing rooms array`);
    } else {
        for (const roomId of host.rooms) {
            if (!FARM_CATALOG.ROOM_SCENES[roomId]) {
                fail(`Host ${hostId}: unknown room "${roomId}"`);
            }
            if (assignedRooms.has(roomId)) {
                fail(`Room "${roomId}" assigned to multiple hosts (${assignedRooms.get(roomId)}, ${hostId})`);
            }
            assignedRooms.set(roomId, hostId);
            if (!FARM_NPCS.ROOM_TO_HOST || FARM_NPCS.ROOM_TO_HOST[roomId] !== hostId) {
                fail(`ROOM_TO_HOST[${roomId}] mismatch (expected ${hostId})`);
            }
        }
    }

    // Check 4 expression PNGs on disk
    for (const expr of VALID_EXPRS) {
        const file = host.assets && host.assets[expr];
        const expectedFile = `npc-${hostId}-${expr}.png`;
        if (file !== expectedFile) {
            fail(`Host ${hostId}.assets.${expr}: expected "${expectedFile}", got "${file}"`);
        } else if (!fs.existsSync(path.join(assetsDir, file))) {
            fail(`Host ${hostId}: missing PNG asset assets/farm/${file}`);
        }
    }

    // Check gift preferences (must be valid giftable items, no seeds/feed, no overlap)
    const favs = (host.preferences && host.preferences.favorites) || [];
    const nmt = (host.preferences && host.preferences.notMyThing) || [];
    if (favs.length < 3 || nmt.length < 2) {
        fail(`Host ${hostId}: expected >=3 favorites and >=2 notMyThing items`);
    }
    for (const itemId of favs) {
        if (!giftableItems.has(itemId)) {
            fail(`Host ${hostId}: invalid or non-giftable favorite "${itemId}"`);
        }
    }
    for (const itemId of nmt) {
        if (!giftableItems.has(itemId)) {
            fail(`Host ${hostId}: invalid or non-giftable notMyThing "${itemId}"`);
        }
        if (favs.includes(itemId)) {
            fail(`Host ${hostId}: item "${itemId}" in both favorites and notMyThing`);
        }
    }

    // Check milestones (Heart 1-5, 270 coins + 8 fertilizer, zero stars)
    let totalCoins = 0;
    let totalFert = 0;
    for (let h = 1; h <= 5; h++) {
        const m = host.milestones && host.milestones[h];
        if (!m) {
            fail(`Host ${hostId}: missing Heart ${h} milestone`);
            continue;
        }
        if (m.stars && m.stars > 0) {
            fail(`Host ${hostId}: Heart ${h} must never award Stars`);
        }
        totalCoins += Number(m.coins) || 0;
        totalFert += Number(m.fertilizer) || 0;
    }
    if (totalCoins !== 270 || totalFert !== 8) {
        fail(`Host ${hostId}: expected 270 coins + 8 fertilizer across Hearts 1-5, got ${totalCoins} coins + ${totalFert} fertilizer`);
    }
}

for (const roomId of roomScenes) {
    if (!assignedRooms.has(roomId)) {
        fail(`ROOM_SCENES.${roomId} is not staffed by any Room Host`);
    }
}

// 2. Validate HOLIDAYS (6 holidays, 2026-2035 date tables, postcard caps, zero stars)
const holidays = FARM_NPCS.HOLIDAYS || {};
for (const holId of EXPECTED_HOLIDAYS) {
    const hol = holidays[holId];
    if (!hol) {
        fail(`Missing holiday "${holId}"`);
        continue;
    }
    if (!hol.name || !hol.postcard) fail(`Holiday ${holId}: missing name or postcard`);
    if (hol.gift && hol.gift.stars) fail(`Holiday ${holId}: must not award Stars`);
    if (hol.postcard && hol.postcard.length > 160) {
        fail(`Holiday ${holId}: postcard exceeds 160 chars (${hol.postcard.length})`);
    }
    if (hol.postcard && EMOJI_RE.test(hol.postcard)) {
        fail(`Holiday ${holId}: postcard contains emoji`);
    }
    for (let yr = 2026; yr <= 2035; yr++) {
        const iso = hol.datesByYear && hol.datesByYear[yr];
        if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso) || Number.isNaN(Date.parse(iso))) {
            fail(`Holiday ${holId}: invalid date for year ${yr} ("${iso}")`);
        }
    }
}

// 3. Validate DIALOGUE (unique IDs, expr enum, char caps, zero emojis, 7-token whitelist)
const seenIds = new Set();
let totalLines = 0;

function checkLine(hostId, bucket, entry, maxChars) {
    totalLines++;
    if (!entry || typeof entry !== 'object') {
        fail(`${hostId}.${bucket}: invalid dialogue entry`);
        return;
    }
    if (!entry.id || typeof entry.id !== 'string') {
        fail(`${hostId}.${bucket}: missing line id`);
    } else if (seenIds.has(entry.id)) {
        fail(`Duplicate dialogue id "${entry.id}"`);
    } else {
        seenIds.add(entry.id);
    }
    if (!VALID_EXPRS.has(entry.expr)) {
        fail(`${entry.id}: invalid expr "${entry.expr}"`);
    }
    if (typeof entry.text !== 'string' || !entry.text.trim()) {
        fail(`${entry.id}: empty text`);
        return;
    }
    if (entry.text.length > maxChars) {
        fail(`${entry.id}: text exceeds ${maxChars} chars (${entry.text.length}): "${entry.text}"`);
    }
    if (EMOJI_RE.test(entry.text)) {
        fail(`${entry.id}: spoken text must not contain emojis: "${entry.text}"`);
    }
    let m;
    TOKEN_RE.lastIndex = 0;
    while ((m = TOKEN_RE.exec(entry.text)) !== null) {
        if (!ALLOWED_TOKENS.has(m[1])) {
            fail(`${entry.id}: disallowed token "{${m[1]}}"`);
        }
    }
}

function walkBucket(hostId, bucketName, node, maxChars) {
    if (Array.isArray(node)) {
        node.forEach((entry) => checkLine(hostId, bucketName, entry, maxChars));
    } else if (node && typeof node === 'object') {
        if (typeof node.id === 'string' && typeof node.text === 'string') {
            checkLine(hostId, bucketName, node, maxChars);
        } else {
            Object.keys(node).forEach((k) => {
                walkBucket(hostId, `${bucketName}.${k}`, node[k], maxChars);
            });
        }
    }
}

for (const hostId of EXPECTED_HOSTS) {
    const dlg = FARM_NPCS.DIALOGUE && FARM_NPCS.DIALOGUE[hostId];
    if (!dlg) {
        fail(`Missing DIALOGUE.${hostId}`);
        continue;
    }
    const before = totalLines;
    Object.keys(dlg).forEach((section) => {
        const cap = section === 'goodbye' ? 55 : (section === 'letters' ? 160 : 110);
        walkBucket(hostId, section, dlg[section], cap);
    });
    const hostCount = totalLines - before;
    if (hostCount < 60 || hostCount > 80) {
        fail(`Host ${hostId}: expected ~66-71 lines (60-80 guard), got ${hostCount}`);
    }
}

if (failures > 0) {
    console.error(`\nvalidate-farm-npcs FAILED (${failures} issue${failures === 1 ? '' : 's'})`);
    process.exit(1);
}

console.log(`validate-farm-npcs OK: 5 hosts, ${assignedRooms.size} rooms, 20 PNGs, 6 holidays (2026-2035), ${totalLines} dialogue lines.`);

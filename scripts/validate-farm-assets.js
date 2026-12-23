'use strict';

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const rootDir = path.join(__dirname, '..');
const farmAssetsDir = path.join(rootDir, 'assets', 'farm');

const MAX_PNG_BYTES = 150 * 1024;
const MAX_JPG_BYTES = 400 * 1024;
const MAX_TOTAL_BYTES = Math.floor(7.5 * 1024 * 1024);

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

// Canonical manifest locked in FEN-100 & specs/arcade-farm/design.md:
// 86 RGBA PNG sprites + 17 JPG backdrops/rooms = 103 files total
const MANIFEST = [
    // 6 Soil Tier & State Tiles (192x128 PNG)
    { file: 'soil-normal.png', type: 'png', width: 192, height: 128, category: 'soil' },
    { file: 'soil-red.png', type: 'png', width: 192, height: 128, category: 'soil' },
    { file: 'soil-black.png', type: 'png', width: 192, height: 128, category: 'soil' },
    { file: 'soil-gold.png', type: 'png', width: 192, height: 128, category: 'soil' },
    { file: 'soil-untilled.png', type: 'png', width: 192, height: 128, category: 'soil' },
    { file: 'soil-stubble.png', type: 'png', width: 192, height: 128, category: 'soil' },

    // 21 Crop Sprites (2 shared 128x128 + 4 leafy 160x160 + 15 mature 160x160)
    { file: 'crop-stage-seed.png', type: 'png', width: 128, height: 128, category: 'crop' },
    { file: 'crop-stage-sprout.png', type: 'png', width: 128, height: 128, category: 'crop' },
    { file: 'crop-leafy-grain.png', type: 'png', width: 160, height: 160, category: 'crop' },
    { file: 'crop-leafy-root.png', type: 'png', width: 160, height: 160, category: 'crop' },
    { file: 'crop-leafy-vine.png', type: 'png', width: 160, height: 160, category: 'crop' },
    { file: 'crop-leafy-orchard.png', type: 'png', width: 160, height: 160, category: 'crop' },
    { file: 'crop-wheat.png', type: 'png', width: 160, height: 160, category: 'crop' },
    { file: 'crop-carrot.png', type: 'png', width: 160, height: 160, category: 'crop' },
    { file: 'crop-lettuce.png', type: 'png', width: 160, height: 160, category: 'crop' },
    { file: 'crop-corn.png', type: 'png', width: 160, height: 160, category: 'crop' },
    { file: 'crop-potato.png', type: 'png', width: 160, height: 160, category: 'crop' },
    { file: 'crop-tomato.png', type: 'png', width: 160, height: 160, category: 'crop' },
    { file: 'crop-strawberry.png', type: 'png', width: 160, height: 160, category: 'crop' },
    { file: 'crop-sugarcane.png', type: 'png', width: 160, height: 160, category: 'crop' },
    { file: 'crop-pumpkin.png', type: 'png', width: 160, height: 160, category: 'crop' },
    { file: 'crop-blueberry.png', type: 'png', width: 160, height: 160, category: 'crop' },
    { file: 'crop-sunflower.png', type: 'png', width: 160, height: 160, category: 'crop' },
    { file: 'crop-watermelon.png', type: 'png', width: 160, height: 160, category: 'crop' },
    { file: 'crop-golden-apple.png', type: 'png', width: 160, height: 160, category: 'crop' },
    { file: 'crop-rainbow-melon.png', type: 'png', width: 160, height: 160, category: 'crop' },
    { file: 'crop-starfruit.png', type: 'png', width: 160, height: 160, category: 'crop' },

    // 8 Animal Pen Sprites (256x160 PNG)
    { file: 'pen-chicken-idle.png', type: 'png', width: 256, height: 160, category: 'pen' },
    { file: 'pen-chicken-ready.png', type: 'png', width: 256, height: 160, category: 'pen' },
    { file: 'pen-cow-idle.png', type: 'png', width: 256, height: 160, category: 'pen' },
    { file: 'pen-cow-ready.png', type: 'png', width: 256, height: 160, category: 'pen' },
    { file: 'pen-bee-idle.png', type: 'png', width: 256, height: 160, category: 'pen' },
    { file: 'pen-bee-ready.png', type: 'png', width: 256, height: 160, category: 'pen' },
    { file: 'pen-duck-idle.png', type: 'png', width: 256, height: 160, category: 'pen' },
    { file: 'pen-duck-ready.png', type: 'png', width: 256, height: 160, category: 'pen' },

    // 4 Workshop Sprites (192x192 PNG)
    { file: 'workshop-feed-mill.png', type: 'png', width: 192, height: 192, category: 'workshop' },
    { file: 'workshop-dairy.png', type: 'png', width: 192, height: 192, category: 'workshop' },
    { file: 'workshop-bakery.png', type: 'png', width: 192, height: 192, category: 'workshop' },
    { file: 'workshop-juice-press.png', type: 'png', width: 192, height: 192, category: 'workshop' },

    // 21 Animal, Feed & Crafted Product Icons (128x128 PNG)
    { file: 'prod-egg.png', type: 'png', width: 128, height: 128, category: 'product' },
    { file: 'prod-milk.png', type: 'png', width: 128, height: 128, category: 'product' },
    { file: 'prod-honey.png', type: 'png', width: 128, height: 128, category: 'product' },
    { file: 'prod-golden-egg.png', type: 'png', width: 128, height: 128, category: 'product' },
    { file: 'feed-chicken.png', type: 'png', width: 128, height: 128, category: 'feed' },
    { file: 'feed-cow.png', type: 'png', width: 128, height: 128, category: 'feed' },
    { file: 'feed-bee.png', type: 'png', width: 128, height: 128, category: 'feed' },
    { file: 'feed-duck.png', type: 'png', width: 128, height: 128, category: 'feed' },
    { file: 'prod-butter.png', type: 'png', width: 128, height: 128, category: 'product' },
    { file: 'prod-cheese.png', type: 'png', width: 128, height: 128, category: 'product' },
    { file: 'prod-berry-yogurt.png', type: 'png', width: 128, height: 128, category: 'product' },
    { file: 'prod-country-bread.png', type: 'png', width: 128, height: 128, category: 'product' },
    { file: 'prod-honey-muffin.png', type: 'png', width: 128, height: 128, category: 'product' },
    { file: 'prod-strawberry-cake.png', type: 'png', width: 128, height: 128, category: 'product' },
    { file: 'prod-golden-custard-pie.png', type: 'png', width: 128, height: 128, category: 'product' },
    { file: 'prod-carrot-juice.png', type: 'png', width: 128, height: 128, category: 'product' },
    { file: 'prod-tomato-sauce.png', type: 'png', width: 128, height: 128, category: 'product' },
    { file: 'prod-berry-jam.png', type: 'png', width: 128, height: 128, category: 'product' },
    { file: 'prod-honey-lemonade.png', type: 'png', width: 128, height: 128, category: 'product' },
    { file: 'prod-blueberry-smoothie.png', type: 'png', width: 128, height: 128, category: 'product' },
    { file: 'prod-starfruit-elixir.png', type: 'png', width: 128, height: 128, category: 'product' },

    // 13 Scenic Decor Props (192x192 PNG)
    { file: 'decor-scarecrow.png', type: 'png', width: 192, height: 192, category: 'decor' },
    { file: 'decor-mailbox.png', type: 'png', width: 192, height: 192, category: 'decor' },
    { file: 'decor-wishing-well.png', type: 'png', width: 192, height: 192, category: 'decor' },
    { file: 'decor-sunflower-arch.png', type: 'png', width: 192, height: 192, category: 'decor' },
    { file: 'decor-picnic-bench.png', type: 'png', width: 192, height: 192, category: 'decor' },
    { file: 'decor-windmill.png', type: 'png', width: 192, height: 192, category: 'decor' },
    { file: 'decor-koi-lantern.png', type: 'png', width: 192, height: 192, category: 'decor' },
    { file: 'decor-poppy-bed.png', type: 'png', width: 192, height: 192, category: 'decor' },
    { file: 'decor-weathervane.png', type: 'png', width: 192, height: 192, category: 'decor' },
    { file: 'decor-conservatory.png', type: 'png', width: 192, height: 192, category: 'decor' },
    { file: 'decor-treehouse.png', type: 'png', width: 192, height: 192, category: 'decor' },
    { file: 'decor-gazebo.png', type: 'png', width: 192, height: 192, category: 'decor' },
    { file: 'decor-golden-tractor.png', type: 'png', width: 192, height: 192, category: 'decor' },

    // 3 NPC Portraits & Hero Emblem (256x256 PNG)
    { file: 'npc-rosa.png', type: 'png', width: 256, height: 256, category: 'portrait' },
    { file: 'npc-leo.png', type: 'png', width: 256, height: 256, category: 'portrait' },
    { file: 'farm-hero.png', type: 'png', width: 256, height: 256, category: 'portrait' },

    // 20 Half-Body Room Host Expression Busts (320x384 RGBA PNG, FEN-144 / FEN-151)
    { file: 'npc-rosa-neutral.png', type: 'png', width: 320, height: 384, category: 'npc-bust' },
    { file: 'npc-rosa-happy.png', type: 'png', width: 320, height: 384, category: 'npc-bust' },
    { file: 'npc-rosa-excited.png', type: 'png', width: 320, height: 384, category: 'npc-bust' },
    { file: 'npc-rosa-thinking.png', type: 'png', width: 320, height: 384, category: 'npc-bust' },
    { file: 'npc-leo-neutral.png', type: 'png', width: 320, height: 384, category: 'npc-bust' },
    { file: 'npc-leo-happy.png', type: 'png', width: 320, height: 384, category: 'npc-bust' },
    { file: 'npc-leo-excited.png', type: 'png', width: 320, height: 384, category: 'npc-bust' },
    { file: 'npc-leo-thinking.png', type: 'png', width: 320, height: 384, category: 'npc-bust' },
    { file: 'npc-gus-neutral.png', type: 'png', width: 320, height: 384, category: 'npc-bust' },
    { file: 'npc-gus-happy.png', type: 'png', width: 320, height: 384, category: 'npc-bust' },
    { file: 'npc-gus-excited.png', type: 'png', width: 320, height: 384, category: 'npc-bust' },
    { file: 'npc-gus-thinking.png', type: 'png', width: 320, height: 384, category: 'npc-bust' },
    { file: 'npc-mei-neutral.png', type: 'png', width: 320, height: 384, category: 'npc-bust' },
    { file: 'npc-mei-happy.png', type: 'png', width: 320, height: 384, category: 'npc-bust' },
    { file: 'npc-mei-excited.png', type: 'png', width: 320, height: 384, category: 'npc-bust' },
    { file: 'npc-mei-thinking.png', type: 'png', width: 320, height: 384, category: 'npc-bust' },
    { file: 'npc-nia-neutral.png', type: 'png', width: 320, height: 384, category: 'npc-bust' },
    { file: 'npc-nia-happy.png', type: 'png', width: 320, height: 384, category: 'npc-bust' },
    { file: 'npc-nia-excited.png', type: 'png', width: 320, height: 384, category: 'npc-bust' },
    { file: 'npc-nia-thinking.png', type: 'png', width: 320, height: 384, category: 'npc-bust' },

    // 9 UI & FX Icons (128x128 PNG)
    { file: 'icon-coin.png', type: 'png', width: 128, height: 128, category: 'ui' },
    { file: 'icon-fertilizer.png', type: 'png', width: 128, height: 128, category: 'ui' },
    { file: 'icon-water-can.png', type: 'png', width: 128, height: 128, category: 'ui' },
    { file: 'icon-hoe.png', type: 'png', width: 128, height: 128, category: 'ui' },
    { file: 'icon-sickle.png', type: 'png', width: 128, height: 128, category: 'ui' },
    { file: 'icon-crow.png', type: 'png', width: 128, height: 128, category: 'ui' },
    { file: 'icon-garden-bug.png', type: 'png', width: 128, height: 128, category: 'ui' },
    { file: 'icon-wild-weed.png', type: 'png', width: 128, height: 128, category: 'ui' },
    { file: 'fx-water-drop.png', type: 'png', width: 128, height: 128, category: 'ui' },

    // 3 Living Ranch Exterior Landmark Sprites (192x192 PNG, ADR 0008 / ADR 0012)
    { file: 'building-storage-barn.png', type: 'png', width: 192, height: 192, category: 'building' },
    { file: 'building-order-board.png', type: 'png', width: 192, height: 192, category: 'building' },
    { file: 'building-farm-shop.png', type: 'png', width: 192, height: 192, category: 'building' },

    // 6 Compressed Backdrops (1280x720 JPG)
    { file: 'bg-valley.jpg', type: 'jpg', width: 1280, height: 720, category: 'backdrop' },
    { file: 'bg-coast.jpg', type: 'jpg', width: 1280, height: 720, category: 'backdrop' },
    { file: 'bg-sierra.jpg', type: 'jpg', width: 1280, height: 720, category: 'backdrop' },
    { file: 'bg-starlight.jpg', type: 'jpg', width: 1280, height: 720, category: 'backdrop' },
    { file: 'bg-neighbor-rosa.jpg', type: 'jpg', width: 1280, height: 720, category: 'backdrop' },
    { file: 'bg-neighbor-leo.jpg', type: 'jpg', width: 1280, height: 720, category: 'backdrop' },

    // 10 Compressed Room View Backgrounds (1280x610 JPG, ADR 0008 / FEN-120)
    { file: 'room-pen-chicken.jpg', type: 'jpg', width: 1280, height: 610, category: 'room' },
    { file: 'room-pen-cow.jpg', type: 'jpg', width: 1280, height: 610, category: 'room' },
    { file: 'room-pen-bee.jpg', type: 'jpg', width: 1280, height: 610, category: 'room' },
    { file: 'room-pen-duck.jpg', type: 'jpg', width: 1280, height: 610, category: 'room' },
    { file: 'room-ws-feed-mill.jpg', type: 'jpg', width: 1280, height: 610, category: 'room' },
    { file: 'room-ws-dairy.jpg', type: 'jpg', width: 1280, height: 610, category: 'room' },
    { file: 'room-ws-bakery.jpg', type: 'jpg', width: 1280, height: 610, category: 'room' },
    { file: 'room-ws-juice-press.jpg', type: 'jpg', width: 1280, height: 610, category: 'room' },
    { file: 'room-storage-barn.jpg', type: 'jpg', width: 1280, height: 610, category: 'room' },
    { file: 'room-order-board.jpg', type: 'jpg', width: 1280, height: 610, category: 'room' },
    { file: 'room-farm-shop.jpg', type: 'jpg', width: 1280, height: 610, category: 'room' }
];

function paethPredictor(a, b, c) {
    const p = a + b - c;
    const pa = Math.abs(p - a);
    const pb = Math.abs(p - b);
    const pc = Math.abs(p - c);
    if (pa <= pb && pa <= pc) return a;
    if (pb <= pc) return b;
    return c;
}

function inspectPng(buf) {
    if (buf.length < 33 || !buf.subarray(0, 8).equals(PNG_SIGNATURE)) {
        return { ok: false, error: 'invalid PNG signature' };
    }
    const ihdrType = buf.subarray(12, 16).toString('ascii');
    if (ihdrType !== 'IHDR') {
        return { ok: false, error: 'missing IHDR chunk' };
    }
    const width = buf.readUInt32BE(16);
    const height = buf.readUInt32BE(20);
    const bitDepth = buf[24];
    const colorType = buf[25];
    const interlace = buf[28];

    if (colorType !== 6) {
        return { ok: false, error: `expected RGBA colorType 6, got ${colorType}` };
    }
    if (bitDepth !== 8) {
        return { ok: false, error: `expected 8-bit depth, got ${bitDepth}` };
    }
    if (interlace !== 0) {
        return { ok: false, error: 'interlaced PNG not supported for sprite hygiene check' };
    }

    const idatChunks = [];
    let offset = 8;
    while (offset + 8 <= buf.length) {
        const len = buf.readUInt32BE(offset);
        const type = buf.subarray(offset + 4, offset + 8).toString('ascii');
        const dataStart = offset + 8;
        const dataEnd = dataStart + len;
        if (dataEnd > buf.length) break;
        if (type === 'IDAT') {
            idatChunks.push(buf.subarray(dataStart, dataEnd));
        } else if (type === 'IEND') {
            break;
        }
        offset = dataEnd + 4;
    }

    if (idatChunks.length === 0) {
        return { ok: false, error: 'missing IDAT chunks' };
    }

    let raw;
    try {
        raw = zlib.inflateSync(Buffer.concat(idatChunks));
    } catch (err) {
        return { ok: false, error: `IDAT inflate failed: ${err.message}` };
    }

    const bpp = 4;
    const stride = width * bpp;
    const expectedLen = (stride + 1) * height;
    if (raw.length < expectedLen) {
        return { ok: false, error: `truncated pixel data (${raw.length} < ${expectedLen})` };
    }

    let transparentPixels = 0;
    let opaquePixels = 0;
    const prevRow = Buffer.alloc(stride);
    const curRow = Buffer.alloc(stride);

    for (let y = 0; y < height; y++) {
        const rowStart = y * (stride + 1);
        const filter = raw[rowStart];
        for (let i = 0; i < stride; i++) {
            const x = raw[rowStart + 1 + i];
            const a = i >= bpp ? curRow[i - bpp] : 0;
            const b = prevRow[i];
            const c = i >= bpp ? prevRow[i - bpp] : 0;
            let val;
            if (filter === 0) val = x;
            else if (filter === 1) val = (x + a) & 0xff;
            else if (filter === 2) val = (x + b) & 0xff;
            else if (filter === 3) val = (x + ((a + b) >> 1)) & 0xff;
            else if (filter === 4) val = (x + paethPredictor(a, b, c)) & 0xff;
            else return { ok: false, error: `unknown PNG filter ${filter}` };
            curRow[i] = val;
        }
        for (let x = 0; x < width; x++) {
            const alpha = curRow[x * 4 + 3];
            if (alpha < 16) transparentPixels++;
            else if (alpha > 200) opaquePixels++;
        }
        curRow.copy(prevRow);
    }

    return { ok: true, width, height, colorType, transparentPixels, opaquePixels };
}

function inspectJpg(buf) {
    if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) {
        return { ok: false, error: 'invalid JPEG SOI marker' };
    }
    if (buf[buf.length - 2] !== 0xff || buf[buf.length - 1] !== 0xd9) {
        return { ok: false, error: 'missing JPEG EOI marker' };
    }
    let offset = 2;
    while (offset + 4 < buf.length) {
        if (buf[offset] !== 0xff) {
            offset++;
            continue;
        }
        while (offset < buf.length && buf[offset] === 0xff) offset++;
        if (offset >= buf.length) break;
        const marker = buf[offset++];
        if (marker === 0xd9 || marker === 0xda) break;
        if (offset + 2 > buf.length) break;
        const segLen = buf.readUInt16BE(offset);
        if ((marker >= 0xc0 && marker <= 0xc3) || (marker >= 0xc5 && marker <= 0xc7) || (marker >= 0xc9 && marker <= 0xcb) || (marker >= 0xcd && marker <= 0xcf)) {
            if (offset + 7 <= buf.length) {
                const height = buf.readUInt16BE(offset + 3);
                const width = buf.readUInt16BE(offset + 5);
                return { ok: true, width, height };
            }
        }
        offset += segLen;
    }
    return { ok: false, error: 'could not locate JPEG SOF dimensions' };
}

function runValidation() {
    const errors = [];
    let totalBytes = 0;
    let pngCount = 0;
    let jpgCount = 0;
    let maxPngBytes = 0;
    let maxJpgBytes = 0;

    if (!fs.existsSync(farmAssetsDir)) {
        errors.push(`Missing directory: ${path.relative(rootDir, farmAssetsDir)}`);
    }

    for (const entry of MANIFEST) {
        const fullPath = path.join(farmAssetsDir, entry.file);
        if (!fs.existsSync(fullPath)) {
            errors.push(`Missing asset: assets/farm/${entry.file}`);
            continue;
        }
        const buf = fs.readFileSync(fullPath);
        const bytes = buf.length;
        totalBytes += bytes;

        if (bytes === 0) {
            errors.push(`Empty file: assets/farm/${entry.file}`);
            continue;
        }

        if (entry.type === 'png') {
            pngCount++;
            if (bytes > maxPngBytes) maxPngBytes = bytes;
            if (bytes > MAX_PNG_BYTES) {
                errors.push(`PNG size exceeded (${(bytes / 1024).toFixed(1)} KB > 150 KB): assets/farm/${entry.file}`);
            }
            const info = inspectPng(buf);
            if (!info.ok) {
                errors.push(`Invalid PNG (${info.error}): assets/farm/${entry.file}`);
                continue;
            }
            if (info.width !== entry.width || info.height !== entry.height) {
                errors.push(`PNG dimensions mismatch (${info.width}x${info.height} != ${entry.width}x${entry.height}): assets/farm/${entry.file}`);
            }
            if (info.transparentPixels === 0) {
                errors.push(`PNG has zero transparent pixels (PLAT-9 alpha hygiene): assets/farm/${entry.file}`);
            }
            if (info.opaquePixels === 0) {
                errors.push(`PNG is completely transparent/blank: assets/farm/${entry.file}`);
            }
        } else if (entry.type === 'jpg') {
            jpgCount++;
            if (bytes > maxJpgBytes) maxJpgBytes = bytes;
            if (bytes > MAX_JPG_BYTES) {
                errors.push(`JPG size exceeded (${(bytes / 1024).toFixed(1)} KB > 400 KB): assets/farm/${entry.file}`);
            }
            const info = inspectJpg(buf);
            if (!info.ok) {
                errors.push(`Invalid JPG (${info.error}): assets/farm/${entry.file}`);
                continue;
            }
            if (info.width !== entry.width || info.height !== entry.height) {
                errors.push(`JPG dimensions mismatch (${info.width}x${info.height} != ${entry.width}x${entry.height}): assets/farm/${entry.file}`);
            }
        }
    }

    // Also include any extra files in assets/farm/ toward total bundle budget
    if (fs.existsSync(farmAssetsDir)) {
        const manifestSet = new Set(MANIFEST.map((m) => m.file));
        for (const name of fs.readdirSync(farmAssetsDir)) {
            const p = path.join(farmAssetsDir, name);
            if (fs.statSync(p).isFile() && !manifestSet.has(name)) {
                totalBytes += fs.statSync(p).size;
            }
        }
    }

    if (totalBytes > MAX_TOTAL_BYTES) {
        errors.push(`Total bundle size exceeded (${(totalBytes / (1024 * 1024)).toFixed(2)} MB > ${(MAX_TOTAL_BYTES / (1024 * 1024)).toFixed(2)} MB)`);
    }

    return {
        ok: errors.length === 0,
        errors,
        summary: {
            manifestCount: MANIFEST.length,
            pngCount,
            jpgCount,
            maxPngKb: Number((maxPngBytes / 1024).toFixed(1)),
            maxJpgKb: Number((maxJpgBytes / 1024).toFixed(1)),
            totalMb: Number((totalBytes / (1024 * 1024)).toFixed(2)),
            totalBytes
        }
    };
}

if (require.main === module) {
    const result = runValidation();
    if (!result.ok) {
        console.error(`validate-farm-assets FAILED (${result.errors.length} issue${result.errors.length === 1 ? '' : 's'}):`);
        for (const err of result.errors.slice(0, 30)) {
            console.error('  -', err);
        }
        if (result.errors.length > 30) {
            console.error(`  ... and ${result.errors.length - 30} more`);
        }
        process.exit(1);
    }
    const s = result.summary;
    console.log(
        `validate-farm-assets OK: ${s.manifestCount} assets (${s.pngCount} RGBA PNG <= ${s.maxPngKb} KB, ${s.jpgCount} JPG <= ${s.maxJpgKb} KB), total ${s.totalMb} MB / ${(MAX_TOTAL_BYTES / (1024 * 1024)).toFixed(2)} MB.`
    );
}

module.exports = { MANIFEST, runValidation, inspectPng, inspectJpg };

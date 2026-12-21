(function (global) {
    'use strict';

    const ROWS = 3;
    const COLS = 6;
    const ASSET_BASE = '../../assets/farm/';

    const SOIL_STYLES = {
        normal: { top: '#b9824e', left: '#8e5d32', right: '#744924', furrow: '#9d6a3c' },
        red:    { top: '#c46a4a', left: '#944830', right: '#783824', furrow: '#a75338' },
        black:  { top: '#5d504a', left: '#413733', right: '#312926', furrow: '#4b403b' },
        gold:   { top: '#e2b548', left: '#b88b26', right: '#966f19', furrow: '#c99c33' },
        locked: { top: '#8ea38b', left: '#6d826b', right: '#576b55', furrow: '#7c917a' }
    };

    const NEIGHBOR_LAYOUTS = {
        rosa: {
            tiers: ['red', 'red', 'gold', 'red', 'normal', 'normal'],
            crops: ['strawberry', 'sunflower', 'tomato', 'strawberry', 'lettuce', 'corn'],
            decor: ['decor-sunflower-arch.png', 'decor-windmill.png', 'decor-poppy-bed.png', 'decor-gazebo.png', 'decor-wishing-well.png', 'decor-scarecrow.png'],
            chorePlots: [2, 8, 14]
        },
        leo: {
            tiers: ['black', 'gold', 'black', 'red', 'black', 'gold'],
            crops: ['pumpkin', 'golden_apple', 'corn', 'watermelon', 'wheat', 'starfruit'],
            decor: ['decor-treehouse.png', 'decor-gazebo.png', 'decor-golden-tractor.png', 'decor-weathervane.png', 'decor-windmill.png', 'decor-scarecrow.png'],
            chorePlots: [1, 7, 15]
        }
    };

    function create(opts) {
        const canvas = opts && opts.canvas;
        const CAT = opts && opts.CAT;
        const VIEWS = opts && opts.VIEWS;
        const ROUTER = opts && opts.ROUTER;
        const onPlotActivate = opts && opts.onPlotActivate;
        const onPlotHover = opts && opts.onPlotHover;
        const onLandmarkActivate = opts && opts.onLandmarkActivate;
        const onLandmarkHover = opts && opts.onLandmarkHover;
        const onNeighborChoreActivate = opts && opts.onNeighborChoreActivate;

        if (!canvas || !CAT || !VIEWS) return null;
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;

        const spriteCache = new Map();
        const bounces = new Float32Array(ROWS * COLS);
        const swayPhases = new Float32Array(ROWS * COLS);
        for (let i = 0; i < swayPhases.length; i++) {
            swayPhases[i] = (i * 0.93) % (Math.PI * 2);
        }

        const clouds = [
            { x: 0.14, y: 0.08, scale: 0.78, speed: 0.008 },
            { x: 0.56, y: 0.06, scale: 0.64, speed: 0.0055 },
            { x: 0.86, y: 0.09, scale: 0.82, speed: 0.0045 }
        ];
        const butterflies = [
            { x: 260, y: 180, vx: 22, vy: 11, phase: 0, color: '#fbbf24' },
            { x: 640, y: 220, vx: -19, vy: 13, phase: 2.1, color: '#38bdf8' },
            { x: 920, y: 170, vx: 15, vy: -12, phase: 4.0, color: '#f472b6' }
        ];

        let latestFarm = null;
        let visitState = null;
        let yardLayout = null;
        let hoveredIdx = -1;
        let hoveredHit = null;
        let focusedIdx = -1;
        let tileW = 88;
        let tileH = 44;
        let originX = 560;
        let originY = 175;
        let rafId = null;
        let paused = false;
        let destroyed = false;
        let lastTime = performance.now();

        function isRich() {
            return !(global.ArcadeFX && global.ArcadeFX.getMode() === 'performance');
        }

        function getSprite(file) {
            if (!file) return null;
            if (spriteCache.has(file)) return spriteCache.get(file);
            const img = new Image();
            img.onload = () => {
                if (!isRich()) drawOnce();
            };
            img.src = ASSET_BASE + file;
            spriteCache.set(file, img);
            return img;
        }

        function computeLayout() {
            const rect = canvas.getBoundingClientRect();
            const w = Math.max(1, rect.width);
            const h = Math.max(1, rect.height);
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            const targetW = Math.floor(w * dpr);
            const targetH = Math.floor(h * dpr);
            if (canvas.width !== targetW || canvas.height !== targetH) {
                canvas.width = targetW;
                canvas.height = targetH;
            }
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            if (ROUTER) {
                yardLayout = ROUTER.computeYardLayout(w, h, CAT);
            }

            if (visitState && visitState.neighbor) {
                const maxTileWByWidth = w / 5.2;
                const maxTileWByHeight = (h - 70) / 2.6;
                tileW = Math.max(76, Math.min(126, Math.floor(Math.min(maxTileWByWidth, maxTileWByHeight))));
                tileH = Math.round(tileW * 0.5);
                originX = w * 0.5 - ((COLS - ROWS) * tileW) / 4;
                const gridHeight = (ROWS + COLS - 2) * (tileH / 2) + tileH;
                originY = Math.max(tileH * 1.3, (h - gridHeight) * 0.52 + tileH * 0.65);
            } else {
                // Living Ranch: center 3x6 plots prominently in the open central meadow
                const maxTileWByWidth = (w * 0.58) / 4.55;
                const maxTileWByHeight = (h * 0.58) / 2.2;
                tileW = Math.max(70, Math.min(112, Math.floor(Math.min(maxTileWByWidth, maxTileWByHeight))));
                tileH = Math.round(tileW * 0.5);
                originX = w * 0.51 - ((COLS - ROWS) * tileW) / 4;
                const gridHeight = (ROWS + COLS - 2) * (tileH / 2) + tileH;
                originY = Math.max(h * 0.40, (h - gridHeight) * 0.56 + tileH * 0.68);
            }
        }

        function gridToLocal(r, c) {
            return {
                x: originX + (c - r) * (tileW / 2),
                y: originY + (c + r) * (tileH / 2)
            };
        }

        function localToIndex(sx, sy) {
            const dx = sx - originX;
            const dy = sy - originY;
            const c = (dx / (tileW / 2) + dy / (tileH / 2)) / 2;
            const r = (dy / (tileH / 2) - dx / (tileW / 2)) / 2;
            const ri = Math.floor(r + 0.5);
            const ci = Math.floor(c + 0.5);
            if (ri >= 0 && ri < ROWS && ci >= 0 && ci < COLS) {
                return ri * COLS + ci;
            }
            return -1;
        }

        function getPlotScreenPoint(idx) {
            const rect = canvas.getBoundingClientRect();
            const safeIdx = Math.max(0, Math.min(ROWS * COLS - 1, idx));
            const r = Math.floor(safeIdx / COLS);
            const c = safeIdx % COLS;
            const pt = gridToLocal(r, c);
            return {
                x: rect.left + pt.x,
                y: rect.top + pt.y - 10
            };
        }

        function getLandmarkScreenPoint(kind, targetId) {
            const rect = canvas.getBoundingClientRect();
            if (!yardLayout) return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
            const lm = yardLayout.landmarks.find((l) => l.kind === kind && l.targetId === targetId);
            if (!lm) return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
            return { x: rect.left + lm.cx, y: rect.top + lm.cy };
        }

        function drawIsoTile(cx, cy, style, isHovered, isFocused, now, tier, unlocked) {
            const hw = tileW / 2 - 2;
            const hh = tileH / 2 - 1;
            const depth = Math.max(7, Math.round(tileH * 0.2));

            ctx.beginPath();
            ctx.moveTo(cx - hw, cy);
            ctx.lineTo(cx, cy + hh);
            ctx.lineTo(cx, cy + hh + depth);
            ctx.lineTo(cx - hw, cy + depth);
            ctx.closePath();
            ctx.fillStyle = style.left;
            ctx.fill();

            ctx.beginPath();
            ctx.moveTo(cx + hw, cy);
            ctx.lineTo(cx, cy + hh);
            ctx.lineTo(cx, cy + hh + depth);
            ctx.lineTo(cx + hw, cy + depth);
            ctx.closePath();
            ctx.fillStyle = style.right;
            ctx.fill();

            ctx.beginPath();
            ctx.moveTo(cx, cy - hh);
            ctx.lineTo(cx + hw, cy);
            ctx.lineTo(cx, cy + hh);
            ctx.lineTo(cx - hw, cy);
            ctx.closePath();
            ctx.fillStyle = style.top;
            ctx.fill();

            if (unlocked) {
                ctx.strokeStyle = style.furrow;
                ctx.lineWidth = 1.25;
                for (let f = -1; f <= 1; f++) {
                    const offset = f * 0.3;
                    ctx.beginPath();
                    ctx.moveTo(cx - hw * 0.52 + offset * hw * 0.38, cy - hh * 0.14 + offset * hh * 0.62);
                    ctx.lineTo(cx + hw * 0.14 + offset * hw * 0.38, cy - hh * 0.48 + offset * hh * 0.62);
                    ctx.stroke();
                }
            }

            if (unlocked && tier === 'gold' && isRich()) {
                const alpha = 0.28 + 0.26 * Math.sin(now * 0.005 + cx * 0.05);
                ctx.fillStyle = `rgba(254, 249, 195, ${alpha.toFixed(2)})`;
                ctx.beginPath();
                ctx.arc(cx + Math.sin(now * 0.002 + cy) * 12, cy - 2, 3, 0, Math.PI * 2);
                ctx.fill();
            }

            if (isHovered || isFocused) {
                ctx.beginPath();
                ctx.moveTo(cx, cy - hh);
                ctx.lineTo(cx + hw, cy);
                ctx.lineTo(cx, cy + hh);
                ctx.lineTo(cx - hw, cy);
                ctx.closePath();
                ctx.fillStyle = isHovered ? 'rgba(255, 255, 255, 0.24)' : 'rgba(255, 255, 255, 0.14)';
                ctx.fill();
                ctx.strokeStyle = isFocused ? '#0284c7' : '#fef08a';
                ctx.lineWidth = 2.4;
                ctx.stroke();
            }
        }

        function drawCloud(x, y, scale) {
            ctx.save();
            ctx.translate(x, y);
            ctx.scale(scale, scale);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.44)';
            ctx.beginPath();
            ctx.arc(0, 0, 20, 0, Math.PI * 2);
            ctx.arc(22, -5, 24, 0, Math.PI * 2);
            ctx.arc(46, 0, 18, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        function drawMeadowBase() {
            const padX = tileW * 0.56;
            const padY = tileH * 0.56;
            const top = gridToLocal(0, 0);
            const right = gridToLocal(0, COLS - 1);
            const bottom = gridToLocal(ROWS - 1, COLS - 1);
            const left = gridToLocal(ROWS - 1, 0);
            const hw = tileW / 2;
            const hh = tileH / 2;

            const pTop = { x: top.x, y: top.y - hh - padY * 0.42 };
            const pRight = { x: right.x + hw + padX * 0.52, y: right.y + 4 };
            const pBottom = { x: bottom.x, y: bottom.y + hh + padY * 0.62 };
            const pLeft = { x: left.x - hw - padX * 0.52, y: left.y + 4 };

            ctx.save();
            ctx.beginPath();
            ctx.moveTo(pTop.x, pTop.y + 9);
            ctx.lineTo(pRight.x, pRight.y + 9);
            ctx.lineTo(pBottom.x, pBottom.y + 11);
            ctx.lineTo(pLeft.x, pLeft.y + 9);
            ctx.closePath();
            ctx.fillStyle = 'rgba(28, 54, 34, 0.20)';
            ctx.fill();

            ctx.beginPath();
            ctx.moveTo(pTop.x, pTop.y);
            ctx.lineTo(pRight.x, pRight.y);
            ctx.lineTo(pBottom.x, pBottom.y);
            ctx.lineTo(pLeft.x, pLeft.y);
            ctx.closePath();
            ctx.fillStyle = 'rgba(134, 184, 108, 0.52)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(92, 145, 70, 0.58)';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.restore();
        }

        function drawNameplate(cx, bottomY, title, subtext, isHovered, isLocked) {
            ctx.save();
            ctx.font = '700 11px Fredoka, system-ui, sans-serif';
            const titleW = ctx.measureText(title).width;
            ctx.font = '600 10px Nunito, system-ui, sans-serif';
            const subW = subtext ? ctx.measureText(subtext).width : 0;
            const pillW = Math.max(titleW, subW) + 18;
            const pillH = subtext ? 30 : 20;
            const px = cx - pillW / 2;
            const py = bottomY - pillH + 6;

            ctx.fillStyle = isHovered
                ? 'rgba(254, 249, 195, 0.96)'
                : (isLocked ? 'rgba(69, 43, 21, 0.88)' : 'rgba(255, 250, 238, 0.92)');
            ctx.strokeStyle = isHovered ? '#d97706' : (isLocked ? '#b45309' : 'rgba(120, 72, 28, 0.45)');
            ctx.lineWidth = isHovered ? 2 : 1.4;
            ctx.beginPath();
            ctx.roundRect(px, py, pillW, pillH, 9);
            ctx.fill();
            ctx.stroke();

            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.font = '700 11px Fredoka, system-ui, sans-serif';
            ctx.fillStyle = isLocked && !isHovered ? '#fef3c7' : '#4a260c';
            ctx.fillText(title, cx, subtext ? py + 10 : py + pillH / 2 + 0.5);

            if (subtext) {
                ctx.font = '700 9.5px Nunito, system-ui, sans-serif';
                ctx.fillStyle = isLocked && !isHovered ? '#fde68a' : '#15803d';
                ctx.fillText(subtext, cx, py + 22);
            }
            ctx.restore();
        }

        function drawReadyBubble(bubble, count, iconFile, ranchBellUnlocked, isHovered, now, rich) {
            if (!bubble || count <= 0) return;
            const pulse = rich ? Math.sin(now * 0.006 + bubble.x * 0.02) * 2.5 : 0;
            const bx = bubble.x;
            const by = bubble.y + pulse;
            const r = bubble.r;

            ctx.save();
            // Outer glow ring when Ranch Bell 1-tap collection is active
            if (ranchBellUnlocked) {
                ctx.strokeStyle = isHovered ? '#facc15' : 'rgba(250, 204, 21, 0.72)';
                ctx.lineWidth = isHovered ? 4 : 3;
                ctx.beginPath();
                ctx.arc(bx, by, r + 4, 0, Math.PI * 2);
                ctx.stroke();
            }

            ctx.fillStyle = ranchBellUnlocked ? '#fef9c3' : '#fffbeb';
            ctx.strokeStyle = isHovered ? '#ea580c' : '#d97706';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.arc(bx, by, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            const iconImg = iconFile ? getSprite(iconFile) : null;
            if (iconImg && iconImg.complete && iconImg.naturalWidth > 0) {
                ctx.drawImage(iconImg, bx - 12, by - 12, 24, 24);
            } else {
                ctx.font = '700 13px Fredoka, sans-serif';
                ctx.fillStyle = '#92400e';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('!', bx, by + 1);
            }

            // Count pill in corner
            const badgeText = `×${count}`;
            ctx.font = '700 10px Fredoka, sans-serif';
            const bw = Math.max(18, ctx.measureText(badgeText).width + 8);
            ctx.fillStyle = '#16a34a';
            ctx.beginPath();
            ctx.roundRect(bx + r * 0.3, by - r - 4, bw, 15, 7);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(badgeText, bx + r * 0.3 + bw / 2, by - r + 3.5);
            ctx.restore();
        }

        function drawConstructionLot(lm, label, costText, isHovered, previewSpriteFile) {
            ctx.save();
            // Soft grassy/dirt oval paddock ground
            const rx = lm.w * 0.44;
            const ry = lm.h * 0.24;
            const cy = lm.y + lm.h * 0.62;

            ctx.fillStyle = isHovered ? 'rgba(196, 152, 98, 0.72)' : 'rgba(155, 118, 74, 0.58)';
            ctx.strokeStyle = isHovered ? '#fef08a' : '#854d0e';
            ctx.lineWidth = isHovered ? 2.6 : 2;
            ctx.beginPath();
            ctx.ellipse(lm.cx, cy, rx, ry, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Wooden fence rail posts around the oval perimeter
            ctx.strokeStyle = '#925420';
            ctx.lineWidth = 2.4;
            ctx.setLineDash([7, 5]);
            ctx.beginPath();
            ctx.ellipse(lm.cx, cy - 4, rx * 0.94, ry * 0.88, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);

            // Subtle ghost preview of the animal habitat sprite so students see what unlocks here
            const img = previewSpriteFile ? getSprite(previewSpriteFile) : null;
            if (img && img.complete && img.naturalWidth > 0) {
                ctx.globalAlpha = isHovered ? 0.62 : 0.44;
                const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
                let drawH = lm.h * 0.74;
                let drawW = drawH * aspect;
                if (drawW > lm.w * 0.9) {
                    drawW = lm.w * 0.9;
                    drawH = drawW / aspect;
                }
                ctx.drawImage(img, lm.cx - drawW / 2, cy - drawH * 0.72, drawW, drawH);
                ctx.globalAlpha = 1;
            }

            // Small badge icon
            ctx.fillStyle = 'rgba(69, 43, 21, 0.88)';
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(lm.cx, cy - 8, 13, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.font = '700 13px Fredoka, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = '#fef3c7';
            ctx.fillText('🔨', lm.cx, cy - 7.5);

            drawNameplate(lm.cx, lm.y + lm.h - 2, label, costText, isHovered, true);
            ctx.restore();
        }

        function drawHomesteadLandmarks(now, rich) {
            if (!yardLayout || !latestFarm) return;
            const nowMs = Date.now();
            const ranchBellUnlocked = Boolean(latestFarm.tools && latestFarm.tools.ranchBell);

            // 1. Perimeter Scenic Decor Spots (8 clickable world spots)
            const decorSlots = (latestFarm.decor && Array.isArray(latestFarm.decor.slots))
                ? latestFarm.decor.slots
                : [];
            for (let i = 0; i < yardLayout.decorSpots.length; i++) {
                const sp = yardLayout.decorSpots[i];
                const decorId = decorSlots[i];
                const item = decorId && CAT.DECOR_MAP ? CAT.DECOR_MAP[decorId] : null;
                const isHov = hoveredHit && hoveredHit.kind === 'decor' && hoveredHit.slotIdx === i;

                ctx.save();
                if (item && item.sprite) {
                    const img = getSprite(item.sprite);
                    const propSize = Math.max(46, Math.min(64, sp.r * 2.35));
                    const bob = rich ? Math.sin(now * 0.0022 + i * 1.1) * 1.4 : 0;

                    ctx.fillStyle = isHov ? 'rgba(254, 240, 138, 0.38)' : 'rgba(30, 20, 10, 0.16)';
                    ctx.beginPath();
                    ctx.ellipse(sp.x, sp.y + propSize * 0.22, propSize * 0.38, propSize * 0.14, 0, 0, Math.PI * 2);
                    ctx.fill();

                    if (img && img.complete && img.naturalWidth > 0) {
                        ctx.drawImage(img, sp.x - propSize / 2, sp.y - propSize * 0.72 - bob, propSize, propSize);
                    }
                    if (isHov) {
                        ctx.strokeStyle = '#fef08a';
                        ctx.lineWidth = 2.2;
                        ctx.beginPath();
                        ctx.arc(sp.x, sp.y, sp.r + 3, 0, Math.PI * 2);
                        ctx.stroke();
                    }
                } else {
                    ctx.fillStyle = isHov ? 'rgba(254, 249, 195, 0.72)' : 'rgba(255, 252, 240, 0.32)';
                    ctx.strokeStyle = isHov ? '#d97706' : 'rgba(255, 255, 255, 0.62)';
                    ctx.lineWidth = isHov ? 2.2 : 1.5;
                    ctx.setLineDash([4, 4]);
                    ctx.beginPath();
                    ctx.arc(sp.x, sp.y, sp.r * 0.72, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.stroke();
                    ctx.setLineDash([]);

                    ctx.font = '700 15px Fredoka, sans-serif';
                    ctx.fillStyle = isHov ? '#92400e' : 'rgba(88, 50, 20, 0.75)';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText('+', sp.x, sp.y + 0.5);
                }
                ctx.restore();
            }

            // 2. 10 Homestead Landmarks (Storage Barn, Order Board, 4 Animal Pens, 4 Workshops)
            for (let i = 0; i < yardLayout.landmarks.length; i++) {
                const lm = yardLayout.landmarks[i];
                const isHov = hoveredHit && hoveredHit.landmark && hoveredHit.landmark.id === lm.id;
                const isBubbleHov = isHov && hoveredHit.isReadyBubble;
                const readyCount = ROUTER ? ROUTER.getLandmarkReadyCount(lm, latestFarm, nowMs) : 0;

                if (lm.kind === 'barn') {
                    const spriteFile = (CAT.LANDMARK_SPRITES && CAT.LANDMARK_SPRITES.storage_barn) || 'building-storage-barn.png';
                    const img = getSprite(spriteFile);
                    const totalItems = Object.values(latestFarm.barn || {}).reduce((s, n) => s + (Number(n) || 0), 0);
                    drawBuildingLandmark(lm, img, 'Storage Barn', `${totalItems} items`, isHov, false);
                } else if (lm.kind === 'orders') {
                    const spriteFile = (CAT.LANDMARK_SPRITES && CAT.LANDMARK_SPRITES.order_board) || 'building-order-board.png';
                    const img = getSprite(spriteFile);
                    const sub = readyCount > 0 ? `${readyCount} Ready!` : 'Deliveries';
                    drawBuildingLandmark(lm, img, 'Order Board', sub, isHov, false);
                    if (readyCount > 0) {
                        drawReadyBubble(lm.readyBubble, readyCount, 'icon-coin.png', false, isBubbleHov, now, rich);
                    }
                } else if (lm.kind === 'animal') {
                    const spec = CAT.ANIMAL_MAP[lm.targetId];
                    const pen = latestFarm.animals && latestFarm.animals[lm.targetId];
                    if (!spec) continue;
                    if (!pen || !pen.unlocked) {
                        const costText = `Lv ${spec.unlockLv} · ${spec.starCost > 0 ? `${spec.starCost} ⭐` : `${spec.coinCost} 🪙`}`;
                        drawConstructionLot(lm, spec.name, costText, isHov, spec.idleSprite);
                    } else {
                        const sprite = readyCount > 0 ? spec.readySprite : spec.idleSprite;
                        const img = getSprite(sprite);
                        let sub = `${pen.count}/${spec.maxCount} · Idle`;
                        if (readyCount > 0) sub = `Ready ×${readyCount}`;
                        else if (pen.readyAt > nowMs) sub = VIEWS.formatDuration(pen.readyAt - nowMs);
                        drawBuildingLandmark(lm, img, spec.name, sub, isHov, false);
                        if (readyCount > 0) {
                            drawReadyBubble(lm.readyBubble, readyCount, spec.productSprite, ranchBellUnlocked, isBubbleHov, now, rich);
                        }
                    }
                } else if (lm.kind === 'workshop') {
                    const spec = CAT.WORKSHOP_MAP[lm.targetId];
                    const ws = latestFarm.workshops && latestFarm.workshops[lm.targetId];
                    if (!spec) continue;
                    const img = getSprite(spec.sprite);
                    if (!ws || !ws.unlocked) {
                        const costText = `Lv ${spec.unlockLv} · ${spec.coinCost} 🪙`;
                        drawBuildingLandmark(lm, img, spec.name, costText, isHov, true);
                    } else {
                        let sub = 'Open';
                        if (readyCount > 0) sub = `Ready ×${readyCount}`;
                        else if (ws.queue && ws.queue.length > 0) sub = VIEWS.formatDuration(Math.max(0, ws.queue[0].readyAt - nowMs));
                        drawBuildingLandmark(lm, img, spec.name, sub, isHov, false);
                        if (readyCount > 0) {
                            const firstTray = ws.readyTray && ws.readyTray[0];
                            const rec = firstTray && CAT.RECIPE_MAP ? CAT.RECIPE_MAP[firstTray.recipeId] : null;
                            drawReadyBubble(lm.readyBubble, readyCount, rec ? rec.sprite : spec.sprite, ranchBellUnlocked, isBubbleHov, now, rich);
                        }
                    }
                }
            }
        }

        function drawBuildingLandmark(lm, img, title, subtext, isHovered, isLocked) {
            ctx.save();
            // Ground contact shadow
            ctx.fillStyle = isHovered ? 'rgba(254, 240, 138, 0.32)' : 'rgba(28, 38, 22, 0.24)';
            ctx.beginPath();
            ctx.ellipse(lm.cx, lm.y + lm.h * 0.78, lm.w * 0.42, lm.h * 0.14, 0, 0, Math.PI * 2);
            ctx.fill();

            if (isHovered) {
                ctx.strokeStyle = '#fef08a';
                ctx.lineWidth = 2.6;
                ctx.beginPath();
                ctx.ellipse(lm.cx, lm.y + lm.h * 0.78, lm.w * 0.44, lm.h * 0.16, 0, 0, Math.PI * 2);
                ctx.stroke();
            }

            if (img && img.complete && img.naturalWidth > 0) {
                if (isLocked) ctx.globalAlpha = 0.56;
                const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
                let drawH = lm.h * 0.84;
                let drawW = drawH * aspect;
                if (drawW > lm.w * 0.96) {
                    drawW = lm.w * 0.96;
                    drawH = drawW / aspect;
                }
                const lift = isHovered ? 3 : 0;
                ctx.drawImage(img, lm.cx - drawW / 2, lm.y + lm.h * 0.78 - drawH - lift, drawW, drawH);
                ctx.globalAlpha = 1;
            }

            if (isLocked) {
                ctx.font = '700 18px Fredoka, sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillStyle = '#fffbeb';
                ctx.fillText('🔒', lm.cx, lm.y + lm.h * 0.42);
            }

            drawNameplate(lm.cx, lm.y + lm.h - 2, title, subtext, isHovered, isLocked);
            ctx.restore();
        }

        function drawFrame(now, dt) {
            if (destroyed) return;
            const rect = canvas.getBoundingClientRect();
            const w = rect.width;
            const h = rect.height;
            if (w <= 1 || h <= 1) return;

            ctx.clearRect(0, 0, w, h);
            const rich = isRich();

            if (rich) {
                for (const cl of clouds) {
                    cl.x = (cl.x + cl.speed * dt) % 1.24;
                    drawCloud((cl.x - 0.12) * w, cl.y * h, cl.scale);
                }
            }

            drawMeadowBase();

            // Neighbor Farm Visit Mode (hides homestead buildings, spotlights neighbor's 3x6 plots & 3 chores)
            if (visitState && visitState.neighbor) {
                const layout = NEIGHBOR_LAYOUTS[visitState.neighbor.id] || NEIGHBOR_LAYOUTS.rosa;
                const decorAnchors = [
                    { x: originX - tileW * 1.45, y: originY + tileH * 0.45 },
                    { x: originX - tileW * 0.65, y: originY - tileH * 0.15 },
                    { x: originX + tileW * 0.25, y: originY - tileH * 0.45 },
                    { x: originX + tileW * 1.15, y: originY - tileH * 0.25 },
                    { x: originX + tileW * 2.05, y: originY + tileH * 0.20 },
                    { x: originX + tileW * 2.85, y: originY + tileH * 0.75 }
                ];
                const propSize = Math.max(46, Math.min(72, tileW * 0.68));
                for (let s = 0; s < Math.min(layout.decor.length, decorAnchors.length); s++) {
                    const img = getSprite(layout.decor[s]);
                    if (!img || !img.complete || img.naturalWidth === 0) continue;
                    const anchor = decorAnchors[s];
                    const ax = Math.max(propSize * 0.55, Math.min(w - propSize * 0.55, anchor.x));
                    const ay = Math.max(propSize + 6, Math.min(h - 10, anchor.y));
                    ctx.fillStyle = 'rgba(30, 20, 10, 0.16)';
                    ctx.beginPath();
                    ctx.ellipse(ax, ay + 2, propSize * 0.34, propSize * 0.12, 0, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.drawImage(img, ax - propSize / 2, ay - propSize, propSize, propSize);
                }

                const order = [];
                for (let r = 0; r < ROWS; r++) {
                    for (let c = 0; c < COLS; c++) {
                        order.push({ r, c, idx: r * COLS + c });
                    }
                }
                order.sort((a, b) => (a.r + a.c) - (b.r + b.c));

                for (const cell of order) {
                    const pt = gridToLocal(cell.r, cell.c);
                    const tier = layout.tiers[cell.c] || 'normal';
                    const style = SOIL_STYLES[tier] || SOIL_STYLES.normal;
                    const choreIdx = layout.chorePlots.indexOf(cell.idx);
                    const isChore = choreIdx >= 0;
                    const isDone = isChore && visitState.status && visitState.status.done[choreIdx];
                    drawIsoTile(pt.x, pt.y, style, cell.idx === hoveredIdx && isChore && !isDone, cell.idx === focusedIdx, now, tier, true);

                    if (bounces[cell.idx] > 0) bounces[cell.idx] = Math.max(0, bounces[cell.idx] - dt * 4.5);

                    const cropId = layout.crops[(cell.r * 2 + cell.c) % layout.crops.length];
                    const crop = CAT.CROP_MAP[cropId] || CAT.CROPS[0];
                    if (crop) {
                        const img = getSprite(crop.sprite);
                        const size = tileW * 0.58;
                        const anchorY = pt.y + size * 0.24;
                        const sway = rich ? Math.sin(now * 0.003 + swayPhases[cell.idx]) * 0.045 : 0;
                        const b = bounces[cell.idx];
                        ctx.fillStyle = 'rgba(30, 20, 10, 0.16)';
                        ctx.beginPath();
                        ctx.ellipse(pt.x, pt.y + tileH * 0.06, size * 0.26, size * 0.10, 0, 0, Math.PI * 2);
                        ctx.fill();
                        if (img && img.complete && img.naturalWidth > 0) {
                            ctx.save();
                            ctx.translate(pt.x, anchorY);
                            if (sway) ctx.rotate(sway);
                            ctx.scale(1 + b * 0.18, 1 - b * 0.14);
                            ctx.drawImage(img, -size / 2, -size, size, size);
                            ctx.restore();
                        }
                    }

                    if (isChore) {
                        const chore = visitState.neighbor.chores[choreIdx];
                        const pulse = rich && !isDone ? Math.sin(now * 0.006 + choreIdx) * 3 : 0;
                        const badgeY = pt.y - tileW * 0.44 + pulse;
                        ctx.save();
                        ctx.fillStyle = isDone ? '#dcfce7' : '#fef3c7';
                        ctx.strokeStyle = isDone ? '#16a34a' : '#d97706';
                        ctx.lineWidth = 2;
                        ctx.beginPath();
                        ctx.arc(pt.x, badgeY, 15, 0, Math.PI * 2);
                        ctx.fill();
                        ctx.stroke();

                        if (isDone) {
                            ctx.font = '700 15px Fredoka, sans-serif';
                            ctx.fillStyle = '#15803d';
                            ctx.textAlign = 'center';
                            ctx.textBaseline = 'middle';
                            ctx.fillText('✓', pt.x, badgeY + 1);
                        } else if (chore && chore.icon) {
                            const cImg = getSprite(chore.icon);
                            if (cImg && cImg.complete && cImg.naturalWidth > 0) {
                                ctx.drawImage(cImg, pt.x - 10, badgeY - 10, 20, 20);
                            } else {
                                ctx.font = '700 14px Fredoka, sans-serif';
                                ctx.fillStyle = '#92400e';
                                ctx.textAlign = 'center';
                                ctx.textBaseline = 'middle';
                                ctx.fillText('!', pt.x, badgeY + 1);
                            }
                        }
                        ctx.restore();
                    }
                }

                if (rich) drawButterflies(w, h, dt);
                return;
            }

            if (!latestFarm || !Array.isArray(latestFarm.plots)) return;

            // Depth-sorted 3x6 diamond plots (center of Living Ranch)
            const order = [];
            for (let r = 0; r < ROWS; r++) {
                for (let c = 0; c < COLS; c++) {
                    order.push({ r, c, idx: r * COLS + c });
                }
            }
            order.sort((a, b) => (a.r + a.c) - (b.r + b.c));

            const nowMs = Date.now();
            for (const cell of order) {
                const plot = latestFarm.plots[cell.idx];
                if (!plot) continue;
                const pt = gridToLocal(cell.r, cell.c);
                const unlocked = Boolean(plot.unlocked);
                const tier = unlocked ? (plot.soilTier || 'normal') : 'locked';
                const style = SOIL_STYLES[tier] || SOIL_STYLES.normal;

                drawIsoTile(
                    pt.x,
                    pt.y,
                    style,
                    !hoveredHit && cell.idx === hoveredIdx,
                    cell.idx === focusedIdx,
                    now,
                    tier,
                    unlocked
                );

                if (bounces[cell.idx] > 0) {
                    bounces[cell.idx] = Math.max(0, bounces[cell.idx] - dt * 4.5);
                }

                if (!unlocked) {
                    ctx.font = '700 14px Fredoka, system-ui, sans-serif';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
                    ctx.fillText('🔒', pt.x, pt.y - 2);
                    continue;
                }

                if (plot.cropId) {
                    const crop = CAT.CROP_MAP[plot.cropId];
                    if (crop) {
                        const isReady = nowMs >= plot.readyAt;
                        const isUndergroundRoot = crop.id === 'carrot' || crop.id === 'potato';
                        const spriteFile = (isReady && isUndergroundRoot)
                            ? (crop.leafySprite || 'crop-leafy-root.png')
                            : VIEWS.getCropStageSprite(plot, crop, nowMs);
                        const img = getSprite(spriteFile);
                        const isSeedStage = spriteFile === 'crop-stage-seed.png';
                        const sway = (rich && !isSeedStage)
                            ? Math.sin(now * 0.003 + swayPhases[cell.idx]) * (isReady ? 0.055 : 0.03)
                            : 0;
                        const readyPulse = (rich && isReady)
                            ? 1 + Math.sin(now * 0.0045 + swayPhases[cell.idx]) * 0.03
                            : 1;
                        const size = isReady ? tileW * 0.62 : (isSeedStage ? tileW * 0.44 : tileW * 0.50);
                        const b = bounces[cell.idx];
                        const anchorY = pt.y + (isSeedStage ? size * 0.34 : size * 0.24);

                        if (!isSeedStage) {
                            ctx.fillStyle = 'rgba(30, 20, 10, 0.16)';
                            ctx.beginPath();
                            ctx.ellipse(pt.x, pt.y + tileH * 0.06, size * 0.26, size * 0.10, 0, 0, Math.PI * 2);
                            ctx.fill();
                        }

                        if (img && img.complete && img.naturalWidth > 0) {
                            ctx.save();
                            ctx.translate(pt.x, anchorY);
                            if (sway) ctx.rotate(sway);
                            ctx.scale((1 + b * 0.18) * readyPulse, (1 - b * 0.14) * readyPulse);
                            ctx.drawImage(img, -size / 2, -size, size, size);
                            ctx.restore();
                        }

                        if (isReady && isUndergroundRoot) {
                            const peekColor = crop.id === 'carrot' ? '#f97316' : '#d6a868';
                            const peekStroke = crop.id === 'carrot' ? '#c2410c' : '#926835';
                            const my = pt.y + tileH * 0.04;
                            ctx.save();
                            ctx.fillStyle = peekColor;
                            ctx.strokeStyle = peekStroke;
                            ctx.lineWidth = 1.2;
                            for (const dx of [-6, 0, 6]) {
                                ctx.beginPath();
                                ctx.ellipse(pt.x + dx, my - 2, 4.2, 3.2, 0, Math.PI, 0);
                                ctx.fill();
                                ctx.stroke();
                            }
                            ctx.fillStyle = style.furrow;
                            ctx.beginPath();
                            ctx.ellipse(pt.x, my + 1.5, 14, 4.5, 0, 0, Math.PI * 2);
                            ctx.fill();
                            ctx.restore();
                        }

                        if (isReady) {
                            const glowY = anchorY - size * 0.92;
                            ctx.fillStyle = '#fef08a';
                            ctx.strokeStyle = '#d97706';
                            ctx.lineWidth = 1.6;
                            ctx.beginPath();
                            ctx.arc(pt.x, glowY, 4.8, 0, Math.PI * 2);
                            ctx.fill();
                            ctx.stroke();
                        } else {
                            const label = VIEWS.formatDuration(Math.max(0, plot.readyAt - nowMs));
                            ctx.font = '700 10px Fredoka, system-ui, sans-serif';
                            const tw = ctx.measureText(label).width + 10;
                            const py = pt.y + tileH * 0.28;
                            ctx.fillStyle = 'rgba(255, 250, 240, 0.88)';
                            ctx.beginPath();
                            ctx.roundRect(pt.x - tw / 2, py - 7, tw, 14, 7);
                            ctx.fill();
                            ctx.fillStyle = '#583214';
                            ctx.textAlign = 'center';
                            ctx.textBaseline = 'middle';
                            ctx.fillText(label, pt.x, py + 0.5);

                            if (plot.watered) {
                                ctx.font = '12px sans-serif';
                                ctx.fillText('💧', pt.x + tileW * 0.22, pt.y - size * 0.55);
                            }
                        }
                    }
                }
            }

            // Homestead buildings, animal pens, workshops & 8 perimeter decor spots
            drawHomesteadLandmarks(now, rich);

            if (rich) drawButterflies(w, h, dt);
        }

        function drawButterflies(w, h, dt) {
            for (const b of butterflies) {
                b.phase += dt * 10;
                b.x += b.vx * dt;
                b.y += (b.vy + Math.sin(b.phase * 0.3) * 16) * dt;
                if (b.x < 24 || b.x > w - 24) b.vx *= -1;
                if (b.y < 24 || b.y > h - 24) b.vy *= -1;
                const wing = Math.abs(Math.sin(b.phase)) * 5.5 + 1.8;
                ctx.fillStyle = b.color;
                ctx.beginPath();
                ctx.ellipse(b.x - 2.5, b.y, wing, 3, -0.3, 0, Math.PI * 2);
                ctx.ellipse(b.x + 2.5, b.y, wing, 3, 0.3, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        function drawOnce() {
            drawFrame(performance.now(), 0.016);
        }

        function loop(now) {
            rafId = null;
            if (destroyed || paused) return;
            const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
            lastTime = now;
            drawFrame(now, dt);
            if (isRich()) {
                rafId = requestAnimationFrame(loop);
            }
        }

        function ensureRunning() {
            if (destroyed || paused) return;
            if (isRich()) {
                if (rafId === null) {
                    lastTime = performance.now();
                    rafId = requestAnimationFrame(loop);
                }
            } else {
                if (rafId !== null) {
                    cancelAnimationFrame(rafId);
                    rafId = null;
                }
                drawOnce();
            }
        }

        function onMouseMove(e) {
            const rect = canvas.getBoundingClientRect();
            const sx = e.clientX - rect.left;
            const sy = e.clientY - rect.top;

            const lmHit = (!visitState && ROUTER && yardLayout)
                ? ROUTER.hitTestYard(sx, sy, yardLayout, { farm: latestFarm, nowMs: Date.now() })
                : null;
            const idx = lmHit ? -1 : localToIndex(sx, sy);

            const prevHitId = hoveredHit ? `${hoveredHit.kind}:${hoveredHit.targetId}:${hoveredHit.isReadyBubble}` : '';
            const nextHitId = lmHit ? `${lmHit.kind}:${lmHit.targetId}:${lmHit.isReadyBubble}` : '';

            if (prevHitId !== nextHitId || idx !== hoveredIdx) {
                hoveredHit = lmHit;
                hoveredIdx = idx;
                canvas.style.cursor = (lmHit || idx >= 0) ? 'pointer' : 'default';
                if (lmHit && typeof onLandmarkHover === 'function') {
                    onLandmarkHover(lmHit);
                } else if (typeof onPlotHover === 'function') {
                    onPlotHover(idx);
                }
                if (!isRich()) drawOnce();
            }
        }

        function onMouseLeave() {
            if (hoveredIdx !== -1 || hoveredHit !== null) {
                hoveredIdx = -1;
                hoveredHit = null;
                canvas.style.cursor = 'default';
                if (typeof onPlotHover === 'function') onPlotHover(-1);
                if (!isRich()) drawOnce();
            }
        }

        function onClick(e) {
            const rect = canvas.getBoundingClientRect();
            const sx = e.clientX - rect.left;
            const sy = e.clientY - rect.top;

            if (!visitState && ROUTER && yardLayout) {
                const lmHit = ROUTER.hitTestYard(sx, sy, yardLayout, { farm: latestFarm, nowMs: Date.now() });
                if (lmHit) {
                    if (typeof onLandmarkActivate === 'function') {
                        onLandmarkActivate(lmHit, { x: e.clientX, y: e.clientY });
                    }
                    if (!isRich()) drawOnce();
                    return;
                }
            }

            const idx = localToIndex(sx, sy);
            if (idx >= 0) {
                focusedIdx = idx;
                bounces[idx] = 1;
                if (visitState && visitState.neighbor) {
                    const layout = NEIGHBOR_LAYOUTS[visitState.neighbor.id] || NEIGHBOR_LAYOUTS.rosa;
                    const choreIdx = layout.chorePlots.indexOf(idx);
                    if (choreIdx >= 0 && typeof onNeighborChoreActivate === 'function') {
                        onNeighborChoreActivate(choreIdx, getPlotScreenPoint(idx));
                    }
                } else if (typeof onPlotActivate === 'function') {
                    onPlotActivate(idx);
                }
                if (!isRich()) drawOnce();
            }
        }

        function onKeyDown(e) {
            if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter', ' '].includes(e.key)) return;
            if (focusedIdx < 0) focusedIdx = 0;
            if (e.key === 'ArrowRight') focusedIdx = (focusedIdx + 1) % (ROWS * COLS);
            else if (e.key === 'ArrowLeft') focusedIdx = (focusedIdx - 1 + ROWS * COLS) % (ROWS * COLS);
            else if (e.key === 'ArrowDown') focusedIdx = (focusedIdx + COLS) % (ROWS * COLS);
            else if (e.key === 'ArrowUp') focusedIdx = (focusedIdx - COLS + ROWS * COLS) % (ROWS * COLS);
            else if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                bounces[focusedIdx] = 1;
                if (typeof onPlotActivate === 'function') onPlotActivate(focusedIdx);
                if (!isRich()) drawOnce();
                return;
            }
            e.preventDefault();
            if (typeof onPlotHover === 'function') onPlotHover(focusedIdx);
            if (!isRich()) drawOnce();
        }

        function onFocus() {
            if (focusedIdx < 0) focusedIdx = 0;
            if (!isRich()) drawOnce();
        }

        function onBlur() {
            focusedIdx = -1;
            if (!isRich()) drawOnce();
        }

        function onResize() {
            computeLayout();
            drawOnce();
        }

        canvas.addEventListener('mousemove', onMouseMove);
        canvas.addEventListener('mouseleave', onMouseLeave);
        canvas.addEventListener('click', onClick);
        canvas.addEventListener('keydown', onKeyDown);
        canvas.addEventListener('focus', onFocus);
        canvas.addEventListener('blur', onBlur);
        window.addEventListener('resize', onResize);

        const unsubMode = (global.ArcadeFX && typeof global.ArcadeFX.onModeChange === 'function')
            ? global.ArcadeFX.onModeChange(() => ensureRunning())
            : function () {};

        computeLayout();
        ensureRunning();

        return {
            update(farm) {
                latestFarm = farm;
                computeLayout();
                ensureRunning();
            },
            setVisitMode(nextVisit) {
                visitState = nextVisit || null;
                hoveredIdx = -1;
                hoveredHit = null;
                computeLayout();
                ensureRunning();
            },
            bouncePlot(idx) {
                if (idx >= 0 && idx < bounces.length) {
                    bounces[idx] = 1;
                    if (!isRich()) drawOnce();
                }
            },
            getPlotScreenPoint,
            getLandmarkScreenPoint,
            pause() {
                paused = true;
                if (rafId !== null) {
                    cancelAnimationFrame(rafId);
                    rafId = null;
                }
            },
            resume() {
                paused = false;
                ensureRunning();
            },
            destroy() {
                destroyed = true;
                if (rafId !== null) cancelAnimationFrame(rafId);
                rafId = null;
                unsubMode();
                canvas.removeEventListener('mousemove', onMouseMove);
                canvas.removeEventListener('mouseleave', onMouseLeave);
                canvas.removeEventListener('click', onClick);
                canvas.removeEventListener('keydown', onKeyDown);
                canvas.removeEventListener('focus', onFocus);
                canvas.removeEventListener('blur', onBlur);
                window.removeEventListener('resize', onResize);
            }
        };
    }

    global.ArcadeFarmIsoYard = { create };
})(typeof window !== 'undefined' ? window : globalThis);

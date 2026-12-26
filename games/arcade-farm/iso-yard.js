(function (global) {
    'use strict';

    const ROWS = 3;
    const COLS = 6;
    const ASSET_BASE = '../../assets/farm/';
    const HAND_TOOL_DOCK_GAP_PX = 20;
    const HAND_TOOL_DOCK_MIN_BOTTOM_PX = 12;
    const HAND_TOOL_DOCK_DEFAULT_HEIGHT_PX = 77;

    function computeLivingRanchField(w, h) {
        const safeW = Math.max(1, Number(w) || 1);
        const safeH = Math.max(1, Number(h) || 1);
        const maxTileWByWidth = (safeW * 0.48) / 4.5;
        const maxTileWByHeight = (safeH * 0.42) / 2.25;
        const tileW = Math.max(84, Math.min(168, Math.floor(Math.min(maxTileWByWidth, maxTileWByHeight))));
        const tileH = Math.round(tileW * 0.5);
        const originX = safeW * 0.495 - ((COLS - ROWS) * tileW) / 4;
        const gridHeight = (ROWS + COLS - 2) * (tileH / 2) + tileH;
        const originY = Math.max(safeH * 0.48, (safeH - gridHeight) * 0.62 + tileH * 0.55);
        const bottomCenterY = originY + (ROWS - 1 + COLS - 1) * (tileH / 2);
        const bottomTipY = bottomCenterY + tileH * 0.58;
        return { tileW, tileH, originX, originY, bottomTipY };
    }

    function computeDockBottomFromField(h, bottomTipY, dockHeight) {
        const safeH = Math.max(1, Number(h) || 1);
        const safeDockH = (Number(dockHeight) > 0) ? Number(dockHeight) : HAND_TOOL_DOCK_DEFAULT_HEIGHT_PX;
        const desiredBottom = safeH - (bottomTipY + HAND_TOOL_DOCK_GAP_PX + safeDockH);
        return Math.max(HAND_TOOL_DOCK_MIN_BOTTOM_PX, Math.round(desiredBottom));
    }

    function computeHandToolDockBottom(w, h, dockHeight) {
        const safeH = Math.max(1, Number(h) || 1);
        const field = computeLivingRanchField(w, safeH);
        return computeDockBottomFromField(safeH, field.bottomTipY, dockHeight);
    }

    const SOIL_TIER_KEYS = ['normal', 'red', 'black', 'gold'];

    const SOIL_SPRITES = {
        normal: 'soil-normal.png',
        red: 'soil-red.png',
        black: 'soil-black.png',
        gold: 'soil-gold.png'
    };
    const SOIL_UNTILLED_SPRITE = 'soil-untilled.png';
    const SOIL_STUBBLE_SPRITE = 'soil-stubble.png';

    const SOIL_STYLES = {
        normal: { top: '#c9935b', left: '#9c6a3b', right: '#80542c', furrow: '#aa7542', untilledTop: '#bfa074', grass: '#7ca352', tint: null },
        red:    { top: '#d47958', left: '#a6553b', right: '#89422c', furrow: '#b86043', untilledTop: '#c2896e', grass: '#7ca352', tint: 'rgba(186, 72, 42, 0.16)' },
        black:  { top: '#74665f', left: '#554a45', right: '#433a36', furrow: '#5e524c', untilledTop: '#766f62', grass: '#6e9449', tint: 'rgba(34, 26, 22, 0.22)' },
        gold:   { top: '#ecc35b', left: '#c49830', right: '#a37b20', furrow: '#d4a83d', untilledTop: '#d7c076', grass: '#84ab55', tint: 'rgba(245, 196, 56, 0.18)' },
        locked: { top: '#a9c67a', left: '#829e58', right: '#6c8746', furrow: '#95b268', tint: null }
    };

    const SOIL_STYLES_WET = {
        normal: { top: '#7f4f28', left: '#5e381a', right: '#492a13', furrow: '#633b1c' },
        red:    { top: '#8c3d26', left: '#6a2b19', right: '#532012', furrow: '#6e2d1a' },
        black:  { top: '#3c322e', left: '#29211e', right: '#1e1816', furrow: '#2b2320' },
        gold:   { top: '#b5841d', left: '#8d6412', right: '#704e0c', furrow: '#946a14' }
    };

    function resolveTierKey(soilTier) {
        if (typeof soilTier === 'number') return SOIL_TIER_KEYS[soilTier] || 'normal';
        return SOIL_STYLES[soilTier] ? soilTier : 'normal';
    }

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
        const cursorEl = opts && opts.cursorEl;
        const cursorImgEl = cursorEl ? cursorEl.querySelector('img') : null;
        const cursorBadgeEl = cursorEl ? cursorEl.querySelector('.hand-tool-cursor-badge') : null;
        const dockEl = (opts && opts.dockEl) || null;
        const hasOpenModal = opts && opts.hasOpenModal;
        const onUnequipTool = opts && opts.onUnequipTool;

        const HAND_TOOL_SPRITES = {
            hoe: 'icon-hoe.png',
            water: 'icon-water-can.png',
            sickle: 'icon-sickle.png',
            seeds: 'crop-wheat.png'
        };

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
        let activeTool = null;
        let activeToolMeta = null;
        let lastPointerX = -1;
        let lastPointerY = -1;
        let pointerInside = false;
        let pointerIsTouch = false;
        let lastCursorSprite = '';
        let swingTimer = null;
        let isDragging = false;
        let suppressNextClick = false;
        const dragVisitedPlots = new Set();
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

        // Preload Plot Event & indicator sprites so badges render immediately on first spawn
        ['icon-garden-bug.png', 'icon-wild-weed.png', 'icon-crow.png', 'fx-water-drop.png'].forEach(getSprite);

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
                const themeId = (latestFarm && latestFarm.decor && latestFarm.decor.theme) || 'valley';
                yardLayout = ROUTER.computeYardLayout(w, h, CAT, { themeId });
            }

            if (visitState && visitState.neighbor) {
                const maxTileWByWidth = w / 5.2;
                const maxTileWByHeight = (h - 70) / 2.6;
                tileW = Math.max(76, Math.min(196, Math.floor(Math.min(maxTileWByWidth, maxTileWByHeight))));
                tileH = Math.round(tileW * 0.5);
                originX = w * 0.5 - ((COLS - ROWS) * tileW) / 4;
                const gridHeight = (ROWS + COLS - 2) * (tileH / 2) + tileH;
                originY = Math.max(tileH * 1.3, (h - gridHeight) * 0.52 + tileH * 0.65);
            } else {
                // Living Ranch (FARM-6/FARM-8): grounded 3x6 central crop field below barn fence line
                const field = computeLivingRanchField(w, h);
                tileW = field.tileW;
                tileH = field.tileH;
                originX = field.originX;
                originY = field.originY;
                if (dockEl) {
                    const dockH = dockEl.offsetHeight || HAND_TOOL_DOCK_DEFAULT_HEIGHT_PX;
                    dockEl.style.bottom = `${computeDockBottomFromField(h, field.bottomTipY, dockH)}px`;
                }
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

        function traceIsoDiamond(cx, cy, hw, hh) {
            ctx.beginPath();
            ctx.moveTo(cx, cy - hh);
            ctx.lineTo(cx + hw, cy);
            ctx.lineTo(cx, cy + hh);
            ctx.lineTo(cx - hw, cy);
            ctx.closePath();
        }

        function drawCornerStake(x, y, highlighted) {
            ctx.fillStyle = 'rgba(42, 34, 18, 0.26)';
            ctx.beginPath();
            ctx.ellipse(x + 1, y + 1.5, 3.2, 1.4, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = highlighted ? '#b45309' : '#854d0e';
            ctx.fillRect(x - 1.5, y - 6.5, 3, 7.5);
            ctx.fillStyle = highlighted ? '#fde68a' : '#d6a461';
            ctx.fillRect(x - 1.5, y - 7.5, 3, 2);
        }

        function drawUnlockSign(cx, cy, label, isHovered, isFocused) {
            ctx.save();
            const lift = isHovered ? 2 : 0;
            const sy = cy - lift;

            // Ground shadow & wooden sign post
            ctx.fillStyle = 'rgba(38, 48, 22, 0.24)';
            ctx.beginPath();
            ctx.ellipse(cx, cy + 7, 10, 3.6, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#6b3e19';
            ctx.fillRect(cx - 2, sy - 4, 4, 11);

            ctx.font = '700 11px Fredoka, system-ui, sans-serif';
            const textW = ctx.measureText(label).width;
            const pw = Math.max(48, textW + 16);
            const ph = 20;
            const px = cx - pw / 2;
            const py = sy - ph - 1;

            ctx.fillStyle = (isHovered || isFocused) ? '#fef3c7' : '#fff8e8';
            ctx.strokeStyle = (isHovered || isFocused) ? '#b45309' : '#854d0e';
            ctx.lineWidth = (isHovered || isFocused) ? 2 : 1.5;
            ctx.beginPath();
            ctx.roundRect(px, py, pw, ph, 6);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#583214';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(label, cx, py + ph / 2 + 0.5);
            ctx.restore();
        }

        function drawFieldClearing() {
            const top = gridToLocal(0, 0);
            const right = gridToLocal(0, COLS - 1);
            const bottom = gridToLocal(ROWS - 1, COLS - 1);
            const left = gridToLocal(ROWS - 1, 0);
            const padX = tileW * 0.58;
            const padY = tileH * 0.58;

            const pTop = { x: top.x, y: top.y - padY };
            const pRight = { x: right.x + padX, y: right.y };
            const pBottom = { x: bottom.x, y: bottom.y + padY };
            const pLeft = { x: left.x - padX, y: left.y };

            ctx.save();
            ctx.beginPath();
            ctx.moveTo(pTop.x, pTop.y);
            ctx.lineTo(pRight.x, pRight.y);
            ctx.lineTo(pBottom.x, pBottom.y);
            ctx.lineTo(pLeft.x, pLeft.y);
            ctx.closePath();

            // Soft mowed-meadow clearing unifying the 3x6 crop field
            ctx.fillStyle = 'rgba(138, 162, 74, 0.20)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(112, 92, 50, 0.24)';
            ctx.lineWidth = 1.6;
            ctx.setLineDash([6, 6]);
            ctx.stroke();
            ctx.setLineDash([]);

            // 4 perimeter corner posts marking the full farm field boundary
            drawCornerStake(pTop.x, pTop.y, false);
            drawCornerStake(pRight.x, pRight.y, false);
            drawCornerStake(pBottom.x, pBottom.y, false);
            drawCornerStake(pLeft.x, pLeft.y, false);
            ctx.restore();
        }

        function drawLockedMeadowPlot(cx, cy, isHovered, isFocused, plotSpec, farmLevel) {
            const hw = tileW * 0.44;
            const hh = tileH * 0.44;
            const canBuyNow = Boolean(plotSpec && farmLevel >= plotSpec.unlockLv);
            const isActive = isHovered || isFocused;

            ctx.save();
            traceIsoDiamond(cx, cy, hw, hh);
            if (canBuyNow || isActive) {
                ctx.fillStyle = isHovered
                    ? 'rgba(254, 249, 195, 0.26)'
                    : 'rgba(255, 250, 224, 0.14)';
                ctx.fill();

                ctx.strokeStyle = isActive
                    ? 'rgba(146, 84, 32, 0.72)'
                    : 'rgba(133, 77, 14, 0.44)';
                ctx.lineWidth = isActive ? 1.8 : 1.2;
                ctx.setLineDash([4, 5]);
                ctx.stroke();
                ctx.setLineDash([]);
            } else {
                // Quiet mowed-plot footprint so future expansion reads as a clean grid
                ctx.fillStyle = 'rgba(98, 128, 52, 0.10)';
                ctx.fill();
                ctx.strokeStyle = 'rgba(92, 114, 48, 0.18)';
                ctx.lineWidth = 1;
                ctx.stroke();
            }

            if (canBuyNow && plotSpec) {
                const costText = plotSpec.starCost > 0
                    ? `+ ${plotSpec.starCost} ⭐`
                    : `+ ${plotSpec.coinCost} 🪙`;
                drawUnlockSign(cx, cy + 2, costText, isHovered, isFocused);
            } else if (isActive && plotSpec) {
                drawUnlockSign(cx, cy + 2, `Lv ${plotSpec.unlockLv}`, isHovered, isFocused);
            }

            if (isActive) {
                drawPlotFocusRing(cx, cy, hw, hh, isHovered, isFocused);
            }
            ctx.restore();
        }

        function drawPlotFocusRing(cx, cy, hw, hh, isHovered, isFocused) {
            ctx.save();
            traceIsoDiamond(cx, cy, hw, hh);

            ctx.fillStyle = isHovered ? 'rgba(255, 250, 210, 0.16)' : 'rgba(254, 243, 199, 0.10)';
            ctx.fill();

            // Dark-brown outer contrast ring for WCAG visibility on bright meadow/soil
            ctx.strokeStyle = 'rgba(74, 38, 12, 0.85)';
            ctx.lineWidth = isFocused ? 4.4 : 3.8;
            ctx.lineJoin = 'round';
            ctx.stroke();

            // Warm sunlit gold/cream inner highlight
            ctx.strokeStyle = isFocused ? '#fde047' : '#fef9c3';
            ctx.lineWidth = isFocused ? 2.4 : 2.0;
            ctx.stroke();
            ctx.restore();
        }

        function drawIsoTile(cx, cy, style, isHovered, isFocused, now, tier, unlocked, soilState, watered, plotSpec, farmLevel) {
            if (!unlocked) {
                drawLockedMeadowPlot(cx, cy, isHovered, isFocused, plotSpec, farmLevel || 1);
                return;
            }

            const effectiveState = soilState || 'tilled';
            // soil-*.png has 160x120 opaque wooden bed inside 192x128 (16px side padding);
            // scaling by 1.14 yields ~95% visible tileW (~5% meadow breathing gap between beds).
            const bedW = tileW * 1.14;
            const bedH = bedW * (128 / 192);
            const drawX = cx - bedW / 2;
            const drawY = cy - bedH * 0.48;
            const hw = tileW * 0.47;
            const hh = tileH * 0.47;

            // Soft ground contact shadow directly beneath the raised wooden bed
            ctx.save();
            traceIsoDiamond(cx, cy + 4, hw * 0.96, hh * 0.94);
            ctx.fillStyle = 'rgba(38, 48, 22, 0.24)';
            ctx.fill();
            ctx.restore();

            const spriteFile = effectiveState === 'untilled'
                ? SOIL_UNTILLED_SPRITE
                : (SOIL_SPRITES[tier] || SOIL_SPRITES.normal);
            const bedImg = getSprite(spriteFile);

            if (bedImg && bedImg.complete && bedImg.naturalWidth > 0) {
                ctx.drawImage(bedImg, drawX, drawY, bedW, bedH);

                // Subtle tier tint if player upgraded Soil Tier before tilling
                if (effectiveState === 'untilled' && style && style.tint) {
                    ctx.save();
                    traceIsoDiamond(cx, cy - 1, hw * 0.72, hh * 0.71);
                    ctx.fillStyle = style.tint;
                    ctx.fill();
                    ctx.restore();
                }
            } else {
                // Lightweight fallback while sprite loads
                ctx.save();
                traceIsoDiamond(cx, cy, hw, hh);
                ctx.fillStyle = (effectiveState === 'untilled' && style.untilledTop) ? style.untilledTop : style.top;
                ctx.fill();
                ctx.strokeStyle = '#6b3e19';
                ctx.lineWidth = 2;
                ctx.stroke();
                ctx.restore();
            }

            // Watered damp-darken multiply glaze + moisture sheen inside wooden bed walls
            if (watered && effectiveState !== 'untilled') {
                const innerHalfW = hw * 0.74;
                const innerHalfH = hh * 0.74;
                const innerCenterY = cy - bedH * 0.03;
                ctx.save();
                ctx.globalCompositeOperation = 'multiply';
                traceIsoDiamond(cx, innerCenterY, innerHalfW, innerHalfH);
                ctx.fillStyle = 'rgba(130, 96, 68, 0.72)';
                ctx.fill();

                ctx.globalCompositeOperation = 'source-over';
                ctx.strokeStyle = 'rgba(255, 250, 232, 0.24)';
                ctx.lineWidth = 1.4;
                for (let f = -1; f <= 1; f++) {
                    const off = f * 0.28;
                    ctx.beginPath();
                    ctx.moveTo(cx - innerHalfW * 0.42 + off * innerHalfW * 0.35, innerCenterY - innerHalfH * 0.08 + off * innerHalfH * 0.55);
                    ctx.lineTo(cx + innerHalfW * 0.16 + off * innerHalfW * 0.35, innerCenterY - innerHalfH * 0.38 + off * innerHalfH * 0.55);
                    ctx.stroke();
                }
                ctx.restore();
            }

            // Harvest stubble overlay on top of the Soil Tier bed (sized inside wooden walls)
            if (effectiveState === 'stubble') {
                const stubImg = getSprite(SOIL_STUBBLE_SPRITE);
                if (stubImg && stubImg.complete && stubImg.naturalWidth > 0) {
                    const sw = bedW * 0.78;
                    const sh = bedH * 0.78;
                    ctx.drawImage(stubImg, cx - sw / 2, cy - sh * 0.54, sw, sh);
                }
            }

            if (tier === 'gold' && isRich()) {
                const alpha = 0.28 + 0.26 * Math.sin(now * 0.005 + cx * 0.05);
                ctx.fillStyle = `rgba(254, 249, 195, ${alpha.toFixed(2)})`;
                ctx.beginPath();
                ctx.arc(cx + Math.sin(now * 0.002 + cy) * 12, cy - 3, 3, 0, Math.PI * 2);
                ctx.fill();
            }

            if (isHovered || isFocused) {
                drawPlotFocusRing(cx, cy, hw, hh, isHovered, isFocused);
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

        function drawNameplate(cx, bottomY, title, subtext, isHovered, isLocked) {
            ctx.save();
            ctx.font = '700 12.5px Fredoka, system-ui, sans-serif';
            const titleW = ctx.measureText(title).width;
            ctx.font = '700 11px Nunito, system-ui, sans-serif';
            const subW = subtext ? ctx.measureText(subtext).width : 0;
            const pillW = Math.max(titleW, subW) + 22;
            const pillH = subtext ? 34 : 23;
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
            ctx.font = '700 12.5px Fredoka, system-ui, sans-serif';
            ctx.fillStyle = isLocked && !isHovered ? '#fef3c7' : '#4a260c';
            ctx.fillText(title, cx, subtext ? py + 11 : py + pillH / 2 + 0.5);

            if (subtext) {
                ctx.font = '700 11px Nunito, system-ui, sans-serif';
                ctx.fillStyle = isLocked && !isHovered ? '#fde68a' : '#15803d';
                ctx.fillText(subtext, cx, py + 24.5);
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

        function fitSpriteInBox(img, maxW, targetH) {
            const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
            let drawH = targetH;
            let drawW = drawH * aspect;
            if (drawW > maxW) {
                drawW = maxW;
                drawH = drawW / aspect;
            }
            return { drawW, drawH };
        }

        function drawSoftGroundPatch(cx, cy, rx, ry, innerColor, midColor) {
            ctx.save();
            ctx.translate(cx, cy);
            ctx.scale(1, ry / Math.max(1, rx));
            const grad = ctx.createRadialGradient(0, 0, rx * 0.12, 0, 0, rx);
            grad.addColorStop(0, innerColor);
            grad.addColorStop(0.62, midColor);
            grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(0, 0, rx, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        function drawConstructionLot(lm, label, costText, isHovered, previewSpriteFile) {
            ctx.save();
            const scale = lm.depthScale || 1;
            const isWorkshop = lm.kind === 'workshop';
            const baseY = lm.y + lm.h * 0.76;

            const img = previewSpriteFile ? getSprite(previewSpriteFile) : null;
            let drawW = lm.w * 0.78 * scale;
            let drawH = lm.h * 0.68 * scale;
            if (img && img.complete && img.naturalWidth > 0) {
                const fitted = fitSpriteInBox(img, lm.w * 0.90, lm.h * 0.72 * scale);
                drawW = fitted.drawW;
                drawH = fitted.drawH;
            }

            // Soft radial ground clearing blended into meadow (no hard oval token edge)
            const rx = Math.max(lm.w * 0.42, drawW * 0.56);
            const ry = Math.max(10, lm.h * 0.16);
            drawSoftGroundPatch(
                lm.cx,
                baseY - 1,
                rx * 1.08,
                ry * 1.12,
                isHovered
                    ? 'rgba(220, 198, 126, 0.42)'
                    : (isWorkshop ? 'rgba(138, 118, 84, 0.34)' : 'rgba(126, 142, 74, 0.30)'),
                isWorkshop ? 'rgba(138, 118, 84, 0.14)' : 'rgba(126, 142, 74, 0.12)'
            );

            // Soft contact shadow anchored directly beneath sprite base
            drawSoftGroundPatch(
                lm.cx,
                baseY - 2,
                Math.max(lm.w * 0.30, drawW * 0.44),
                Math.max(6, ry * 0.68),
                'rgba(34, 44, 18, 0.34)',
                'rgba(34, 44, 18, 0.14)'
            );

            // Hover highlight ring only when pointer targets the site
            if (isHovered) {
                ctx.strokeStyle = '#fef08a';
                ctx.lineWidth = 2;
                ctx.setLineDash([6, 5]);
                ctx.beginPath();
                ctx.ellipse(lm.cx, baseY - 2, rx * 0.96, ry * 0.96, 0, 0, Math.PI * 2);
                ctx.stroke();
                ctx.setLineDash([]);
            }

            // Ghost preview seated directly on the ground shadow
            if (img && img.complete && img.naturalWidth > 0) {
                const lift = isHovered ? 2 : 0;
                ctx.globalAlpha = isHovered ? 0.84 : 0.68;
                ctx.drawImage(img, lm.cx - drawW / 2, baseY - drawH - lift, drawW, drawH);
                ctx.globalAlpha = 1;
            }

            // Small build badge tucked beside footprint base
            const bx = lm.cx + Math.min(rx * 0.62, drawW * 0.44 + 8);
            const by = baseY - 10;
            ctx.fillStyle = 'rgba(69, 43, 21, 0.90)';
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(bx, by, 11, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            // Crisp canvas vector hammer inside circular build badge
            ctx.save();
            ctx.translate(bx, by);
            ctx.rotate(-Math.PI / 4);
            // Wooden handle
            ctx.fillStyle = '#f59e0b';
            ctx.strokeStyle = '#78350f';
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.roundRect(-1.5, -1.5, 3, 8.2, 1.2);
            ctx.fill();
            ctx.stroke();
            // Steel hammer head
            ctx.fillStyle = '#e2e8f0';
            ctx.strokeStyle = '#475569';
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.roundRect(-5.2, -5.2, 10.4, 4, 1.3);
            ctx.fill();
            ctx.stroke();
            ctx.restore();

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
                } else if (isHov) {
                    // Empty Scenic Decor slots stay hidden until hovered so meadow stays uncluttered
                    ctx.fillStyle = 'rgba(138, 114, 72, 0.28)';
                    ctx.beginPath();
                    ctx.ellipse(sp.x, sp.y + 3, sp.r * 0.78, sp.r * 0.34, 0, 0, Math.PI * 2);
                    ctx.fill();

                    ctx.fillStyle = 'rgba(254, 249, 195, 0.82)';
                    ctx.strokeStyle = '#d97706';
                    ctx.lineWidth = 2.2;
                    ctx.setLineDash([4, 4]);
                    ctx.beginPath();
                    ctx.arc(sp.x, sp.y, sp.r * 0.58, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.stroke();
                    ctx.setLineDash([]);

                    ctx.font = '700 14px Fredoka, sans-serif';
                    ctx.fillStyle = '#92400e';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText('+', sp.x, sp.y + 0.5);
                }
                ctx.restore();
            }

            // 2. 11 Homestead Landmarks (Storage Barn, Order Board, Farm Shop, 4 Animal Pens, 4 Workshops)
            for (let i = 0; i < yardLayout.landmarks.length; i++) {
                const lm = yardLayout.landmarks[i];
                const isHov = hoveredHit && hoveredHit.landmark && hoveredHit.landmark.id === lm.id;
                const isBubbleHov = isHov && hoveredHit.isReadyBubble;
                const readyCount = ROUTER ? ROUTER.getLandmarkReadyCount(lm, latestFarm, nowMs) : 0;

                if (lm.kind === 'barn') {
                    const spriteFile = (CAT.LANDMARK_SPRITES && CAT.LANDMARK_SPRITES.storage_barn) || 'building-storage-barn.png';
                    const img = getSprite(spriteFile);
                    const barnItems = Object.values(latestFarm.barn || {}).reduce((s, n) => s + (Number(n) || 0), 0);
                    const seedItems = global.FarmLogic ? global.FarmLogic.countOwnedSeeds(latestFarm) : 0;
                    drawBuildingLandmark(lm, img, 'Storage Barn', `${barnItems + seedItems} items`, isHov);
                } else if (lm.kind === 'orders') {
                    const spriteFile = (CAT.LANDMARK_SPRITES && CAT.LANDMARK_SPRITES.order_board) || 'building-order-board.png';
                    const img = getSprite(spriteFile);
                    const sub = readyCount > 0 ? `${readyCount} Ready!` : 'Deliveries';
                    drawBuildingLandmark(lm, img, 'Order Board', sub, isHov);
                    if (readyCount > 0) {
                        drawReadyBubble(lm.readyBubble, readyCount, 'icon-coin.png', false, isBubbleHov, now, rich);
                    }
                } else if (lm.kind === 'shop') {
                    const spriteFile = (CAT.LANDMARK_SPRITES && CAT.LANDMARK_SPRITES.farm_shop) || 'building-farm-shop.png';
                    const img = getSprite(spriteFile);
                    const totalSeeds = global.FarmLogic ? global.FarmLogic.countOwnedSeeds(latestFarm) : 0;
                    const sub = totalSeeds === 0 ? 'Buy Seeds!' : 'Seeds & Animals';
                    drawBuildingLandmark(lm, img, 'Farm Shop', sub, isHov);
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
                        let sub = pen.count === 0 ? 'Empty · Buy in Shop' : `${pen.count}/${spec.maxCount} · Idle`;
                        if (readyCount > 0) sub = `Ready ×${readyCount}`;
                        else if (pen.readyAt > nowMs) sub = VIEWS.formatDuration(pen.readyAt - nowMs);
                        drawBuildingLandmark(lm, img, spec.name, sub, isHov);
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
                        drawConstructionLot(lm, spec.name, costText, isHov, spec.sprite);
                    } else {
                        let sub = 'Open';
                        if (readyCount > 0) sub = `Ready ×${readyCount}`;
                        else if (ws.queue && ws.queue.length > 0) sub = VIEWS.formatDuration(Math.max(0, ws.queue[0].readyAt - nowMs));
                        drawBuildingLandmark(lm, img, spec.name, sub, isHov);
                        if (readyCount > 0) {
                            const firstTray = ws.readyTray && ws.readyTray[0];
                            const rec = firstTray && CAT.RECIPE_MAP ? CAT.RECIPE_MAP[firstTray.recipeId] : null;
                            drawReadyBubble(lm.readyBubble, readyCount, rec ? rec.sprite : spec.sprite, ranchBellUnlocked, isBubbleHov, now, rich);
                        }
                    }
                }
            }
        }

        function drawBuildingLandmark(lm, img, title, subtext, isHovered) {
            ctx.save();
            // Theme-aware painted backdrop landmark (California Valley center red barn)
            if (lm.useBackdropArt) {
                if (isHovered) {
                    ctx.fillStyle = 'rgba(254, 249, 195, 0.18)';
                    ctx.strokeStyle = '#fef08a';
                    ctx.lineWidth = 2.6;
                    ctx.beginPath();
                    ctx.roundRect(lm.x + 6, lm.y + 4, lm.w - 12, lm.h - 24, 16);
                    ctx.fill();
                    ctx.stroke();
                }
                drawNameplate(lm.cx, lm.y + lm.h - 2, title, subtext, isHovered, false);
                ctx.restore();
                return;
            }

            const scale = lm.depthScale || 1;
            const baseY = lm.y + lm.h * 0.79;

            // Compute sprite footprint first so pad and contact shadow fit snugly beneath building base
            let drawW = lm.w * 0.80 * scale;
            let drawH = lm.h * 0.78 * scale;
            if (img && img.complete && img.naturalWidth > 0) {
                const fitted = fitSpriteInBox(img, lm.w * 0.98, lm.h * 0.82 * scale);
                drawW = fitted.drawW;
                drawH = fitted.drawH;
            }

            // Soft feathered ground blend + contact shadow anchored directly beneath sprite base
            const padRx = Math.max(lm.w * 0.38, drawW * 0.52);
            const padRy = Math.max(8, lm.h * 0.13);
            drawSoftGroundPatch(
                lm.cx,
                baseY - 1,
                padRx * 1.12,
                padRy * 1.15,
                isHovered ? 'rgba(254, 240, 138, 0.34)' : 'rgba(112, 92, 52, 0.24)',
                isHovered ? 'rgba(254, 240, 138, 0.12)' : 'rgba(112, 92, 52, 0.08)'
            );
            drawSoftGroundPatch(
                lm.cx,
                baseY - 2,
                Math.max(lm.w * 0.28, drawW * 0.42),
                Math.max(5, padRy * 0.70),
                isHovered ? 'rgba(42, 52, 20, 0.30)' : 'rgba(34, 44, 18, 0.38)',
                'rgba(34, 44, 18, 0.14)'
            );

            if (isHovered) {
                ctx.strokeStyle = '#fef08a';
                ctx.lineWidth = 2.6;
                ctx.beginPath();
                ctx.ellipse(lm.cx, baseY - 1, padRx * 1.06, padRy * 1.12, 0, 0, Math.PI * 2);
                ctx.stroke();
            }

            if (img && img.complete && img.naturalWidth > 0) {
                const lift = isHovered ? 3 : 0;
                ctx.drawImage(img, lm.cx - drawW / 2, baseY - drawH - lift, drawW, drawH);
            }

            drawNameplate(lm.cx, lm.y + lm.h - 2, title, subtext, isHovered, false);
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

            drawFieldClearing();

            // Depth-sorted 3x6 diamond plots (center of Living Ranch)
            const order = [];
            for (let r = 0; r < ROWS; r++) {
                for (let c = 0; c < COLS; c++) {
                    order.push({ r, c, idx: r * COLS + c });
                }
            }
            order.sort((a, b) => (a.r + a.c) - (b.r + b.c));

            const nowMs = Date.now();
            const farmLevel = Number(latestFarm.level) || 1;
            for (const cell of order) {
                const plot = latestFarm.plots[cell.idx];
                if (!plot) continue;
                const pt = gridToLocal(cell.r, cell.c);
                const unlocked = Boolean(plot.unlocked);
                const tier = unlocked ? resolveTierKey(plot.soilTier) : 'locked';
                const isWatered = Boolean(unlocked && plot.cropId && plot.watered);
                const style = isWatered
                    ? (SOIL_STYLES_WET[tier] || SOIL_STYLES_WET.normal)
                    : (SOIL_STYLES[tier] || SOIL_STYLES.normal);
                const soilState = plot.cropId ? 'tilled' : (plot.soilState || 'untilled');
                const plotSpec = (CAT.PLOTS && CAT.PLOTS[cell.idx]) || null;

                drawIsoTile(
                    pt.x,
                    pt.y,
                    style,
                    !hoveredHit && cell.idx === hoveredIdx,
                    cell.idx === focusedIdx,
                    now,
                    tier,
                    unlocked,
                    soilState,
                    isWatered,
                    plotSpec,
                    farmLevel
                );

                if (bounces[cell.idx] > 0) {
                    bounces[cell.idx] = Math.max(0, bounces[cell.idx] - dt * 4.5);
                }

                if (!unlocked) {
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
                        const size = isReady ? tileW * 0.68 : (isSeedStage ? tileW * 0.44 : tileW * 0.56);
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
                                const dropImg = getSprite('fx-water-drop.png');
                                const dropSize = 18;
                                const dx = pt.x + tileW * 0.22 - dropSize / 2;
                                const dy = pt.y - size * 0.55 - dropSize / 2;
                                if (dropImg && dropImg.complete && dropImg.naturalWidth > 0) {
                                    ctx.drawImage(dropImg, dx, dy, dropSize, dropSize);
                                }
                            }
                        }

                        if (plot.plotEvent && plot.plotEvent.type) {
                            const evCfg = CAT && CAT.PLOT_EVENT_CONFIG;
                            const evSpec = evCfg && evCfg.TYPE_MAP && evCfg.TYPE_MAP[plot.plotEvent.type];
                            const evSprite = getSprite(evSpec ? evSpec.sprite : 'icon-crow.png');
                            const totalMs = (evCfg && evCfg.DURATION_MS) || 180000;
                            const remMs = Math.max(0, Number(plot.plotEvent.remainingMs) || 0);
                            const frac = Math.max(0, Math.min(1, remMs / totalMs));
                            const urgent = remMs <= 30000;
                            const bob = rich ? Math.sin(now * 0.007 + cell.idx) * 2.5 : 0;
                            const pulse = rich ? 1 + Math.sin(now * 0.009 + cell.idx) * 0.06 : 1;
                            const bx = pt.x + tileW * 0.24;
                            const by = pt.y - size * 0.58 + bob;
                            const badgeR = Math.max(14, Math.min(18, tileW * 0.16)) * pulse;

                            ctx.save();
                            ctx.fillStyle = urgent ? 'rgba(254, 226, 226, 0.96)' : 'rgba(254, 243, 199, 0.96)';
                            ctx.strokeStyle = 'rgba(120, 53, 15, 0.28)';
                            ctx.lineWidth = 2.6;
                            ctx.beginPath();
                            ctx.arc(bx, by, badgeR, 0, Math.PI * 2);
                            ctx.fill();
                            ctx.stroke();

                            // Radial countdown ring
                            if (frac > 0) {
                                ctx.strokeStyle = urgent ? '#dc2626' : '#d97706';
                                ctx.lineWidth = 3;
                                ctx.beginPath();
                                ctx.arc(bx, by, badgeR, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
                                ctx.stroke();
                            }

                            if (evSprite && evSprite.complete && evSprite.naturalWidth > 0) {
                                const iconSize = badgeR * 1.5;
                                ctx.drawImage(evSprite, bx - iconSize / 2, by - iconSize / 2, iconSize, iconSize);
                            }

                            const evLabel = remMs > 0 ? VIEWS.formatDuration(remMs) : '!';
                            ctx.font = '800 9px Fredoka, system-ui, sans-serif';
                            const ew = Math.max(24, ctx.measureText(evLabel).width + 8);
                            const ey = by + badgeR + 6;
                            ctx.fillStyle = urgent ? '#b91c1c' : '#92400e';
                            ctx.beginPath();
                            ctx.roundRect(bx - ew / 2, ey - 6.5, ew, 13, 6);
                            ctx.fill();
                            ctx.fillStyle = '#ffffff';
                            ctx.textAlign = 'center';
                            ctx.textBaseline = 'middle';
                            ctx.fillText(evLabel, bx, ey + 0.5);
                            ctx.restore();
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

        function syncToolCursor() {
            const modalOpen = typeof hasOpenModal === 'function' && hasOpenModal();
            const showCustom = Boolean(
                cursorEl && activeTool && !visitState && !modalOpen && !pointerIsTouch && pointerInside && !hoveredHit
            );
            if (!showCustom) {
                if (cursorEl) cursorEl.classList.add('hidden');
                canvas.style.cursor = (hoveredHit || hoveredIdx >= 0) ? 'pointer' : 'default';
                return;
            }
            canvas.style.cursor = 'none';
            cursorEl.dataset.tool = activeTool;
            const spriteFile = (activeToolMeta && activeToolMeta.sprite) || HAND_TOOL_SPRITES[activeTool] || 'icon-hoe.png';
            if (cursorImgEl && lastCursorSprite !== spriteFile) {
                cursorImgEl.src = ASSET_BASE + spriteFile;
                lastCursorSprite = spriteFile;
            }
            if (cursorBadgeEl) {
                if (activeTool === 'seeds' && activeToolMeta && activeToolMeta.badgeText) {
                    cursorBadgeEl.textContent = activeToolMeta.badgeText;
                    cursorBadgeEl.classList.toggle('is-empty', Boolean(activeToolMeta.isEmpty));
                    cursorBadgeEl.classList.remove('hidden');
                } else {
                    cursorBadgeEl.classList.add('hidden');
                }
            }
            if (lastPointerX >= 0 && lastPointerY >= 0) {
                cursorEl.style.transform = `translate3d(${Math.round(lastPointerX)}px, ${Math.round(lastPointerY)}px, 0)`;
            }
            cursorEl.classList.remove('hidden');
        }

        function triggerCursorSwing() {
            if (!cursorEl || cursorEl.classList.contains('hidden') || !isRich()) return;
            cursorEl.classList.remove('is-swinging');
            void cursorEl.offsetWidth;
            cursorEl.classList.add('is-swinging');
            if (swingTimer) clearTimeout(swingTimer);
            swingTimer = setTimeout(() => {
                if (cursorEl) cursorEl.classList.remove('is-swinging');
                swingTimer = null;
            }, 200);
        }

        function onMouseMove(e) {
            const rect = canvas.getBoundingClientRect();
            const sx = e.clientX - rect.left;
            const sy = e.clientY - rect.top;
            pointerInside = true;
            lastPointerX = sx;
            lastPointerY = sy;

            const lmHit = (!visitState && ROUTER && yardLayout)
                ? ROUTER.hitTestYard(sx, sy, yardLayout, { farm: latestFarm, nowMs: Date.now() })
                : null;
            const idx = lmHit ? -1 : localToIndex(sx, sy);

            const prevHitId = hoveredHit ? `${hoveredHit.kind}:${hoveredHit.targetId}:${hoveredHit.isReadyBubble}` : '';
            const nextHitId = lmHit ? `${lmHit.kind}:${lmHit.targetId}:${lmHit.isReadyBubble}` : '';

            if (prevHitId !== nextHitId || idx !== hoveredIdx) {
                hoveredHit = lmHit;
                hoveredIdx = idx;
                if (lmHit && typeof onLandmarkHover === 'function') {
                    onLandmarkHover(lmHit);
                } else if (typeof onPlotHover === 'function') {
                    onPlotHover(idx);
                }
                if (!isRich()) drawOnce();
            }
            syncToolCursor();
        }

        function onMouseLeave() {
            pointerInside = false;
            if (hoveredIdx !== -1 || hoveredHit !== null) {
                hoveredIdx = -1;
                hoveredHit = null;
                if (typeof onPlotHover === 'function') onPlotHover(-1);
                if (!isRich()) drawOnce();
            }
            syncToolCursor();
        }

        function onCanvasPointerMove(e) {
            pointerIsTouch = (e.pointerType === 'touch');
            if (pointerIsTouch) {
                syncToolCursor();
            }
        }

        function onContextMenu(e) {
            if (activeTool && !visitState) {
                e.preventDefault();
                if (typeof onUnequipTool === 'function') onUnequipTool();
            }
        }

        function onPointerDown(e) {
            pointerIsTouch = (e.pointerType === 'touch');
            if (e.button !== undefined && e.button !== 0) return;
            if (visitState || !activeTool) return;
            const rect = canvas.getBoundingClientRect();
            const sx = e.clientX - rect.left;
            const sy = e.clientY - rect.top;
            lastPointerX = sx;
            lastPointerY = sy;

            if (ROUTER && yardLayout) {
                const lmHit = ROUTER.hitTestYard(sx, sy, yardLayout, { farm: latestFarm, nowMs: Date.now() });
                if (lmHit) return;
            }

            const idx = localToIndex(sx, sy);
            if (idx >= 0) {
                isDragging = true;
                suppressNextClick = true;
                dragVisitedPlots.clear();
                dragVisitedPlots.add(idx);
                focusedIdx = idx;
                bounces[idx] = 1;
                triggerCursorSwing();
                if (typeof onPlotActivate === 'function') {
                    onPlotActivate(idx, { isDrag: false });
                }
                if (!isRich()) drawOnce();
            }
        }

        function onPointerMove(e) {
            if (!isDragging || visitState || !activeTool) return;
            const rect = canvas.getBoundingClientRect();
            const sx = e.clientX - rect.left;
            const sy = e.clientY - rect.top;
            lastPointerX = sx;
            lastPointerY = sy;
            syncToolCursor();
            const idx = localToIndex(sx, sy);
            if (idx >= 0 && !dragVisitedPlots.has(idx)) {
                dragVisitedPlots.add(idx);
                focusedIdx = idx;
                bounces[idx] = 1;
                triggerCursorSwing();
                if (typeof onPlotActivate === 'function') {
                    onPlotActivate(idx, { isDrag: true });
                }
                if (!isRich()) drawOnce();
            }
        }

        function onPointerUp(e) {
            if (!isDragging) return;
            isDragging = false;
            dragVisitedPlots.clear();
            // Browser only fires a synthetic click on canvas when pointerup lands on canvas
            if (!e || e.target !== canvas) {
                suppressNextClick = false;
            }
        }

        function onClick(e) {
            if (suppressNextClick) {
                suppressNextClick = false;
                return;
            }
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

        canvas.addEventListener('pointerdown', onPointerDown);
        canvas.addEventListener('pointermove', onCanvasPointerMove);
        canvas.addEventListener('pointermove', onPointerMove);
        window.addEventListener('pointerup', onPointerUp);
        window.addEventListener('pointercancel', onPointerUp);
        canvas.addEventListener('mousemove', onMouseMove);
        canvas.addEventListener('mouseleave', onMouseLeave);
        canvas.addEventListener('pointerleave', onMouseLeave);
        canvas.addEventListener('contextmenu', onContextMenu);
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
                isDragging = false;
                dragVisitedPlots.clear();
                hoveredIdx = -1;
                hoveredHit = null;
                syncToolCursor();
                computeLayout();
                ensureRunning();
            },
            setActiveTool(toolId, meta) {
                activeTool = toolId || null;
                activeToolMeta = meta || null;
                if (!activeTool) {
                    isDragging = false;
                    dragVisitedPlots.clear();
                }
                syncToolCursor();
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
                if (swingTimer) {
                    clearTimeout(swingTimer);
                    swingTimer = null;
                }
                if (cursorEl) cursorEl.classList.add('hidden');
            },
            resume() {
                paused = false;
                syncToolCursor();
                ensureRunning();
            },
            destroy() {
                destroyed = true;
                if (rafId !== null) cancelAnimationFrame(rafId);
                rafId = null;
                if (swingTimer) {
                    clearTimeout(swingTimer);
                    swingTimer = null;
                }
                if (cursorEl) cursorEl.classList.add('hidden');
                unsubMode();
                canvas.removeEventListener('pointerdown', onPointerDown);
                canvas.removeEventListener('pointermove', onCanvasPointerMove);
                canvas.removeEventListener('pointermove', onPointerMove);
                window.removeEventListener('pointerup', onPointerUp);
                window.removeEventListener('pointercancel', onPointerUp);
                canvas.removeEventListener('mousemove', onMouseMove);
                canvas.removeEventListener('mouseleave', onMouseLeave);
                canvas.removeEventListener('pointerleave', onMouseLeave);
                canvas.removeEventListener('contextmenu', onContextMenu);
                canvas.removeEventListener('click', onClick);
                canvas.removeEventListener('keydown', onKeyDown);
                canvas.removeEventListener('focus', onFocus);
                canvas.removeEventListener('blur', onBlur);
                window.removeEventListener('resize', onResize);
            }
        };
    }

    global.ArcadeFarmIsoYard = { create, computeHandToolDockBottom };
})(typeof window !== 'undefined' ? window : globalThis);

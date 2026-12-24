(function () {
    const bugBtn = document.getElementById('open-bug-report-btn');
    if (bugBtn) {
        bugBtn.addEventListener('click', () => {
            if (window.ArcadeDiagnostics && typeof window.ArcadeDiagnostics.openBugModal === 'function') {
                window.ArcadeDiagnostics.openBugModal({ gameId: 'hub' });
            }
        });
    }
})();
let badgesExpanded = false;

function renderBadgesRow(profile, catalog) {
    const badgesPanel = document.getElementById('hub-badges-panel');
    const badgesRow = document.getElementById('hub-badges-row');
    const toggleBtn = document.getElementById('hub-badges-toggle');
    if (!badgesRow) return;

    const earned = catalog.filter(badge => profile.badges.includes(badge.id));
    const visible = badgesExpanded ? catalog : earned;

    if (badgesPanel) badgesPanel.classList.toggle('expanded', badgesExpanded);

    badgesRow.innerHTML = '';
    if (visible.length === 0) {
        const hint = document.createElement('span');
        hint.className = 'badges-empty-hint';
        hint.textContent = `🏅 0/${catalog.length} badges earned yet — finish a game to unlock your first!`;
        badgesRow.appendChild(hint);
    } else {
        visible.forEach(badge => {
            const unlocked = profile.badges.includes(badge.id);
            const el = document.createElement('span');
            el.className = `arcade-badge ${unlocked ? 'unlocked' : 'locked'}`;
            el.title = badge.desc;
            el.innerText = `${badge.icon} ${badge.name}`;
            badgesRow.appendChild(el);
        });
    }

    if (toggleBtn) {
        toggleBtn.setAttribute('aria-expanded', badgesExpanded ? 'true' : 'false');
        toggleBtn.textContent = badgesExpanded
            ? 'Show less ▴'
            : `View all ${catalog.length} ▾`;
        toggleBtn.hidden = !badgesExpanded && earned.length === catalog.length;
    }
}

(function () {
    const toggleBtn = document.getElementById('hub-badges-toggle');
    if (toggleBtn) {
        toggleBtn.addEventListener('click', () => {
            badgesExpanded = !badgesExpanded;
            const profile = window.ArcadeProfile ? window.ArcadeProfile.loadProfile() : { badges: [] };
            const catalog = window.ArcadeProfile ? window.ArcadeProfile.BADGE_CATALOG : [];
            renderBadgesRow(profile, catalog);
        });
    }
})();

function renderRankProgress(rank, { labelEl, xpEl, barEl, fillEl, xpText }) {
    if (labelEl) labelEl.textContent = `${rank.icon} ${rank.name}`;
    if (xpEl) xpEl.textContent = xpText;
    if (fillEl) fillEl.style.width = `${rank.progressPct}%`;
    if (barEl) barEl.setAttribute('aria-valuenow', String(rank.progressPct));
}

function renderHub() {
    if (window.ArcadeFX) {
        window.ArcadeFX.bindToggle('graphics-toggle');
        window.ArcadeFX.syncDocument();
    }
    const activeUser = window.ArcadeProfile ? window.ArcadeProfile.getActiveUser() : 'Guest';
    const profile = window.ArcadeProfile ? window.ArcadeProfile.loadProfile() : { stars: 0, badges: [], stickers: [], equipped: { avatar: null }, streak: { count: 0 }, sessions: { count: 0 }, games: {}, missedLog: [] };
    const catalog = window.ArcadeProfile ? window.ArcadeProfile.BADGE_CATALOG : [];
    const stickerCatalog = (window.ArcadeProfile && Array.isArray(window.ArcadeProfile.STICKER_CATALOG)) ? window.ArcadeProfile.STICKER_CATALOG : [];
    const equippedAvatar = (window.ArcadeProfile && window.ArcadeProfile.getEquippedAvatar) ? window.ArcadeProfile.getEquippedAvatar(profile) : null;
    const avatarIcon = equippedAvatar ? equippedAvatar.icon : '👤';
    const stickerCount = Array.isArray(profile.stickers) ? profile.stickers.length : 0;

    document.getElementById('open-player-btn').innerText = `${avatarIcon} Player: ${activeUser} ▾`;
    document.getElementById('hub-stars').innerText = `⭐ ${profile.stars} Stars`;
    const coinsEl = document.getElementById('hub-coins');
    if (coinsEl) {
        const farmCoins = (profile.farm && typeof profile.farm.coins === 'number') ? profile.farm.coins : 0;
        coinsEl.innerText = `🪙 ${farmCoins} Farm Coins`;
    }
    const farmBadgeEl = document.getElementById('farm-strip-badge');
    const farmDescEl = document.getElementById('farm-strip-desc');
    if (farmBadgeEl && window.ArcadeProfile && typeof window.ArcadeProfile.getFarmReadySummary === 'function') {
        const summary = window.ArcadeProfile.getFarmReadySummary(Date.now(), profile);
        const farmLv = (profile.farm && Number(profile.farm.level)) || 1;
        const farmCoins = (profile.farm && Number(profile.farm.coins)) || 0;
        const mailSuffix = summary.unreadMailCount > 0 ? ` · 📬 ${summary.unreadMailCount}` : '';
        if (summary.totalReady > 0) {
            farmBadgeEl.textContent = `🌾 ${summary.totalReady} ready!${mailSuffix}`;
            if (farmDescEl) farmDescEl.textContent = `Level ${farmLv} Ranch · 🪙 ${farmCoins} Farm Coins — Harvest crops, collect pens, or fulfill orders!`;
        } else if (summary.unreadMailCount > 0) {
            farmBadgeEl.textContent = `📬 ${summary.unreadMailCount} New Mail!`;
            if (farmDescEl) farmDescEl.textContent = `Level ${farmLv} Ranch · 🪙 ${farmCoins} Farm Coins — Check your Farm Mailbox for letters and holiday gifts!`;
        } else if (summary.starterOnly) {
            farmBadgeEl.textContent = '🌱 Start Your Farm!';
            if (farmDescEl) farmDescEl.textContent = `🪙 ${farmCoins} Farm Coins & 3 starter plots waiting — plant your first crops anytime!`;
        } else if (summary.neighborChoresLeft > 0) {
            farmBadgeEl.textContent = '👋 Neighbors';
            if (farmDescEl) farmDescEl.textContent = `Level ${farmLv} Ranch · 🪙 ${farmCoins} Farm Coins — ${summary.neighborChoresLeft} daily neighbor chore${summary.neighborChoresLeft === 1 ? '' : 's'} ready!`;
        } else {
            farmBadgeEl.textContent = `🌾 Lv.${farmLv} Ranch`;
            if (farmDescEl) farmDescEl.textContent = `🪙 ${farmCoins} Farm Coins · Crops growing — visit to plant, craft, or decorate!`;
        }
    }
    document.getElementById('hub-streak').innerText = `🔥 ${profile.streak.count || 0}-Day Streak`;
    document.getElementById('hub-badges-count').innerText = `🏆 ${profile.badges.length}/${catalog.length} Badges`;
    const stickersBtn = document.getElementById('open-stickers-btn');
    if (stickersBtn) stickersBtn.innerText = `🏆 Trophy Room (${stickerCount}/${stickerCatalog.length})`;

    if (window.ArcadeProfile && window.ArcadeProfile.computeExplorerRank) {
        const rank = window.ArcadeProfile.computeExplorerRank(profile);
        const rankPill = document.getElementById('hub-rank-pill');
        renderRankProgress(rank, {
            labelEl: document.getElementById('hub-rank-label'),
            xpEl: document.getElementById('hub-rank-xp'),
            barEl: document.getElementById('hub-rank-bar'),
            fillEl: document.getElementById('hub-rank-bar-fill'),
            xpText: rank.isMaxRank ? `${rank.xp} XP · MAX` : `${rank.xp}/${rank.nextXp} XP`
        });
        if (rankPill) {
            rankPill.title = rank.isMaxRank
                ? `Explorer Rank: ${rank.name} (${rank.xp} XP — Top Tier!)`
                : `Explorer Rank: ${rank.name} (${rank.xp}/${rank.nextXp} XP toward ${rank.nextRankName})`;
        }
    }

    const graceEl = document.getElementById('hub-streak-grace');
    if (graceEl && window.ArcadeProfile && window.ArcadeProfile.getStreakGraceStatus) {
        const grace = window.ArcadeProfile.getStreakGraceStatus();
        graceEl.classList.toggle('used', grace.usedThisWeek);
        graceEl.textContent = grace.usedThisWeek ? '🛡️ Grace Used' : '🛡️ Grace Ready';
        graceEl.title = grace.usedThisWeek
            ? `Weekly streak grace freeze used (${grace.currentWeek}). Resets next Monday.`
            : `1-day weekly streak grace freeze ready (${grace.currentWeek}). Missing 1 day keeps your streak alive once per week.`;
    }

    renderBadgesRow(profile, catalog);

    const planeStats = profile.games.plane || { bestScore: 0 };
    document.getElementById('plane-best').innerText = `TOP SCORE: ${planeStats.bestScore} PTS`;

    const dinoStats = profile.games.dino || { bestWpm: 0, bestAcc: 0 };
    document.getElementById('dino-best').innerText = `BEST: ${dinoStats.bestWpm} WPM | ${dinoStats.bestAcc}% ACC`;

    const mathStats = profile.games.astro_math || { bestScore: 0, bestAcc: 0 };
    document.getElementById('math-best').innerText = `TOP SCORE: ${mathStats.bestScore} PTS | ${mathStats.bestAcc}% ACC`;

    const questStats = profile.games.word_quest || { bestScore: 0, bestAcc: 0 };
    document.getElementById('quest-best').innerText = `TOP SCORE: ${questStats.bestScore} PTS | ${questStats.bestAcc}% ACC`;

    const pizzaStats = profile.games.fraction_dash || { bestScore: 0, bestAcc: 0 };
    document.getElementById('pizza-best').innerText = `TOP SCORE: ${pizzaStats.bestScore} PTS | ${pizzaStats.bestAcc}% ACC`;

    const sciStats = profile.games.science_explorer || { bestScore: 0, bestAcc: 0 };
    document.getElementById('sci-best').innerText = `TOP SCORE: ${sciStats.bestScore} PTS | ${sciStats.bestAcc}% ACC`;

    const lifeStats = profile.games.life_math || { bestScore: 0, bestAcc: 0 };
    document.getElementById('life-best').innerText = `TOP SCORE: ${lifeStats.bestScore} PTS | ${lifeStats.bestAcc}% ACC`;

    const castleStats = profile.games.castle_siege || { bestScore: 0, bestAcc: 0 };
    document.getElementById('castle-best').innerText = `TOP SCORE: ${castleStats.bestScore} PTS | ${castleStats.bestAcc}% ACC`;

    const logicStats = profile.games.logic_patterns || { bestScore: 0, bestAcc: 0 };
    document.getElementById('logic-best').innerText = `TOP SCORE: ${logicStats.bestScore} PTS | ${logicStats.bestAcc}% ACC`;

    const marketStats = profile.games.star_market || { bestScore: 0, bestAcc: 0 };
    document.getElementById('market-best').innerText = `TOP SCORE: ${marketStats.bestScore} PTS | ${marketStats.bestAcc}% ACC`;

    const detectiveStats = profile.games.story_detective || { bestScore: 0, bestAcc: 0 };
    document.getElementById('detective-best').innerText = `TOP SCORE: ${detectiveStats.bestScore} PTS | ${detectiveStats.bestAcc}% ACC`;

    const usStatesStats = profile.games.us_states || { bestScore: 0, bestAcc: 0 };
    document.getElementById('us-states-best').innerText = `TOP SCORE: ${usStatesStats.bestScore} PTS | ${usStatesStats.bestAcc}% ACC`;

    const spellingBeeStats = profile.games.spelling_bee || { bestScore: 0, bestAcc: 0 };
    document.getElementById('spelling-bee-best').innerText = `TOP SCORE: ${spellingBeeStats.bestScore} PTS | ${spellingBeeStats.bestAcc}% ACC`;

    const fossilMinerStats = profile.games.fossil_miner || { bestScore: 0, bestAcc: 0 };
    document.getElementById('fossil-miner-best').innerText = `TOP SCORE: $${fossilMinerStats.bestScore} | ${fossilMinerStats.bestAcc}% ACC`;

    const mathTanksStats = profile.games.math_tanks || { bestScore: 0, bestAcc: 0 };
    document.getElementById('math-tanks-best').innerText = `TOP SCORE: ${mathTanksStats.bestScore} PTS | ${mathTanksStats.bestAcc}% ACC`;

    const sparkDashStats = profile.games.spark_dash || { bestScore: 0, bestAcc: 0 };
    document.getElementById('spark-dash-best').innerText = `TOP SCORE: ${sparkDashStats.bestScore} PTS`;

    const MASTERY_CARDS = [
        ['spark_dash', 'spark-dash-mastery'],
        ['plane', 'plane-mastery'],
        ['dino', 'dino-mastery'],
        ['astro_math', 'math-mastery'],
        ['math_tanks', 'math-tanks-mastery'],
        ['word_quest', 'quest-mastery'],
        ['fraction_dash', 'pizza-mastery'],
        ['science_explorer', 'sci-mastery'],
        ['fossil_miner', 'fossil-miner-mastery'],
        ['life_math', 'life-mastery'],
        ['castle_siege', 'castle-mastery'],
        ['logic_patterns', 'logic-mastery'],
        ['star_market', 'market-mastery'],
        ['story_detective', 'detective-mastery'],
        ['us_states', 'us-states-mastery'],
        ['spelling_bee', 'spelling-bee-mastery']
    ];
    MASTERY_CARDS.forEach(([gameId, elId]) => renderMasteryRow(document.getElementById(elId), gameId));

    renderPracticeLauncher(document.getElementById('hub-practice-banner'), profile.missedLog || [], true);
    renderHubAdaptiveBadges(profile);
    renderTrophyPreviewStrip(profile);
    renderDailyQuests();
}

const QUEST_GAME_META = {
    plane: { name: 'Neon Plane Typing', icon: '🌌', href: 'games/plane-game/index.html' },
    dino: { name: 'Dinosaur Adventure', icon: '🦕', href: 'games/dino-game/index.html' },
    astro_math: { name: 'Astro Math Defense', icon: '🧮', href: 'games/astro-math/index.html' },
    word_quest: { name: 'Word Quest', icon: '📖', href: 'games/word-quest/index.html' },
    fraction_dash: { name: 'Fraction Pizza Dash', icon: '🍕', href: 'games/fraction-dash/index.html' },
    science_explorer: { name: 'Science Explorer', icon: '🔬', href: 'games/science-explorer/index.html' },
    fossil_miner: { name: 'Fossil Miner', icon: '⛏️', href: 'games/fossil-miner/index.html' },
    life_math: { name: 'Time, Money & Area Dash', icon: '⏰', href: 'games/life-math/index.html' },
    castle_siege: { name: 'Castle Siege', icon: '🏰', href: 'games/castle-siege/index.html' },
    logic_patterns: { name: 'Pattern Factory', icon: '⚙️', href: 'games/logic-patterns/index.html' },
    star_market: { name: 'Star Market', icon: '🛸', href: 'games/star-market/index.html' },
    story_detective: { name: 'Story Detective', icon: '🔍', href: 'games/story-detective/index.html' },
    us_states: { name: 'US 50 States & Capitals', icon: '🗺️', href: 'games/us-states/index.html' },
    spelling_bee: { name: 'Spelling Bee', icon: '🐝', href: 'games/spelling-bee/index.html' },
    math_tanks: { name: 'Math Tanks', icon: '🛡️', href: 'games/math-tanks/index.html' },
    spark_dash: { name: 'Spark Dash', icon: '⚡', href: 'games/spark-dash/index.html' }
};

const QUEST_SLOT_LABELS = ['ELA & Typing', 'Math', 'STEM / Accuracy'];

function getQuestLaunchMeta(quest) {
    if (quest && quest.targetGame && QUEST_GAME_META[quest.targetGame]) {
        return QUEST_GAME_META[quest.targetGame];
    }
    if (quest && Array.isArray(quest.targetGames)) {
        for (let i = 0; i < quest.targetGames.length; i++) {
            if (QUEST_GAME_META[quest.targetGames[i]]) return QUEST_GAME_META[quest.targetGames[i]];
        }
    }
    return QUEST_GAME_META.science_explorer;
}

function buildGameHref(baseHref, isPractice, isMission) {
    const params = new URLSearchParams();
    if (isPractice) params.set('practice', 'missed');
    if (activeGrade === '3' || activeGrade === '4' || activeGrade === '5') {
        params.set('grade', activeGrade);
    }
    if (isMission) params.set('mission', '1');
    const qs = params.toString();
    return qs ? `${baseHref}?${qs}` : baseHref;
}

function createSpotlightInfo({ icon, tag, reward, title, desc }) {
    const info = document.createElement('div');
    info.className = 'spotlight-info';

    const iconEl = document.createElement('div');
    iconEl.className = 'spotlight-icon';
    iconEl.textContent = icon;

    const textWrap = document.createElement('div');
    if (tag || reward) {
        const titleRow = document.createElement('div');
        titleRow.className = 'spotlight-title-row';
        if (tag) {
            const tagEl = document.createElement('span');
            tagEl.className = 'spotlight-tag';
            tagEl.textContent = tag;
            titleRow.appendChild(tagEl);
        }
        if (reward) {
            const rewardEl = document.createElement('span');
            rewardEl.className = 'spotlight-reward';
            rewardEl.textContent = reward;
            titleRow.appendChild(rewardEl);
        }
        textWrap.appendChild(titleRow);
    }

    const titleEl = document.createElement('h2');
    titleEl.className = 'spotlight-title';
    titleEl.textContent = title;

    const descEl = document.createElement('p');
    descEl.className = 'spotlight-desc';
    descEl.textContent = desc;

    textWrap.appendChild(titleEl);
    textWrap.appendChild(descEl);
    info.appendChild(iconEl);
    info.appendChild(textWrap);
    return info;
}

function renderDailyQuests() {
    if (!window.ArcadeProfile || !window.ArcadeProfile.getDailyQuests) return;
    const panel = document.getElementById('daily-quests-panel');
    const meterEl = document.getElementById('quest-meter');
    const mainEl = document.getElementById('spotlight-main');
    const listEl = document.getElementById('quest-list');
    if (!panel || !meterEl || !mainEl || !listEl) return;

    const dq = window.ArcadeProfile.getDailyQuests();
    const quests = dq.quests || [];
    const doneCount = dq.completedCount || 0;
    const allDone = quests.length > 0 && doneCount >= quests.length;
    const smartTarget = window.ArcadeProfile.getSmartReviewTarget
        ? window.ArcadeProfile.getSmartReviewTarget()
        : null;
    const smartMeta = (smartTarget && QUEST_GAME_META[smartTarget.gameId])
        ? QUEST_GAME_META[smartTarget.gameId]
        : null;

    panel.classList.toggle('all-done', allDone);

    // 3-dot progress meter
    const dots = meterEl.querySelectorAll('.quest-dot');
    dots.forEach((dot, idx) => {
        dot.classList.toggle('done', Boolean(quests[idx] && quests[idx].done));
    });
    const meterText = document.getElementById('quest-meter-text');
    if (meterText) {
        meterText.textContent = allDone
            ? `${doneCount}/${quests.length} · Chest Claimed! 🌟`
            : `${doneCount}/${quests.length} · +3 ⭐ Chest`;
    }

    // Primary "Up Next" CTA + Smart Review routing
    mainEl.innerHTML = '';
    const nextQuest = quests.find(q => !q.done);
    if (nextQuest) {
        const meta = getQuestLaunchMeta(nextQuest);
        const isPracticeQuest = nextQuest.practice === 'missed';
        const sameAsSmartTarget = Boolean(isPracticeQuest && smartTarget && nextQuest.targetGame === smartTarget.gameId);

        const info = createSpotlightInfo({
            icon: isPracticeQuest ? '🎯' : meta.icon,
            tag: isPracticeQuest ? 'Smart Review' : 'Up Next',
            reward: `+${nextQuest.reward || 2} ⭐`,
            title: nextQuest.title,
            desc: nextQuest.desc
        });

        const actions = document.createElement('div');
        actions.className = 'spotlight-actions';

        const cta = document.createElement('a');
        cta.className = 'spotlight-cta grade-aware-link';
        cta.dataset.baseHref = meta.href;
        cta.dataset.mission = '1';
        if (isPracticeQuest) cta.dataset.practice = 'missed';
        cta.href = buildGameHref(meta.href, isPracticeQuest, true);
        const missionLabel = doneCount === 0
            ? 'Start Daily Mission →'
            : `Continue Daily Mission (${doneCount}/${quests.length}) →`;
        if (sameAsSmartTarget) {
            cta.id = 'spotlight-smart-review';
            cta.textContent = `🎯 ${missionLabel}`;
            cta.title = `Daily Mission Stop ${doneCount + 1}/${quests.length}: Review ${smartTarget.count} missed item${smartTarget.count === 1 ? '' : 's'} in ${meta.name}`;
        } else {
            cta.id = 'spotlight-daily-mission';
            cta.textContent = `🚀 ${missionLabel}`;
            cta.title = `Daily Mission Stop ${doneCount + 1}/${quests.length}: ${meta.name}`;
        }
        actions.appendChild(cta);

        if (smartTarget && smartMeta && !sameAsSmartTarget) {
            const srLink = document.createElement('a');
            srLink.id = 'spotlight-smart-review';
            srLink.className = 'smart-review-link grade-aware-link';
            srLink.dataset.baseHref = smartMeta.href;
            srLink.dataset.practice = 'missed';
            srLink.href = buildGameHref(smartMeta.href, true);
            srLink.textContent = `🎯 Smart Review (${smartTarget.total})`;
            srLink.title = `Review ${smartTarget.count} missed item${smartTarget.count === 1 ? '' : 's'} in ${smartMeta.name}`;
            actions.appendChild(srLink);
        }

        mainEl.appendChild(info);
        mainEl.appendChild(actions);
    } else if (smartTarget && smartMeta) {
        const info = createSpotlightInfo({
            icon: '🎯',
            tag: 'Smart Review',
            title: `All 3 Quests Done — Review ${smartMeta.name}!`,
            desc: `Daily Chest (+3 ⭐) claimed! Practice ${smartTarget.total} missed item${smartTarget.total === 1 ? '' : 's'} starting with ${smartMeta.name} (${smartTarget.count}).`
        });

        const cta = document.createElement('a');
        cta.id = 'spotlight-smart-review';
        cta.className = 'spotlight-cta smart-review-cta grade-aware-link';
        cta.dataset.baseHref = smartMeta.href;
        cta.dataset.practice = 'missed';
        cta.href = buildGameHref(smartMeta.href, true);
        cta.textContent = `🎯 SMART REVIEW (${smartTarget.total}) →`;
        cta.title = `Review ${smartTarget.count} missed item${smartTarget.count === 1 ? '' : 's'} in ${smartMeta.name}`;

        mainEl.appendChild(info);
        mainEl.appendChild(cta);
    } else {
        const info = createSpotlightInfo({
            icon: '🎉',
            title: 'All 3 Daily Quests Complete!',
            desc: 'You claimed the +3 ⭐ Daily Chest and unlocked Daily Hero. Pick any game below for bonus practice!'
        });
        mainEl.appendChild(info);
    }

    // Expandable "View All 3" drawer
    listEl.innerHTML = '';
    quests.forEach((q, idx) => {
        const meta = getQuestLaunchMeta(q);
        const isPracticeQuest = q.practice === 'missed';
        const card = document.createElement('div');
        card.className = `quest-card${q.done ? ' done' : ''}`;

        const top = document.createElement('div');
        top.className = 'quest-card-top';
        const slotSpan = document.createElement('span');
        slotSpan.textContent = isPracticeQuest ? 'Smart Review' : (QUEST_SLOT_LABELS[q.slot] || QUEST_SLOT_LABELS[idx] || 'Daily Quest');
        const rewardSpan = document.createElement('span');
        rewardSpan.textContent = q.done ? '✓ Done' : `+${q.reward || 2} ⭐`;
        top.appendChild(slotSpan);
        top.appendChild(rewardSpan);

        const title = document.createElement('div');
        title.className = 'quest-card-title';
        title.textContent = `${isPracticeQuest ? '🎯' : meta.icon} ${q.title}`;

        const desc = document.createElement('div');
        desc.className = 'quest-card-desc';
        desc.textContent = q.desc;

        card.appendChild(top);
        card.appendChild(title);
        card.appendChild(desc);

        if (q.done) {
            const donePill = document.createElement('span');
            donePill.className = 'quest-done-pill';
            donePill.textContent = `✓ Completed (+${q.reward || 2} ⭐)`;
            card.appendChild(donePill);
        } else {
            const link = document.createElement('a');
            link.className = 'quest-launch-link grade-aware-link';
            link.dataset.baseHref = meta.href;
            link.dataset.mission = '1';
            if (isPracticeQuest) link.dataset.practice = 'missed';
            link.href = buildGameHref(meta.href, isPracticeQuest, true);
            link.textContent = isPracticeQuest ? `Smart Review ${meta.name} →` : `Launch ${meta.name} →`;
            card.appendChild(link);
        }

        listEl.appendChild(card);
    });
}

const questDrawerToggle = document.getElementById('quest-drawer-toggle');
const questDrawer = document.getElementById('quest-drawer');
if (questDrawerToggle && questDrawer) {
    questDrawerToggle.addEventListener('click', () => {
        const isOpen = questDrawer.classList.toggle('open');
        questDrawerToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        questDrawer.setAttribute('aria-hidden', isOpen ? 'false' : 'true');
        questDrawerToggle.textContent = isOpen ? 'Hide All 3 ▴' : 'View All 3 ▾';
    });
}

const RANK_MEDAL = { bronze: '🥉', silver: '🥈', gold: '🥇' };

function renderMasteryRow(container, gameId) {
    if (!container || !window.ArcadeProfile || !window.ArcadeProfile.getMasteryRanks) return;
    const ranks = window.ArcadeProfile.getMasteryRanks(gameId);
    container.innerHTML = '';
    ['3', '4', '5'].forEach(g => {
        const rank = ranks[g];
        const chip = document.createElement('span');
        chip.className = `mastery-chip${rank ? ` rank-${rank}` : ''}${activeGrade === g ? ' active-grade' : ''}`;
        chip.dataset.grade = g;
        chip.textContent = rank ? `G${g} ${RANK_MEDAL[rank]}` : `G${g} —`;
        chip.title = rank ? `Grade ${g}: ${rank.toUpperCase()} Mastery` : `Grade ${g}: Complete a run with 70%+ accuracy to earn a medal`;
        container.appendChild(chip);
    });
}

const PRACTICE_GAME_MAP = {
    plane: { name: 'Neon Plane', icon: '🌌', href: 'games/plane-game/index.html?practice=missed' },
    dino: { name: 'Dino Typing', icon: '🦕', href: 'games/dino-game/index.html?practice=missed' },
    astro_math: { name: 'Astro Math', icon: '🧮', href: 'games/astro-math/index.html?practice=missed' },
    word_quest: { name: 'Word Quest', icon: '📖', href: 'games/word-quest/index.html?practice=missed' },
    fraction_dash: { name: 'Fraction Pizza', icon: '🍕', href: 'games/fraction-dash/index.html?practice=missed' },
    science_explorer: { name: 'Science Explorer', icon: '🔬', href: 'games/science-explorer/index.html?practice=missed' },
    fossil_miner: { name: 'Fossil Miner', icon: '⛏️', href: 'games/fossil-miner/index.html?practice=missed' },
    life_math: { name: 'Time, Money & Area', icon: '⏰', href: 'games/life-math/index.html?practice=missed' },
    castle_siege: { name: 'Castle Siege', icon: '🏰', href: 'games/castle-siege/index.html?practice=missed' },
    logic_patterns: { name: 'Pattern Factory', icon: '⚙️', href: 'games/logic-patterns/index.html?practice=missed' },
    star_market: { name: 'Star Market', icon: '🛸', href: 'games/star-market/index.html?practice=missed' },
    story_detective: { name: 'Story Detective', icon: '🔍', href: 'games/story-detective/index.html?practice=missed' },
    us_states: { name: 'US 50 States & Capitals', icon: '🗺️', href: 'games/us-states/index.html?practice=missed' },
    spelling_bee: { name: 'Spelling Bee', icon: '🐝', href: 'games/spelling-bee/index.html?practice=missed' },
    math_tanks: { name: 'Math Tanks', icon: '🛡️', href: 'games/math-tanks/index.html?practice=missed' },
    spark_dash: { name: 'Spark Dash', icon: '⚡', href: 'games/spark-dash/index.html?practice=missed' }
};

function renderPracticeLauncher(container, missedLog, isBanner) {
    if (!container) return;
    const counts = {};
    (missedLog || []).forEach(entry => {
        if (entry && PRACTICE_GAME_MAP[entry.game]) {
            counts[entry.game] = (counts[entry.game] || 0) + 1;
        }
    });
    const entries = Object.entries(counts);
    container.innerHTML = '';
    if (entries.length === 0) {
        if (isBanner) container.classList.remove('active');
        return;
    }
    if (isBanner) container.classList.add('active');
    const label = document.createElement('span');
    label.className = 'practice-banner-label';
    label.textContent = '🎯 Practice Missed Items:';
    container.appendChild(label);
    entries.forEach(([gameId, cnt]) => {
        const meta = PRACTICE_GAME_MAP[gameId];
        const a = document.createElement('a');
        a.className = 'practice-link-btn';
        a.href = meta.href;
        a.textContent = `${meta.icon} ${meta.name} (${cnt})`;
        container.appendChild(a);
    });
}

let showAllReportSkills = false;

function getReportGradeFilter() {
    return (activeGrade === '3' || activeGrade === '4' || activeGrade === '5') ? activeGrade : null;
}

function isSkillFastTrackQualifying(skillId, profile, gradeFilter) {
    if (!window.ArcadeProfile || !window.ArcadeProfile.isFastTrackActive) return false;
    if (!profile || !profile.settings || !profile.settings.fastTrack) return false;
    const grades = gradeFilter ? [gradeFilter] : ['3', '4', '5'];
    return grades.some(g => window.ArcadeProfile.isFastTrackActive(skillId, g, { profile }));
}

function isSkillWeakForProfile(skillId, profile, gradeFilter) {
    if (!window.ArcadeProfile || !window.ArcadeProfile.getSkillPerformance) return false;
    const perf = window.ArcadeProfile.getSkillPerformance(skillId, { profile, grade: gradeFilter });
    return perf && perf.status === 'weak';
}

function renderHubAdaptiveBadges(profileInput) {
    const containers = document.querySelectorAll('.card-adaptive-row[data-adaptive-for]');
    if (!containers.length) return;
    const skillsApi = window.ArcadeSkills;
    const profileApi = window.ArcadeProfile;
    if (!skillsApi || !Array.isArray(skillsApi.SKILLS) || !profileApi || !profileApi.getSkillPerformance) {
        containers.forEach(el => { el.innerHTML = ''; });
        return;
    }
    const profile = profileInput || profileApi.loadProfile();
    const gradeFilter = getReportGradeFilter();
    const wfOn = Boolean(profile.settings && profile.settings.weaknessFocus);
    const ftOn = Boolean(profile.settings && profile.settings.fastTrack);

    containers.forEach(el => {
        el.innerHTML = '';
        const gameId = el.dataset.adaptiveFor;
        if (!gameId) return;
        const linkedSkills = skillsApi.SKILLS.filter(s => Array.isArray(s.games) && s.games.includes(gameId));
        if (!linkedSkills.length) return;

        if (wfOn && linkedSkills.some(s => isSkillWeakForProfile(s.id, profile, null))) {
            const badge = document.createElement('span');
            badge.className = 'adaptive-badge focus-pick';
            badge.textContent = '🎯 Focus Pick';
            badge.title = 'Recommended extra practice based on current skill accuracy';
            el.appendChild(badge);
        }
        if (ftOn && linkedSkills.some(s => isSkillFastTrackQualifying(s.id, profile, gradeFilter))) {
            const badge = document.createElement('span');
            badge.className = 'adaptive-badge fast-track';
            badge.textContent = 'Fast Track ⚡';
            badge.title = 'Includes next-grade or challenge-tier questions for strong skills';
            el.appendChild(badge);
        }
    });
}

function createSkillStatusBadge(status) {
    const map = {
        strong: ['Strong', 'skill-badge-strong'],
        developing: ['Developing', 'skill-badge-dev'],
        weak: ['Needs Practice', 'skill-badge-weak'],
        unrated: ['Not Yet Rated', 'skill-badge-unrated']
    };
    const [label, cls] = map[status] || map.unrated;
    const span = document.createElement('span');
    span.className = `skill-badge ${cls}`;
    span.textContent = label;
    return span;
}

function createSkillTrendEl(trend, delta) {
    const span = document.createElement('span');
    if (!trend) {
        span.className = 'skill-trend skill-trend-none';
        span.textContent = '—';
        span.title = 'Needs 4+ sessions to detect trend';
        return span;
    }
    const rounded = Math.round(Number(delta) || 0);
    if (trend === 'improving') {
        span.className = 'skill-trend skill-trend-up';
        span.textContent = `↗ Improving (+${rounded}%)`;
    } else if (trend === 'declining') {
        span.className = 'skill-trend skill-trend-down';
        span.textContent = `↘ Declining (${rounded}%)`;
    } else {
        span.className = 'skill-trend skill-trend-flat';
        span.textContent = '→ Steady';
    }
    return span;
}

const expandedReportSkills = new Set();

function getCatalogStandardsForSkill(skillId, gradeFilter) {
    const cat = window.ArcadeDB && window.ArcadeDB.standardsCatalog;
    const list = (cat && Array.isArray(cat.standards)) ? cat.standards : [];
    const gNum = gradeFilter ? Number(gradeFilter) : null;
    return list.filter((entry) => {
        if (!entry || entry.skillId !== skillId) return false;
        if (!gNum) return true;
        return Array.isArray(entry.grades) ? entry.grades.includes(gNum) : entry.grade === gNum;
    });
}

function renderReportTriageBoard(profile) {
    const skillsApi = window.ArcadeSkills;
    const profileApi = window.ArcadeProfile;
    const skillsList = (skillsApi && Array.isArray(skillsApi.SKILLS)) ? skillsApi.SKILLS : [];
    const gradeFilter = getReportGradeFilter();
    const activeUser = profileApi.getActiveUser ? profileApi.getActiveUser() : 'Guest';
    const equippedAvatar = profileApi.getEquippedAvatar ? profileApi.getEquippedAvatar(profile) : null;
    const studentPill = document.getElementById('rep-student-pill');
    if (studentPill) {
        studentPill.textContent = `${equippedAvatar ? equippedAvatar.icon : '👤'} ${activeUser}${gradeFilter ? ` (Grade ${gradeFilter})` : ' (All Grades)'}`;
    }

    const enriched = skillsList.map(s => {
        const perf = profileApi.getSkillPerformance
            ? profileApi.getSkillPerformance(s.id, { profile, grade: gradeFilter })
            : { status: 'unrated', trend: null, accuracy: null, delta: null, total: 0, sessions: 0 };
        const ftActive = isSkillFastTrackQualifying(s.id, profile, gradeFilter);
        const priorityGameId = (Array.isArray(s.games) && s.games[0]) || null;
        const gameMeta = priorityGameId && QUEST_GAME_META[priorityGameId] ? QUEST_GAME_META[priorityGameId] : null;
        return {
            ...s,
            perf,
            ftActive,
            href: gameMeta ? buildGameHref(gameMeta.href, false) : null,
            gameName: gameMeta ? gameMeta.name : null
        };
    });

    const weak = enriched.filter(s => s.perf.status === 'weak');
    const strong = enriched.filter(s => s.perf.status === 'strong');
    const dev = enriched.filter(s => s.perf.status === 'developing');
    const ratedCount = enriched.filter(s => s.perf.status !== 'unrated').length;
    const ftCount = enriched.filter(s => s.ftActive).length;
    const skillSessions = enriched.reduce((m, s) => Math.max(m, s.perf.sessions || 0), 0);
    const earlyBannerSessions = Math.min(2, skillSessions);

    const earlyBanner = document.getElementById('rep-early-banner');
    if (earlyBanner) {
        earlyBanner.innerHTML = '';
        if (ratedCount === 0) {
            earlyBanner.hidden = false;
            const title = document.createElement('div');
            title.className = 'report-early-title';
            title.textContent = `🌱 Building Your Learning Map (${earlyBannerSessions}/2 sessions)`;
            const desc = document.createElement('div');
            desc.className = 'report-early-desc';
            desc.textContent = 'Play at least 10 questions across 2 sessions in any skill to unlock Strengths, Weaknesses, and Trends. No skill is flagged weak until then!';
            earlyBanner.appendChild(title);
            earlyBanner.appendChild(desc);
        } else {
            earlyBanner.hidden = true;
        }
    }

    const weakHeading = document.getElementById('rep-weak-heading');
    if (weakHeading) weakHeading.textContent = `🎯 Needs a Boost (${weak.length})`;
    const weakList = document.getElementById('rep-weak-list');
    if (weakList) {
        weakList.innerHTML = '';
        if (weak.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'report-triage-empty';
            empty.textContent = 'No weak skills flagged right now.';
            weakList.appendChild(empty);
        } else {
            weak.forEach(s => {
                const row = document.createElement('div');
                row.className = 'report-triage-item';
                const info = document.createElement('div');
                const name = document.createElement('div');
                name.className = 'report-triage-item-title';
                name.textContent = s.label;
                const meta = document.createElement('div');
                meta.className = 'report-triage-item-meta';
                const sessLabel = `${s.perf.sessions} session${s.perf.sessions === 1 ? '' : 's'}`;
                meta.appendChild(document.createTextNode(`${s.perf.accuracy !== null ? `${s.perf.accuracy}%` : '—'} · ${sessLabel} · `));
                meta.appendChild(createSkillTrendEl(s.perf.trend, s.perf.delta));
                info.appendChild(name);
                info.appendChild(meta);
                row.appendChild(info);

                if (s.href) {
                    const link = document.createElement('a');
                    link.className = 'arcade-btn report-practice-btn';
                    link.href = s.href;
                    link.textContent = 'Practice';
                    link.title = s.gameName ? `Practice in ${s.gameName}` : 'Practice this skill';
                    row.appendChild(link);
                }
                weakList.appendChild(row);
            });
        }
    }

    const strongHeading = document.getElementById('rep-strong-heading');
    if (strongHeading) strongHeading.textContent = `🌟 Thriving & Fast Track (${strong.length})`;
    const strongList = document.getElementById('rep-strong-list');
    if (strongList) {
        strongList.innerHTML = '';
        if (strong.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'report-triage-empty';
            empty.textContent = 'Complete 2+ sessions with 85%+ accuracy to unlock Strengths.';
            strongList.appendChild(empty);
        } else {
            strong.forEach(s => {
                const row = document.createElement('div');
                row.className = 'report-triage-item';
                const info = document.createElement('div');
                const name = document.createElement('div');
                name.className = 'report-triage-item-title';
                name.textContent = s.ftActive ? `${s.label} ⚡` : s.label;
                const meta = document.createElement('div');
                meta.className = 'report-triage-item-meta';
                meta.appendChild(document.createTextNode(`${s.perf.accuracy !== null ? `${s.perf.accuracy}%` : '—'} · `));
                meta.appendChild(createSkillTrendEl(s.perf.trend, s.perf.delta));
                info.appendChild(name);
                info.appendChild(meta);
                row.appendChild(info);
                row.appendChild(createSkillStatusBadge(s.perf.status));
                strongList.appendChild(row);
            });
        }
    }

    const wfOn = Boolean(profile.settings && profile.settings.weaknessFocus);
    const ftOn = Boolean(profile.settings && profile.settings.fastTrack);
    const wfBtn = document.getElementById('rep-toggle-wf');
    const ftBtn = document.getElementById('rep-toggle-ft');
    if (wfBtn) wfBtn.setAttribute('aria-checked', wfOn ? 'true' : 'false');
    if (ftBtn) ftBtn.setAttribute('aria-checked', ftOn ? 'true' : 'false');

    const wfImpact = document.getElementById('rep-wf-impact');
    if (wfImpact) {
        if (!wfOn) {
            wfImpact.textContent = 'Off: Uniform skill mix across all games';
        } else if (weak.length === 0) {
            wfImpact.textContent = 'Active: Ready — no weak skills flagged right now';
        } else {
            const shown = weak.slice(0, 3).map(s => s.label).join(', ');
            const extra = weak.length > 3 ? ` +${weak.length - 3} more` : '';
            wfImpact.textContent = `Active: Boosting ${shown}${extra}`;
        }
    }

    const ftImpact = document.getElementById('rep-ft-impact');
    if (ftImpact) {
        if (!ftOn) {
            ftImpact.textContent = 'Off: Standard active-grade questions only';
        } else if (ftCount > 0) {
            ftImpact.textContent = `Active: ${ftCount} skill${ftCount === 1 ? '' : 's'} qualify for Fast Track ⚡`;
        } else {
            ftImpact.textContent = 'Active: Reach 85%+ across 2 sessions in a skill to unlock';
        }
    }

    const summaryEl = document.getElementById('rep-skills-summary');
    if (summaryEl) {
        summaryEl.textContent = `All ${enriched.length} Skill Areas (${ratedCount} rated · ${dev.length} developing)`;
    }

    const toggleAllBtn = document.getElementById('rep-toggle-all-skills');
    const tableWrap = document.getElementById('rep-skills-table-wrap');
    if (toggleAllBtn && tableWrap) {
        toggleAllBtn.textContent = showAllReportSkills ? 'Hide Full Breakdown' : 'Show Full Breakdown';
        toggleAllBtn.setAttribute('aria-expanded', showAllReportSkills ? 'true' : 'false');
        tableWrap.classList.toggle('hidden', !showAllReportSkills);
    }

    const tbody = document.getElementById('rep-skills-tbody');
    if (tbody) {
        tbody.innerHTML = '';
        enriched.forEach(s => {
            const tr = document.createElement('tr');
            const mappedStandards = getCatalogStandardsForSkill(s.id, gradeFilter);
            const isExpanded = expandedReportSkills.has(s.id);

            const tdSkill = document.createElement('td');
            const strongEl = document.createElement('strong');
            strongEl.textContent = s.ftActive ? `${s.label} ⚡` : s.label;
            tdSkill.appendChild(strongEl);
            if (mappedStandards.length > 0) {
                const toggleStdBtn = document.createElement('button');
                toggleStdBtn.type = 'button';
                toggleStdBtn.className = 'report-std-toggle';
                toggleStdBtn.setAttribute('aria-expanded', isExpanded ? 'true' : 'false');
                toggleStdBtn.textContent = `${isExpanded ? '▾' : '▸'} ${mappedStandards.length} stds`;
                toggleStdBtn.addEventListener('click', () => {
                    if (expandedReportSkills.has(s.id)) expandedReportSkills.delete(s.id);
                    else expandedReportSkills.add(s.id);
                    renderReportTriageBoard(profile);
                });
                tdSkill.appendChild(toggleStdBtn);
            }

            const tdSubject = document.createElement('td');
            tdSubject.style.color = 'var(--arcade-muted)';
            tdSubject.textContent = s.subject;

            const tdAcc = document.createElement('td');
            tdAcc.textContent = s.perf.accuracy !== null ? `${s.perf.accuracy}% (${s.perf.total}q)` : '—';

            const tdStatus = document.createElement('td');
            tdStatus.appendChild(createSkillStatusBadge(s.perf.status));

            const tdTrend = document.createElement('td');
            tdTrend.appendChild(createSkillTrendEl(s.perf.trend, s.perf.delta));

            tr.appendChild(tdSkill);
            tr.appendChild(tdSubject);
            tr.appendChild(tdAcc);
            tr.appendChild(tdStatus);
            tr.appendChild(tdTrend);
            tbody.appendChild(tr);

            if (isExpanded && mappedStandards.length > 0) {
                const detailTr = document.createElement('tr');
                detailTr.className = 'report-standards-row';
                const detailTd = document.createElement('td');
                detailTd.colSpan = 5;
                const listEl = document.createElement('div');
                listEl.className = 'report-std-list';
                mappedStandards.forEach((std) => {
                    const row = document.createElement('div');
                    row.className = 'report-std-item';

                    const left = document.createElement('span');
                    const codeSpan = document.createElement('span');
                    codeSpan.className = 'report-std-code';
                    codeSpan.textContent = std.code;
                    left.appendChild(codeSpan);
                    left.appendChild(document.createTextNode(std.shortTitle));

                    const right = document.createElement('span');
                    right.className = 'report-std-meta';
                    const stdStat = profileApi.getStandardStats
                        ? profileApi.getStandardStats(std.code, { profile })
                        : { attempts: 0, correct: 0, accuracy: null };
                    if (stdStat.attempts > 0) {
                        right.textContent = `${stdStat.accuracy}% (${stdStat.correct}/${stdStat.attempts})`;
                    } else if (s.perf.accuracy !== null) {
                        right.textContent = `${s.perf.accuracy}% (via skill)`;
                    } else {
                        right.textContent = 'Not yet practiced';
                    }

                    row.appendChild(left);
                    row.appendChild(right);
                    listEl.appendChild(row);
                });
                detailTd.appendChild(listEl);
                detailTr.appendChild(detailTd);
                tbody.appendChild(detailTr);
            }
        });
    }
}

function renderReportModal() {
    const profile = window.ArcadeProfile.loadProfile();
    const catalog = window.ArcadeProfile.BADGE_CATALOG;

    renderReportTriageBoard(profile);

    const stickerCatalog = Array.isArray(window.ArcadeProfile.STICKER_CATALOG) ? window.ArcadeProfile.STICKER_CATALOG : [];
    const stickerCount = Array.isArray(profile.stickers) ? profile.stickers.length : 0;

    document.getElementById('rep-stars').innerText = profile.stars;
    document.getElementById('rep-sessions').innerText = profile.sessions.count || 0;
    document.getElementById('rep-streak').innerText = `${profile.streak.count || 0}d`;
    document.getElementById('rep-quests').innerText = profile.questsCompleted || 0;
    document.getElementById('rep-badges').innerText = `${profile.badges.length}/${catalog.length}`;
    const repStickers = document.getElementById('rep-stickers');
    if (repStickers) repStickers.innerText = `${stickerCount}/${stickerCatalog.length}`;

    if (window.ArcadeProfile.computeExplorerRank) {
        const rank = window.ArcadeProfile.computeExplorerRank(profile);
        renderRankProgress(rank, {
            labelEl: document.getElementById('rep-rank-name'),
            xpEl: document.getElementById('rep-rank-xp'),
            barEl: document.getElementById('rep-rank-bar'),
            fillEl: document.getElementById('rep-rank-bar-fill'),
            xpText: rank.isMaxRank
                ? `${rank.xp} XP · Max Rank Reached!`
                : `${rank.xp} / ${rank.nextXp} XP · Next: ${rank.nextRankName}`
        });
    }

    const gamesSummary = document.getElementById('rep-games-summary');
    const gameEntries = Object.entries(profile.games || {});
    gamesSummary.innerHTML = '';
    if (gameEntries.length === 0) {
        gamesSummary.innerText = 'No unified sessions recorded yet. Play a game to start tracking!';
    } else {
        gameEntries.forEach(([id, g]) => {
            const row = document.createElement('div');
            const title = document.createElement('strong');
            title.textContent = String(id).toUpperCase();
            row.appendChild(document.createTextNode('• '));
            row.appendChild(title);
            const plays = Number(g && g.plays) || 0;
            const bestScore = Number(g && g.bestScore) || 0;
            const bestWpm = Number(g && g.bestWpm) || 0;
            const bestAcc = Number(g && g.bestAcc) || 0;
            const ranks = window.ArcadeProfile.getMasteryRanks ? window.ArcadeProfile.getMasteryRanks(id) : {};
            const rankStr = ['3', '4', '5'].filter(gr => ranks[gr]).map(gr => `G${gr} ${RANK_MEDAL[ranks[gr]]}`).join(' ');
            row.appendChild(document.createTextNode(`: ${plays} plays | Best Score: ${bestScore} | Best WPM: ${bestWpm} | Best Acc: ${bestAcc}%${rankStr ? ` | ${rankStr}` : ''}`));
            gamesSummary.appendChild(row);
        });
    }

    const missedEl = document.getElementById('rep-missed-list');
    missedEl.innerHTML = '';
    if (!profile.missedLog || profile.missedLog.length === 0) {
        missedEl.innerHTML = '<span style="color: var(--arcade-muted); font-size: 0.9rem;">No missed items logged yet.</span>';
    } else {
        profile.missedLog.slice(0, 12).forEach(entry => {
            const chip = document.createElement('span');
            chip.className = 'missed-chip';
            chip.innerText = `${entry.item} (${entry.count}×)`;
            missedEl.appendChild(chip);
        });
    }

    let repPractice = document.getElementById('rep-practice-row');
    if (!repPractice && missedEl.parentElement) {
        repPractice = document.createElement('div');
        repPractice.id = 'rep-practice-row';
        repPractice.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:10px;';
        missedEl.insertAdjacentElement('afterend', repPractice);
    }
    renderPracticeLauncher(repPractice, profile.missedLog || [], false);
}

// Subject & Grade filter tabs + deep-link ?grade=
const GRADE6_PILOT_GAMES = new Set(['astro_math', 'star_market', 'word_quest', 'science_explorer']);
let activeSubject = 'all';
let activeGrade = 'all';

function syncGrade6EntitlementUI() {
    const g6Key = window.ArcadeProfile && window.ArcadeProfile.PAID_FEATURE_KEYS
        ? window.ArcadeProfile.PAID_FEATURE_KEYS.GRADE6_PLUS
        : null;
    const hasG6 = Boolean(g6Key && typeof window.ArcadeProfile.hasEntitlement === 'function' && window.ArcadeProfile.hasEntitlement(g6Key));
    const g6Tab = document.getElementById('grade-tab-6');
    if (g6Tab) g6Tab.classList.toggle('hidden', !hasG6);
    if (!hasG6 && activeGrade === '6') {
        activeGrade = 'all';
        document.querySelectorAll('.grade-tab').forEach(b => b.classList.toggle('active', b.dataset.grade === 'all'));
    }
    document.querySelectorAll('#games-grid .card').forEach(card => {
        const gid = card.dataset.gameId || '';
        if (!GRADE6_PILOT_GAMES.has(gid)) return;
        const baseGrades = ['3', '4', '5'];
        if (hasG6) baseGrades.push('6');
        card.dataset.grades = baseGrades.join(',');
    });
}

function applyHubFilters() {
    syncGrade6EntitlementUI();
    document.querySelectorAll('#games-grid .card').forEach(card => {
        const grades = (card.dataset.grades || '').split(',');
        const subjects = (card.dataset.subject || 'all').split(',').map(s => s.trim()).filter(Boolean);
        const gradeOk = activeGrade === 'all' || grades.includes(activeGrade);
        const subjectOk = activeSubject === 'all' || subjects.includes(activeSubject);
        card.classList.toggle('hidden', !(gradeOk && subjectOk));
        const baseHref = card.dataset.baseHref || card.getAttribute('href').split('?')[0];
        card.setAttribute('href', buildGameHref(baseHref, false));
    });
    document.querySelectorAll('.grade-aware-link').forEach(link => {
        const baseHref = link.dataset.baseHref || link.getAttribute('href').split('?')[0];
        link.setAttribute('href', buildGameHref(baseHref, link.dataset.practice === 'missed', link.dataset.mission === '1'));
    });
    document.querySelectorAll('.mastery-chip[data-grade]').forEach(chip => {
        chip.classList.toggle('active-grade', chip.dataset.grade === activeGrade);
    });
    renderHubAdaptiveBadges();
}

document.querySelectorAll('.subject-tab').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.subject-tab').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        activeSubject = btn.dataset.subject || 'all';
        applyHubFilters();
    });
});

document.querySelectorAll('.grade-tab').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.grade-tab').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        activeGrade = btn.dataset.grade || 'all';
        applyHubFilters();
    });
});

// Parent PIN gate + Report modal wiring
const reportModal = document.getElementById('report-modal');
const pinModal = document.getElementById('pin-modal');
const pinTitle = document.getElementById('pin-modal-title');
const pinDesc = document.getElementById('pin-modal-desc');
const pinInput = document.getElementById('pin-modal-input');
const pinSubmit = document.getElementById('pin-modal-submit');
const pinStatus = document.getElementById('pin-modal-status');
const pinRecoveryWrap = document.getElementById('pin-recovery-wrap');
const pinRecoveryHttp = document.getElementById('pin-recovery-http');
const pinRecoveryLocal = document.getElementById('pin-recovery-local');
const pinLocalReset1 = document.getElementById('pin-local-reset-step1');
const pinLocalReset2 = document.getElementById('pin-local-reset-step2');

let parentPinVerifiedForReport = false;
let pinModalMode = 'verify';
let pendingPinAction = null;
let pinLockTimer = null;

function clearPinLockTimer() {
    if (pinLockTimer) {
        clearInterval(pinLockTimer);
        pinLockTimer = null;
    }
}

function refreshPinBar() {
    const hasPin = Boolean(window.ArcadeProfile && window.ArcadeProfile.hasParentPin && window.ArcadeProfile.hasParentPin());
    const statusEl = document.getElementById('rep-pin-status');
    const setBtn = document.getElementById('rep-set-pin-btn');
    const removeBtn = document.getElementById('rep-remove-pin-btn');
    if (statusEl) {
        statusEl.innerHTML = hasPin
            ? '🔒 Parent PIN: <strong>Enabled</strong> (protects report &amp; settings)'
            : '🔒 Parent PIN: <strong>Off</strong> (optional local lock)';
    }
    if (setBtn) setBtn.textContent = hasPin ? 'Change PIN' : 'Set PIN';
    if (removeBtn) removeBtn.classList.toggle('hidden', !hasPin);
}

function closePinModal() {
    clearPinLockTimer();
    pendingPinAction = null;
    if (pinInput) pinInput.value = '';
    if (pinStatus) {
        pinStatus.textContent = '';
        pinStatus.classList.remove('error');
    }
    if (pinLocalReset2) pinLocalReset2.classList.add('hidden');
    if (pinModal) {
        pinModal.classList.remove('active');
        pinModal.setAttribute('aria-hidden', 'true');
    }
}

function updatePinLockoutUI() {
    if (!window.ArcadeProfile || !window.ArcadeProfile.getParentPinStatus) return;
    const st = window.ArcadeProfile.getParentPinStatus();
    if (st.remainingLockSeconds > 0) {
        pinSubmit.disabled = true;
        pinStatus.textContent = `Too many failed attempts. Try again in ${st.remainingLockSeconds}s.`;
        pinStatus.classList.add('error');
    } else {
        pinSubmit.disabled = false;
        clearPinLockTimer();
    }
}

function openPinModal(mode, onSuccess) {
    pinModalMode = mode;
    pendingPinAction = onSuccess || null;
    pinInput.value = '';
    pinStatus.textContent = '';
    pinStatus.classList.remove('error');
    pinSubmit.disabled = false;
    if (pinLocalReset2) pinLocalReset2.classList.add('hidden');

    const isHttp = window.location.protocol === 'http:' || window.location.protocol === 'https:';
    if (mode === 'set') {
        pinTitle.textContent = '🔒 Set Parent PIN';
        pinDesc.textContent = 'Choose a 4 to 6 digit numeric PIN. Stored locally as a salted SHA-256 hash.';
        pinSubmit.textContent = 'Save PIN';
        pinRecoveryWrap.classList.add('hidden');
    } else {
        pinTitle.textContent = '🔒 Parent PIN Required';
        pinDesc.textContent = 'Enter your 4 to 6 digit Parent PIN to unlock adult settings and reports.';
        pinSubmit.textContent = 'Unlock';
        pinRecoveryWrap.classList.remove('hidden');
        pinRecoveryHttp.classList.toggle('hidden', !isHttp);
        pinRecoveryLocal.classList.toggle('hidden', isHttp);
        updatePinLockoutUI();
        const st = window.ArcadeProfile.getParentPinStatus();
        if (st.remainingLockSeconds > 0) {
            clearPinLockTimer();
            pinLockTimer = setInterval(updatePinLockoutUI, 1000);
        }
    }

    pinModal.classList.add('active');
    pinModal.setAttribute('aria-hidden', 'false');
    setTimeout(() => pinInput.focus(), 30);
}

function requireParentPin(action) {
    const hasPin = Boolean(window.ArcadeProfile && window.ArcadeProfile.hasParentPin && window.ArcadeProfile.hasParentPin());
    if (!hasPin || parentPinVerifiedForReport) {
        action();
        return;
    }
    openPinModal('verify', () => {
        parentPinVerifiedForReport = true;
        action();
    });
}

if (pinSubmit) {
    pinSubmit.addEventListener('click', async () => {
        const val = (pinInput.value || '').trim();
        if (pinModalMode === 'set') {
            const res = await window.ArcadeProfile.setParentPin(val);
            if (!res.ok) {
                pinStatus.textContent = res.error || 'Invalid PIN.';
                pinStatus.classList.add('error');
                return;
            }
            parentPinVerifiedForReport = true;
            const cb = pendingPinAction;
            closePinModal();
            refreshPinBar();
            if (typeof cb === 'function') cb();
            return;
        }

        const res = await window.ArcadeProfile.verifyParentPin(val);
        if (!res.ok) {
            pinStatus.textContent = res.error || 'Incorrect PIN.';
            pinStatus.classList.add('error');
            pinInput.value = '';
            if (res.locked) {
                updatePinLockoutUI();
                clearPinLockTimer();
                pinLockTimer = setInterval(updatePinLockoutUI, 1000);
            }
            return;
        }
        const cb = pendingPinAction;
        closePinModal();
        if (typeof cb === 'function') cb();
    });
}
if (pinInput) {
    pinInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && pinSubmit && !pinSubmit.disabled) pinSubmit.click();
    });
}
const pinCancelBtn = document.getElementById('pin-modal-cancel');
if (pinCancelBtn) pinCancelBtn.addEventListener('click', closePinModal);
if (pinLocalReset1 && pinLocalReset2) {
    pinLocalReset1.addEventListener('click', () => {
        pinLocalReset2.classList.remove('hidden');
    });
    pinLocalReset2.addEventListener('click', () => {
        window.ArcadeProfile.clearParentPin();
        parentPinVerifiedForReport = true;
        const cb = pendingPinAction;
        closePinModal();
        refreshPinBar();
        if (typeof cb === 'function') cb();
    });
}

document.getElementById('open-report-btn').addEventListener('click', () => {
    requireParentPin(() => {
        refreshPinBar();
        renderReportModal();
        reportModal.classList.add('active');
        reportModal.setAttribute('aria-hidden', 'false');
    });
});
document.getElementById('close-report-btn').addEventListener('click', () => {
    reportModal.classList.remove('active');
    reportModal.setAttribute('aria-hidden', 'true');
    parentPinVerifiedForReport = false;
});

const repSetPinBtn = document.getElementById('rep-set-pin-btn');
if (repSetPinBtn) {
    repSetPinBtn.addEventListener('click', () => {
        requireParentPin(() => openPinModal('set'));
    });
}
const repRemovePinBtn = document.getElementById('rep-remove-pin-btn');
if (repRemovePinBtn) {
    repRemovePinBtn.addEventListener('click', () => {
        requireParentPin(() => {
            window.ArcadeProfile.clearParentPin();
            refreshPinBar();
        });
    });
}

const printReportBtn = document.getElementById('print-report-btn');
if (printReportBtn) {
    printReportBtn.addEventListener('click', () => {
        document.body.classList.add('printing-report');
        const cleanup = () => document.body.classList.remove('printing-report');
        window.addEventListener('afterprint', cleanup, { once: true });
        window.print();
        setTimeout(cleanup, 1000);
    });
}

const exportCsvBtn = document.getElementById('export-csv-btn');
if (exportCsvBtn) {
    exportCsvBtn.addEventListener('click', () => {
        if (!window.ArcadeProfile || !window.ArcadeProfile.exportProfileCSV || !window.ArcadeProfile.downloadCsvFile) return;
        const csv = window.ArcadeProfile.exportProfileCSV();
        const user = (window.ArcadeProfile.getActiveUser() || 'student').replace(/[^a-z0-9_-]/gi, '_');
        window.ArcadeProfile.downloadCsvFile(csv, `brainspark-report-${user}.csv`);
    });
}

function toggleAdaptiveSetting(key) {
    requireParentPin(() => {
        if (!window.ArcadeProfile || !window.ArcadeProfile.loadProfile || !window.ArcadeProfile.saveProfile) return;
        const profile = window.ArcadeProfile.loadProfile();
        profile.settings = {
            weaknessFocus: false,
            fastTrack: false,
            ...(profile.settings && typeof profile.settings === 'object' ? profile.settings : {})
        };
        profile.settings[key] = !profile.settings[key];
        window.ArcadeProfile.saveProfile(profile);
        renderHubAdaptiveBadges(profile);
        renderReportModal();
    });
}
const repToggleWf = document.getElementById('rep-toggle-wf');
if (repToggleWf) repToggleWf.addEventListener('click', () => toggleAdaptiveSetting('weaknessFocus'));
const repToggleFt = document.getElementById('rep-toggle-ft');
if (repToggleFt) repToggleFt.addEventListener('click', () => toggleAdaptiveSetting('fastTrack'));
const repToggleAllSkills = document.getElementById('rep-toggle-all-skills');
if (repToggleAllSkills) {
    repToggleAllSkills.addEventListener('click', () => {
        showAllReportSkills = !showAllReportSkills;
        renderReportModal();
    });
}
document.getElementById('reset-profile-btn').addEventListener('click', () => {
    requireParentPin(() => {
        const active = window.ArcadeProfile.getActiveUser();
        if (confirm(`Reset all Arcade stars, badges, and progress for ${active}?`)) {
            window.ArcadeProfile.resetProfile();
            renderHub();
            renderReportModal();
        }
    });
});

const shopModal = document.getElementById('shop-modal');
function renderShopSection(grid, headingText, items, profile) {
    if (!items.length) return;
    const heading = document.createElement('div');
    heading.className = 'shop-section-title';
    heading.textContent = headingText;
    grid.appendChild(heading);

    items.forEach(item => {
        const owned = profile.unlocks.includes(item.id);
        const equipped = profile.equipped[item.category] === item.id;
        const card = document.createElement('div');
        card.className = `shop-item${equipped ? ' equipped' : ''}`;

        const iconEl = document.createElement('div');
        iconEl.className = 'shop-icon';
        iconEl.textContent = item.icon;
        const nameEl = document.createElement('div');
        nameEl.className = 'shop-name';
        nameEl.textContent = item.name;
        const catEl = document.createElement('div');
        catEl.className = 'shop-cat';
        catEl.textContent = item.category === 'avatar' ? 'Hub Avatar' : item.category;
        card.appendChild(iconEl);
        card.appendChild(nameEl);
        card.appendChild(catEl);

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `arcade-btn${equipped ? '' : ' secondary'}`;
        btn.style.padding = '6px 12px';
        btn.style.fontSize = '0.8rem';

        if (equipped || owned) {
            btn.innerText = equipped ? 'Equipped ✓' : 'Equip';
            btn.addEventListener('click', () => {
                window.ArcadeProfile.equipItem(item.category, item.id);
                renderHub();
                renderShopModal();
            });
        } else {
            btn.innerText = `Buy (${item.cost} ⭐)`;
            btn.disabled = profile.stars < item.cost;
            if (btn.disabled) btn.style.opacity = '0.45';
            btn.addEventListener('click', () => {
                window.ArcadeProfile.purchaseItem(item.id);
                renderHub();
                renderShopModal();
            });
        }

        card.appendChild(btn);
        grid.appendChild(card);
    });
}

function renderShopModal() {
    const profile = window.ArcadeProfile.loadProfile();
    document.getElementById('shop-stars-pill').innerText = `⭐ ${profile.stars} Stars`;
    const grid = document.getElementById('shop-grid');
    grid.innerHTML = '';

    const avatars = window.ArcadeProfile.SHOP_ITEMS.filter(item => item.category === 'avatar');
    const gameCosmetics = window.ArcadeProfile.SHOP_ITEMS.filter(item => item.category !== 'avatar');
    renderShopSection(grid, 'Hub Profile Avatars', avatars, profile);
    renderShopSection(grid, 'Game Cosmetics', gameCosmetics, profile);
}

document.getElementById('open-shop-btn').addEventListener('click', () => {
    renderShopModal();
    shopModal.classList.add('active');
    shopModal.setAttribute('aria-hidden', 'false');
});
document.getElementById('close-shop-btn').addEventListener('click', () => {
    shopModal.classList.remove('active');
    shopModal.setAttribute('aria-hidden', 'true');
});

const stickerModal = document.getElementById('sticker-modal');
let activeTrophyTab = 'board';
let selectedStickerId = null;

const TIER_LABELS = { starter: 'Starter', mid: 'Mid-Tier', prestige: 'Prestige' };

function getBoardThemeMeta(themeId) {
    const themes = (window.ArcadeProfile && Array.isArray(window.ArcadeProfile.BOARD_THEMES))
        ? window.ArcadeProfile.BOARD_THEMES
        : [];
    return themes.find(t => t.id === themeId) || themes[0] || { id: 'coast', icon: '🏖️', name: 'California Coast', cost: 0 };
}

function getProfileStickerBoard(profile) {
    const slotCount = (window.ArcadeProfile && Number(window.ArcadeProfile.STICKER_BOARD_SLOTS)) || 8;
    const defaultTheme = getBoardThemeMeta(null).id;
    const raw = profile && profile.stickerBoard;
    if (raw && typeof raw === 'object' && Array.isArray(raw.slots)) return raw;
    return { theme: defaultTheme, unlockedThemes: [defaultTheme], slots: Array(slotCount).fill(null) };
}

function refreshTrophyViews() {
    renderHub();
    renderTrophyRoomModal();
}

function attachStickerDragStart(el, stickerId) {
    el.draggable = true;
    el.addEventListener('dragstart', (e) => {
        if (e.dataTransfer) {
            e.dataTransfer.setData('text/plain', stickerId);
            e.dataTransfer.effectAllowed = 'move';
        }
    });
}

function getStickerMeta(stickerId) {
    const catalog = (window.ArcadeProfile && Array.isArray(window.ArcadeProfile.STICKER_CATALOG))
        ? window.ArcadeProfile.STICKER_CATALOG
        : [];
    return catalog.find(s => s.id === stickerId) || null;
}

function renderTrophyPreviewStrip(profileInput) {
    const slotsEl = document.getElementById('trophy-strip-slots');
    const themeEl = document.getElementById('trophy-strip-theme');
    const metaEl = document.getElementById('trophy-strip-meta');
    if (!slotsEl || !window.ArcadeProfile) return;
    const profile = profileInput || window.ArcadeProfile.loadProfile();
    const board = getProfileStickerBoard(profile);
    const themeMeta = getBoardThemeMeta(board.theme);
    const catalog = Array.isArray(window.ArcadeProfile.STICKER_CATALOG) ? window.ArcadeProfile.STICKER_CATALOG : [];
    const ownedCount = Array.isArray(profile.stickers) ? profile.stickers.length : 0;
    const placedCount = board.slots.filter(Boolean).length;

    if (themeEl) themeEl.textContent = `${themeMeta.icon} ${themeMeta.name}`;
    if (metaEl) metaEl.textContent = `${placedCount}/${board.slots.length} placed · ${ownedCount}/${catalog.length} stickers`;

    slotsEl.dataset.boardTheme = themeMeta.id;
    slotsEl.innerHTML = '';
    (board.slots || []).forEach((sid, idx) => {
        const slot = document.createElement('span');
        const meta = sid ? getStickerMeta(sid) : null;
        slot.className = `trophy-strip-slot${meta ? ' filled' : ''}`;
        slot.textContent = meta ? meta.icon : '·';
        slot.title = meta ? `Slot ${idx + 1}: ${meta.name}` : `Slot ${idx + 1}: Empty`;
        slotsEl.appendChild(slot);
    });
}

function setTrophyTab(tabId) {
    activeTrophyTab = tabId || 'board';
    document.querySelectorAll('.trophy-tab-btn').forEach(btn => {
        const isActive = btn.dataset.trophyTab === activeTrophyTab;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });
    ['board', 'shop', 'medals'].forEach(key => {
        const panel = document.getElementById(`trophy-panel-${key}`);
        if (panel) panel.classList.toggle('hidden', key !== activeTrophyTab);
    });
}

function renderTrophyBoardTab(profile) {
    const themes = Array.isArray(window.ArcadeProfile.BOARD_THEMES) ? window.ArcadeProfile.BOARD_THEMES : [];
    const board = getProfileStickerBoard(profile);
    const unlockedThemes = new Set(board.unlockedThemes || [board.theme]);
    const activeTheme = getBoardThemeMeta(board.theme);

    if (selectedStickerId && !(profile.stickers || []).includes(selectedStickerId)) {
        selectedStickerId = null;
    }

    // Theme bar
    const themeBar = document.getElementById('board-theme-bar');
    if (themeBar) {
        themeBar.innerHTML = '';
        themes.forEach(theme => {
            const isUnlocked = unlockedThemes.has(theme.id);
            const isActive = board.theme === theme.id;
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = `board-theme-btn${isActive ? ' active' : ''}${isUnlocked ? '' : ' locked'}`;
            if (isUnlocked) {
                btn.textContent = `${theme.icon} ${theme.name}${isActive ? ' ✓' : ''}`;
                btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
                btn.addEventListener('click', () => {
                    window.ArcadeProfile.setStickerBoardTheme(theme.id);
                    refreshTrophyViews();
                });
            } else {
                btn.textContent = `${theme.icon} ${theme.name} (${theme.cost} ⭐)`;
                btn.disabled = profile.stars < theme.cost;
                btn.title = theme.desc || `Unlock ${theme.name}`;
                btn.addEventListener('click', () => {
                    const res = window.ArcadeProfile.purchaseBoardTheme(theme.id);
                    if (res && res.ok) refreshTrophyViews();
                });
            }
            themeBar.appendChild(btn);
        });
    }

    // Stage & 8 fixed slots
    const stage = document.getElementById('sticker-board-stage');
    const stageTitle = document.getElementById('board-stage-title');
    const stageCount = document.getElementById('board-stage-count');
    const slotsContainer = document.getElementById('sticker-board-slots');
    const placedCount = board.slots.filter(Boolean).length;
    if (stage) stage.dataset.boardTheme = activeTheme.id;
    if (stageTitle) stageTitle.textContent = `${activeTheme.icon} ${activeTheme.name}`;
    if (stageCount) stageCount.textContent = `${placedCount}/${board.slots.length} Placed`;

    if (slotsContainer) {
        slotsContainer.innerHTML = '';
        board.slots.forEach((sid, idx) => {
            const meta = sid ? getStickerMeta(sid) : null;
            const slotBtn = document.createElement('button');
            slotBtn.type = 'button';
            slotBtn.className = `board-slot-btn${meta ? ' occupied' : ''}${selectedStickerId ? ' ready-to-place' : ''}`;
            slotBtn.dataset.slotIndex = String(idx);

            if (meta) {
                attachStickerDragStart(slotBtn, meta.id);
                slotBtn.setAttribute('aria-label', selectedStickerId
                    ? `Slot ${idx + 1}, currently ${meta.name}. Press Enter to place selected sticker here.`
                    : `Slot ${idx + 1}: ${meta.name}. Press Enter to remove from board.`);
                const emojiEl = document.createElement('span');
                emojiEl.className = 'board-slot-emoji';
                emojiEl.textContent = meta.icon;
                const labelEl = document.createElement('span');
                labelEl.className = 'board-slot-label';
                labelEl.textContent = meta.name;
                slotBtn.appendChild(emojiEl);
                slotBtn.appendChild(labelEl);
            } else {
                slotBtn.setAttribute('aria-label', selectedStickerId
                    ? `Empty Slot ${idx + 1}. Press Enter to place selected sticker here.`
                    : `Empty Slot ${idx + 1}. Select a sticker from your tray first.`);
                const emojiEl = document.createElement('span');
                emojiEl.className = 'board-slot-emoji';
                emojiEl.style.opacity = '0.35';
                emojiEl.textContent = '＋';
                const labelEl = document.createElement('span');
                labelEl.className = 'board-slot-label';
                labelEl.textContent = `Slot ${idx + 1}`;
                slotBtn.appendChild(emojiEl);
                slotBtn.appendChild(labelEl);
            }

            slotBtn.addEventListener('click', () => {
                if (selectedStickerId) {
                    const res = window.ArcadeProfile.placeStickerOnBoard(idx, selectedStickerId);
                    if (res && res.ok) {
                        selectedStickerId = null;
                        refreshTrophyViews();
                    }
                } else if (meta) {
                    const res = window.ArcadeProfile.removeStickerFromBoard(idx);
                    if (res && res.ok) refreshTrophyViews();
                }
            });

            slotBtn.addEventListener('dragover', (e) => {
                e.preventDefault();
                slotBtn.classList.add('drag-over');
            });
            slotBtn.addEventListener('dragleave', () => {
                slotBtn.classList.remove('drag-over');
            });
            slotBtn.addEventListener('drop', (e) => {
                e.preventDefault();
                slotBtn.classList.remove('drag-over');
                const droppedId = e.dataTransfer ? e.dataTransfer.getData('text/plain') : '';
                if (droppedId) {
                    const res = window.ArcadeProfile.placeStickerOnBoard(idx, droppedId);
                    if (res && res.ok) {
                        selectedStickerId = null;
                        refreshTrophyViews();
                    }
                }
            });

            slotsContainer.appendChild(slotBtn);
        });
    }

    // Hint + Cancel selection button
    const hintEl = document.getElementById('sticker-board-hint');
    const cancelBtn = document.getElementById('clear-sticker-selection-btn');
    const selectedMeta = selectedStickerId ? getStickerMeta(selectedStickerId) : null;
    if (hintEl) {
        hintEl.textContent = selectedMeta
            ? `Placing ${selectedMeta.icon} ${selectedMeta.name}: click or press Enter on any slot (1–8).`
            : 'Select a sticker below, then click or press Enter on any slot — or drag onto the board. Click a placed sticker to remove it.';
    }
    if (cancelBtn) {
        cancelBtn.classList.toggle('hidden', !selectedMeta);
    }

    // Unlocked Stickers Tray
    const tray = document.getElementById('sticker-tray');
    if (tray) {
        tray.innerHTML = '';
        const ownedIds = Array.isArray(profile.stickers) ? profile.stickers : [];
        const placedSet = new Set(board.slots.filter(Boolean));
        if (ownedIds.length === 0) {
            const empty = document.createElement('span');
            empty.style.cssText = 'font-size:0.85rem;color:var(--arcade-muted);';
            empty.textContent = 'No stickers unlocked yet — open the Sticker Shop tab to collect your first sticker!';
            tray.appendChild(empty);
        } else {
            ownedIds.forEach(sid => {
                const meta = getStickerMeta(sid);
                if (!meta) return;
                const isSelected = selectedStickerId === sid;
                const isPlaced = placedSet.has(sid);
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = `tray-sticker-btn${isSelected ? ' selected' : ''}${isPlaced ? ' placed' : ''}`;
                attachStickerDragStart(btn, sid);
                btn.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
                btn.textContent = `${meta.icon} ${meta.name}${isPlaced ? ' ★' : ''}`;
                btn.addEventListener('click', () => {
                    selectedStickerId = isSelected ? null : sid;
                    renderTrophyBoardTab(profile);
                });
                tray.appendChild(btn);
            });
        }
    }
}

function renderTrophyMedalsTab(profile) {
    if (window.ArcadeProfile.computeExplorerRank) {
        const rank = window.ArcadeProfile.computeExplorerRank(profile);
        renderRankProgress(rank, {
            labelEl: document.getElementById('trophy-rank-name'),
            xpEl: document.getElementById('trophy-rank-xp'),
            barEl: document.getElementById('trophy-rank-bar'),
            fillEl: document.getElementById('trophy-rank-bar-fill'),
            xpText: rank.isMaxRank
                ? `${rank.xp} XP · Max Rank Reached!`
                : `${rank.xp} / ${rank.nextXp} XP · Next: ${rank.nextRankName}`
        });
    }

    const medalsGrid = document.getElementById('trophy-medals-grid');
    const medalsHeading = document.getElementById('trophy-medals-heading');
    let earnedMedals = 0;
    const gameIds = Object.keys(QUEST_GAME_META);
    if (medalsGrid) {
        medalsGrid.innerHTML = '';
        gameIds.forEach(gameId => {
            const meta = QUEST_GAME_META[gameId];
            const ranks = window.ArcadeProfile.getMasteryRanks ? window.ArcadeProfile.getMasteryRanks(gameId) : {};
            const card = document.createElement('div');
            card.className = 'trophy-medal-card';

            const title = document.createElement('div');
            title.className = 'trophy-medal-title';
            title.textContent = `${meta.icon} ${meta.name}`;
            card.appendChild(title);

            const row = document.createElement('div');
            row.className = 'mastery-row';
            ['3', '4', '5'].forEach(g => {
                const r = ranks[g];
                if (r) earnedMedals += 1;
                const chip = document.createElement('span');
                chip.className = `mastery-chip${r ? ` rank-${r}` : ''}`;
                chip.textContent = r ? `G${g} ${RANK_MEDAL[r]}` : `G${g} —`;
                row.appendChild(chip);
            });
            card.appendChild(row);
            medalsGrid.appendChild(card);
        });
    }
    if (medalsHeading) {
        medalsHeading.textContent = `Mastery Medals (${earnedMedals}/${gameIds.length * 3})`;
    }

    const badgesWrap = document.getElementById('trophy-badges-wrap');
    const badgesHeading = document.getElementById('trophy-badges-heading');
    const catalog = Array.isArray(window.ArcadeProfile.BADGE_CATALOG) ? window.ArcadeProfile.BADGE_CATALOG : [];
    if (badgesHeading) {
        badgesHeading.textContent = `Milestone Badges (${(profile.badges || []).length}/${catalog.length})`;
    }
    if (badgesWrap) {
        badgesWrap.innerHTML = '';
        catalog.forEach(badge => {
            const unlocked = (profile.badges || []).includes(badge.id);
            const el = document.createElement('span');
            el.className = `arcade-badge ${unlocked ? 'unlocked' : 'locked'}`;
            el.title = badge.desc;
            el.textContent = `${badge.icon} ${badge.name}`;
            badgesWrap.appendChild(el);
        });
    }
}

function renderTrophyRoomModal() {
    const profile = window.ArcadeProfile.loadProfile();
    const catalog = Array.isArray(window.ArcadeProfile.STICKER_CATALOG) ? window.ArcadeProfile.STICKER_CATALOG : [];
    const ownedSet = new Set(Array.isArray(profile.stickers) ? profile.stickers : []);

    document.getElementById('sticker-stars-pill').innerText = `⭐ ${profile.stars} Stars`;
    document.getElementById('sticker-progress-pill').innerText = `${ownedSet.size}/${catalog.length} Stickers`;

    renderTrophyBoardTab(profile);
    renderTrophyMedalsTab(profile);

    const grid = document.getElementById('sticker-grid');
    grid.innerHTML = '';

    catalog.forEach(sticker => {
        const unlocked = ownedSet.has(sticker.id);
        const card = document.createElement('div');
        card.className = `sticker-card ${unlocked ? 'unlocked' : 'locked'}`;

        const iconEl = document.createElement('div');
        iconEl.className = 'sticker-icon';
        iconEl.textContent = sticker.icon;

        const nameEl = document.createElement('div');
        nameEl.className = 'sticker-name';
        nameEl.textContent = sticker.name;

        const themeEl = document.createElement('div');
        themeEl.className = 'sticker-theme';
        themeEl.textContent = sticker.theme || 'LAUSD';

        const tierEl = document.createElement('span');
        const tier = sticker.tier || 'starter';
        tierEl.className = `sticker-tier-badge tier-${tier}`;
        tierEl.textContent = TIER_LABELS[tier] || TIER_LABELS.starter;

        card.appendChild(iconEl);
        card.appendChild(nameEl);
        card.appendChild(themeEl);
        card.appendChild(tierEl);

        if (unlocked) {
            const placeBtn = document.createElement('button');
            placeBtn.type = 'button';
            placeBtn.className = 'arcade-btn secondary';
            placeBtn.style.padding = '4px 10px';
            placeBtn.style.fontSize = '0.76rem';
            placeBtn.textContent = 'Place on Board';
            placeBtn.addEventListener('click', () => {
                selectedStickerId = sticker.id;
                setTrophyTab('board');
                renderTrophyBoardTab(window.ArcadeProfile.loadProfile());
            });
            card.appendChild(placeBtn);
        } else {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'arcade-btn secondary';
            btn.style.padding = '5px 11px';
            btn.style.fontSize = '0.78rem';
            btn.textContent = `Buy (${sticker.cost} ⭐)`;
            btn.disabled = profile.stars < sticker.cost;
            if (btn.disabled) btn.style.opacity = '0.45';
            btn.addEventListener('click', () => {
                const res = window.ArcadeProfile.purchaseSticker(sticker.id);
                if (res && res.ok) {
                    renderHub();
                    renderTrophyRoomModal();
                }
            });
            card.appendChild(btn);
        }

        grid.appendChild(card);
    });
}

function openTrophyRoomModal(initialTab = 'board') {
    selectedStickerId = null;
    setTrophyTab(initialTab);
    renderTrophyRoomModal();
    stickerModal.classList.add('active');
    stickerModal.setAttribute('aria-hidden', 'false');
}

function closeTrophyRoomModal() {
    selectedStickerId = null;
    stickerModal.classList.remove('active');
    stickerModal.setAttribute('aria-hidden', 'true');
}

document.querySelectorAll('.trophy-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        setTrophyTab(btn.dataset.trophyTab || 'board');
    });
});

const clearSelectionBtn = document.getElementById('clear-sticker-selection-btn');
if (clearSelectionBtn) {
    clearSelectionBtn.addEventListener('click', () => {
        selectedStickerId = null;
        renderTrophyBoardTab(window.ArcadeProfile.loadProfile());
    });
}

document.getElementById('open-stickers-btn').addEventListener('click', () => openTrophyRoomModal('board'));
const openTrophyStripBtn = document.getElementById('open-trophy-strip-btn');
if (openTrophyStripBtn) {
    openTrophyStripBtn.addEventListener('click', () => openTrophyRoomModal('board'));
}
document.getElementById('close-sticker-btn').addEventListener('click', closeTrophyRoomModal);
if (stickerModal) {
    stickerModal.addEventListener('click', (e) => {
        if (e.target === stickerModal) closeTrophyRoomModal();
    });
}
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && stickerModal && stickerModal.classList.contains('active')) {
        closeTrophyRoomModal();
    }
});

const playerModal = document.getElementById('player-modal');
function renderPlayerModal() {
    const active = window.ArcadeProfile.getActiveUser();
    const listEl = document.getElementById('player-list');
    listEl.innerHTML = '';
    window.ArcadeProfile.listUsers().forEach(name => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `arcade-btn${name === active ? '' : ' secondary'}`;
        btn.style.padding = '6px 14px';
        btn.innerText = name === active ? `👤 ${name} ✓` : `👤 ${name}`;
        btn.addEventListener('click', () => {
            window.ArcadeProfile.switchUser(name);
            if (window.ArcadeCloud) window.ArcadeCloud.refreshAdapter();
            renderHub();
            renderPlayerModal();
        });
        listEl.appendChild(btn);
    });
    renderCloudLinkSection();
}

function renderCloudLinkSection() {
    const section = document.getElementById('cloud-link-section');
    const statusEl = document.getElementById('cloud-link-status');
    const formEl = document.getElementById('cloud-link-form');
    const actionsEl = document.getElementById('cloud-link-actions');
    const footerPortal = document.getElementById('footer-parent-portal-link');
    const reportPortal = document.getElementById('report-parent-portal-link');
    const available = Boolean(window.ArcadeCloud && window.ArcadeCloud.isAvailable());
    if (footerPortal) footerPortal.style.display = available ? '' : 'none';
    if (reportPortal) reportPortal.style.display = available ? '' : 'none';
    if (!section) return;
    if (!available) {
        section.style.display = 'none';
        return;
    }
    section.style.display = '';
    const link = window.ArcadeProfile.getCloudLink();
    if (link && link.linked) {
        statusEl.textContent = `Linked to class code ${link.classCode}. Progress syncs automatically.`;
        formEl.style.display = 'none';
        actionsEl.style.display = 'flex';
    } else {
        statusEl.textContent = 'Enter a 6-character code from a parent or teacher to sync progress across devices.';
        formEl.style.display = 'flex';
        actionsEl.style.display = 'none';
    }
}

document.getElementById('join-class-code-btn').addEventListener('click', async () => {
    if (!window.ArcadeCloud) return;
    const input = document.getElementById('class-code-input');
    const statusEl = document.getElementById('cloud-link-status');
    const code = input.value.trim().toUpperCase();
    statusEl.textContent = 'Linking class code…';
    const res = await window.ArcadeCloud.joinClassCode(code);
    if (res.ok) {
        input.value = '';
        renderHub();
        renderPlayerModal();
    } else {
        statusEl.textContent = res.error || 'Could not link class code.';
    }
});

document.getElementById('sync-now-btn').addEventListener('click', async () => {
    if (!window.ArcadeCloud) return;
    const statusEl = document.getElementById('cloud-link-status');
    statusEl.textContent = 'Syncing progress…';
    const res = await window.ArcadeCloud.syncNow();
    if (res && res.ok) {
        renderHub();
        statusEl.textContent = 'Progress synced!';
    } else {
        statusEl.textContent = 'Offline — local progress is safe and will sync later.';
    }
});

document.getElementById('unlink-class-btn').addEventListener('click', () => {
    if (!window.ArcadeCloud) return;
    window.ArcadeCloud.unlinkCurrentProfile();
    renderPlayerModal();
});

renderCloudLinkSection();
if (window.ArcadeCloud && window.ArcadeCloud.isLinked()) {
    window.ArcadeCloud.syncNow().then((res) => {
        if (res && res.ok && res.merged) renderHub();
    });
}

document.getElementById('open-player-btn').addEventListener('click', () => {
    renderPlayerModal();
    playerModal.classList.add('active');
    playerModal.setAttribute('aria-hidden', 'false');
});
document.getElementById('close-player-btn').addEventListener('click', () => {
    playerModal.classList.remove('active');
    playerModal.setAttribute('aria-hidden', 'true');
});
document.getElementById('login-player-btn').addEventListener('click', () => {
    const input = document.getElementById('player-name-input');
    const name = input.value.trim();
    if (!name) return;
    window.ArcadeProfile.switchUser(name);
    if (window.ArcadeCloud) window.ArcadeCloud.refreshAdapter();
    input.value = '';
    renderHub();
    renderPlayerModal();
});
document.getElementById('export-json-btn').addEventListener('click', () => {
    const active = window.ArcadeProfile.getActiveUser();
    const json = window.ArcadeProfile.exportProfileJSON(active);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${active.toLowerCase().replace(/[^a-z0-9_-]/g, '_')}-arcade-profile.json`;
    a.click();
    URL.revokeObjectURL(url);
});
document.getElementById('import-json-btn').addEventListener('click', () => {
    document.getElementById('import-json-file').click();
});
document.getElementById('import-json-file').addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
        const res = window.ArcadeProfile.importProfileJSON(String(reader.result || ''));
        if (res.ok) {
            renderHub();
            renderPlayerModal();
        } else {
            alert(res.reason || 'Could not import profile.');
        }
    };
    reader.readAsText(file);
    e.target.value = '';
});

const voiceModal = document.getElementById('voice-modal');
const voiceSelect = document.getElementById('voice-select');
const voiceStatusText = document.getElementById('voice-status-text');
const voiceBrowserTip = document.getElementById('voice-browser-tip');

function renderVoiceModal() {
    if (!window.ArcadeAudio || !voiceSelect) return;
    const voices = window.ArcadeAudio.getVoices('en-US');
    const preferredURI = window.ArcadeAudio.getPreferredVoiceURI();
    const bestAuto = voices.length > 0 ? voices[0] : null;
    const hasNatural = voices.some((v) => v.isNatural);

    voiceSelect.innerHTML = '';
    const autoOpt = document.createElement('option');
    autoOpt.value = '';
    autoOpt.textContent = bestAuto
        ? `Auto (Best Available: ${bestAuto.name})`
        : 'Auto (Browser Default)';
    voiceSelect.appendChild(autoOpt);

    voices.forEach((v) => {
        const opt = document.createElement('option');
        opt.value = v.voiceURI;
        opt.textContent = `${v.isNatural ? '★ ' : ''}${v.name} (${v.lang})`;
        voiceSelect.appendChild(opt);
    });

    voiceSelect.value = preferredURI;
    if (voiceSelect.value !== preferredURI) voiceSelect.value = '';

    if (voiceStatusText) {
        const activeVoice = window.ArcadeAudio.pickBestVoice('en-US');
        voiceStatusText.textContent = activeVoice
            ? `Active: ${activeVoice.name}`
            : 'No browser voices detected yet.';
    }
    if (voiceBrowserTip) {
        voiceBrowserTip.style.display = (voices.length > 0 && !hasNatural) ? 'block' : 'none';
    }
}

document.getElementById('open-voice-btn').addEventListener('click', () => {
    renderVoiceModal();
    voiceModal.classList.add('active');
    voiceModal.setAttribute('aria-hidden', 'false');
});
document.getElementById('close-voice-btn').addEventListener('click', () => {
    if (window.ArcadeAudio) window.ArcadeAudio.stopSpeech();
    voiceModal.classList.remove('active');
    voiceModal.setAttribute('aria-hidden', 'true');
});
voiceSelect.addEventListener('change', () => {
    if (!window.ArcadeAudio) return;
    window.ArcadeAudio.setPreferredVoiceURI(voiceSelect.value);
    renderVoiceModal();
});
// --- Hub Background Music (auto-starts on first gesture, shares audioPrefs.bgmEnabled) ---
const HUB_BGM_TRACKS = {
    hub: {
        src: 'assets/audio/bgm-hub.mp3',
        volume: 0.24,
        bpm: 120,
        leadWave: 'triangle',
        lead: ['C5', null, 'E5', 'G5', 'A5', null, 'G5', 'E5', 'F5', null, 'D5', null, 'C5', null, null, null],
        bass: ['C3', 'G3', 'A2', 'E3', 'F2', 'C3', 'G2', 'C3']
    }
};
const hubAudio = (window.ArcadeAudio && typeof window.ArcadeAudio.BaseSoundManager === 'function')
    ? new window.ArcadeAudio.BaseSoundManager(HUB_BGM_TRACKS, 'hub')
    : null;
const hubBgmBtn = document.getElementById('bgm-toggle');
if (hubAudio && hubBgmBtn) {
    hubAudio.syncAudioButtons();
    hubBgmBtn.addEventListener('click', () => {
        hubAudio.init();
        // If autoplay was blocked by the browser, first click unlocks music instead of muting
        if (hubAudio.bgmEnabled && hubAudio.bgmController.autoplayBlocked) {
            hubAudio.bgmController.start();
        } else {
            hubAudio.bgmEnabled = !hubAudio.bgmEnabled;
            if (hubAudio.bgmEnabled) {
                hubAudio.bgmController.start();
            } else {
                hubAudio.bgmController.stop();
            }
            hubAudio.saveAudioPrefs();
        }
        hubAudio.syncAudioButtons();
        hubBgmBtn.blur();
    });
    hubAudio.armAutoStart();
}

document.getElementById('test-voice-btn').addEventListener('click', () => {
    if (!window.ArcadeAudio) return;
    const sample = 'Welcome to the arcade! What is 6 × 7? Let us solve it together.';
    if (hubAudio) {
        hubAudio.speak(sample, true);
    } else {
        window.ArcadeAudio.speakText(sample, { force: true });
    }
});
if ('speechSynthesis' in window && typeof window.speechSynthesis.addEventListener === 'function') {
    window.speechSynthesis.addEventListener('voiceschanged', () => {
        if (voiceModal && voiceModal.classList.contains('active')) {
            renderVoiceModal();
        }
    });
}

renderHub();

// --- Credits & OER Sources Modal ---
const creditsModal = document.getElementById('credits-modal');
const openCreditsBtn = document.getElementById('open-credits-btn');
const closeCreditsBtn = document.getElementById('close-credits-btn');

function renderCreditsModal() {
    const listEl = document.getElementById('credits-sources-list');
    const noteEl = document.getElementById('credits-pd-note');
    if (!listEl) return;
    listEl.innerHTML = '';
    const reg = window.ArcadeDB && window.ArcadeDB.sources;
    const sources = (reg && Array.isArray(reg.sources)) ? reg.sources : [];
    const attributed = sources.filter((src) => src && src.attributionRequired);
    const otherCount = sources.length - attributed.length;

    attributed.forEach((src) => {
        const card = document.createElement('div');
        card.className = 'credits-card';

        const head = document.createElement('div');
        head.className = 'credits-card-head';
        const title = document.createElement('strong');
        title.textContent = src.name;
        const badge = document.createElement('span');
        badge.className = 'credits-license';
        badge.textContent = src.license;
        head.appendChild(title);
        head.appendChild(badge);
        card.appendChild(head);

        const body = document.createElement('div');
        body.textContent = src.attributionText || src.notes || '';
        card.appendChild(body);

        if (src.url && /^https?:\/\//i.test(src.url)) {
            const linkWrap = document.createElement('div');
            linkWrap.style.marginTop = '4px';
            const a = document.createElement('a');
            a.href = src.url;
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
            a.textContent = src.url;
            a.style.fontSize = '0.8rem';
            linkWrap.appendChild(a);
            card.appendChild(linkWrap);
        }

        listEl.appendChild(card);
    });

    if (noteEl) {
        noteEl.textContent = otherCount > 0
            ? `Plus ${otherCount} Public Domain / Arcade Original sources (USPS, US Census, NASA/NOAA/USGS, Library of Congress).`
            : '';
    }
}

function closeCreditsModal() {
    if (!creditsModal) return;
    creditsModal.classList.remove('active');
    creditsModal.setAttribute('aria-hidden', 'true');
}

if (openCreditsBtn && creditsModal) {
    openCreditsBtn.addEventListener('click', () => {
        renderCreditsModal();
        creditsModal.classList.add('active');
        creditsModal.setAttribute('aria-hidden', 'false');
    });
}
if (closeCreditsBtn) {
    closeCreditsBtn.addEventListener('click', closeCreditsModal);
}
if (creditsModal) {
    creditsModal.addEventListener('click', (e) => {
        if (e.target === creditsModal) closeCreditsModal();
    });
}
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && creditsModal && creditsModal.classList.contains('active')) {
        closeCreditsModal();
    }
});

(function (global) {
    'use strict';

    const PROFILE_KEY = 'arcadeProfile';
    const PROFILES_KEY = 'arcadeProfiles';
    const CLOUD_TOKENS_KEY = 'arcadeCloudTokens';
    const PARENT_PIN_KEY = 'arcadeParentPin';
    const LEGACY_PLANE_STATS_KEY = 'neonPlaneTypingStats';
    const LEGACY_PLANE_CUSTOM_KEY = 'neonPlaneCustomWords';
    const LEGACY_DINO_STATS_KEY = 'dinoTypingStats';

    const BADGE_CATALOG = [
        { id: 'first_flight', icon: '🚀', name: 'First Flight', desc: 'Complete a Neon Plane Typing run' },
        { id: 'dino_explorer', icon: '🦕', name: 'Dino Explorer', desc: 'Complete a Dinosaur Adventure run' },
        { id: 'sharp_shooter', icon: '🎯', name: 'Sharp Shooter', desc: 'Finish any game with 95%+ accuracy' },
        { id: 'boss_slayer', icon: '👾', name: 'Boss Slayer', desc: 'Defeat a Boss Mothership' },
        { id: 'math_whiz', icon: '🧮', name: 'Math Whiz', desc: 'Complete an Astro Math run' },
        { id: 'word_wizard', icon: '📖', name: 'Word Wizard', desc: 'Complete a Word Quest run' },
        { id: 'fraction_chef', icon: '🍕', name: 'Fraction Chef', desc: 'Complete a Fraction Dash run' },
        { id: 'science_whiz', icon: '🔬', name: 'Science Whiz', desc: 'Complete a Science Explorer expedition' },
        { id: 'time_master', icon: '⏰', name: 'Time & Money Pro', desc: 'Complete a Time, Money & Area Dash run' },
        { id: 'castle_hero', icon: '🏰', name: 'Castle Defender', desc: 'Win a Castle Siege battle' },
        { id: 'pattern_pro', icon: '⚙️', name: 'Pattern Engineer', desc: 'Complete a Pattern Factory run' },
        { id: 'market_captain', icon: '🛸', name: 'Star Market Captain', desc: 'Complete a Star Market shift' },
        { id: 'story_detective', icon: '🔍', name: 'Story Detective', desc: 'Solve a Story Detective case run' },
        { id: 'us_navigator', icon: '🗺️', name: 'Cross-Country Navigator', desc: 'Complete a US 50 States & Capitals run' },
        { id: 'spelling_bee', icon: '🐝', name: 'Spelling Bee Champ', desc: 'Complete a Spelling Bee run' },
        { id: 'fossil_miner', icon: '⛏️', name: 'Master Excavator', desc: 'Complete a Fossil Miner 5-stage expedition' },
        { id: 'math_tanks', icon: '🛡️', name: 'Tank Commander', desc: 'Complete a Math Tanks mission' },
        { id: 'spark_dash', icon: '⚡', name: 'Spark Sprinter', desc: 'Complete a Spark Dash Zone run' },
        { id: 'streak_3', icon: '🔥', name: '3-Day Streak', desc: 'Play on 3 consecutive days' },
        { id: 'streak_7', icon: '⚡', name: '7-Day Streak', desc: 'Play on 7 consecutive days' },
        { id: 'daily_hero', icon: '🌟', name: 'Daily Hero', desc: 'Complete all 3 Daily Quests in one day' },
        { id: 'all_rounder', icon: '🌍', name: 'All-Rounder', desc: 'Complete a valid run in all 16 Arcade games' },
        { id: 'mastery_8', icon: '🏅', name: 'Mastery Collector', desc: 'Earn 8+ grade mastery medals across games' }
    ];

    const SHOP_ITEMS = [
        { id: 'plane_gold', category: 'plane', icon: '✨', name: 'Golden Ace Aura', cost: 3, tier: 'starter' },
        { id: 'plane_emerald', category: 'plane', icon: '💚', name: 'Emerald Plasma', cost: 5, tier: 'starter' },
        { id: 'plane_rainbow', category: 'plane', icon: '🌈', name: 'Hyper Rainbow', cost: 8, tier: 'starter' },
        { id: 'dino_cap', category: 'dino', icon: '🧢', name: 'Explorer Cap', cost: 3, tier: 'starter' },
        { id: 'dino_crown', category: 'dino', icon: '👑', name: 'Dino King Crown', cost: 6, tier: 'starter' },
        { id: 'dino_astro', category: 'dino', icon: '👩‍🚀', name: 'Space Helmet', cost: 8, tier: 'starter' },
        { id: 'exp_wizard', category: 'explorer', icon: '🧙', name: 'Word Wizard', cost: 4, tier: 'starter' },
        { id: 'exp_knight', category: 'explorer', icon: '🛡️', name: 'Grammar Knight', cost: 6, tier: 'starter' },
        { id: 'pizza_mushroom', category: 'pizza', icon: '🍄', name: 'Mushroom Deluxe', cost: 3, tier: 'starter' },
        { id: 'pizza_star', category: 'pizza', icon: '⭐', name: 'Golden Star Pie', cost: 6, tier: 'starter' },
        { id: 'astro_plasma', category: 'astro', icon: '⚡', name: 'Plasma Laser', cost: 4, tier: 'starter' },
        { id: 'astro_nova', category: 'astro', icon: '🌟', name: 'Nova Beam', cost: 7, tier: 'starter' },
        { id: 'sci_turbo', category: 'science', icon: '🔋', name: 'Turbo Rover', cost: 4, tier: 'starter' },
        { id: 'sci_gold', category: 'science', icon: '🛸', name: 'Astro Rover', cost: 7, tier: 'starter' },
        { id: 'life_gold', category: 'life', icon: '🪙', name: 'Golden Clock', cost: 4, tier: 'starter' },
        { id: 'life_cyber', category: 'life', icon: '💎', name: 'Neon Clock', cost: 7, tier: 'starter' },
        { id: 'castle_paladin', category: 'castle', icon: '⚔️', name: 'Paladin Crest', cost: 4, tier: 'starter' },
        { id: 'castle_dragon', category: 'castle', icon: '🐉', name: 'Dragon Banner', cost: 7, tier: 'starter' },
        { id: 'avatar_astronaut', category: 'avatar', icon: '🧑‍🚀', name: 'Star Astronaut', cost: 4, tier: 'starter' },
        { id: 'avatar_scientist', category: 'avatar', icon: '🧑‍🔬', name: 'Lab Scientist', cost: 5, tier: 'starter' },
        { id: 'avatar_wizard', category: 'avatar', icon: '🧙‍♂️', name: 'Arcane Scholar', cost: 6, tier: 'starter' },
        { id: 'avatar_robot', category: 'avatar', icon: '🤖', name: 'Cyber Bot', cost: 7, tier: 'starter' },
        { id: 'avatar_ninja', category: 'avatar', icon: '🥷', name: 'Typing Ninja', cost: 8, tier: 'starter' },
        { id: 'avatar_dragon', category: 'avatar', icon: '🐲', name: 'Arcade Dragon', cost: 10, tier: 'mid' },
        { id: 'logic_brass', category: 'logic_patterns', icon: '⚙️', name: 'Brass Gearworks', cost: 6, tier: 'starter' },
        { id: 'logic_quantum', category: 'logic_patterns', icon: '🔮', name: 'Quantum Conveyor', cost: 18, tier: 'mid' },
        { id: 'market_neon', category: 'star_market', icon: '🛸', name: 'Nebula Counter', cost: 6, tier: 'starter' },
        { id: 'market_gold', category: 'star_market', icon: '💰', name: 'Galactic Vault', cost: 20, tier: 'mid' },
        { id: 'detective_trench', category: 'story_detective', icon: '🕵️', name: 'Sleuth Magnifier', cost: 6, tier: 'starter' },
        { id: 'detective_lantern', category: 'story_detective', icon: '🏮', name: 'Archive Lantern', cost: 18, tier: 'mid' },
        { id: 'states_compass', category: 'us_states', icon: '🧭', name: 'Brass Passport', cost: 6, tier: 'starter' },
        { id: 'states_eagle', category: 'us_states', icon: '🦅', name: 'Eagle Atlas Cover', cost: 22, tier: 'mid' },
        { id: 'sd_neon_trail', category: 'spark_dash', icon: '⚡', name: 'Electric Neon Trail', cost: 6, tier: 'starter' },
        { id: 'sd_starlight_aura', category: 'spark_dash', icon: '🌠', name: 'Hyper Starlight Aura', cost: 18, tier: 'mid' },
        { id: 'plane_supernova', category: 'plane', icon: '🌠', name: 'Supernova Wings', cost: 35, tier: 'prestige' },
        { id: 'dino_meteor', category: 'dino', icon: '☄️', name: 'Starlight Rex Armor', cost: 40, tier: 'prestige' },
        { id: 'astro_celestial', category: 'astro', icon: '🌌', name: 'Celestial Star Cannon', cost: 50, tier: 'prestige' },
        { id: 'castle_sovereign', category: 'castle', icon: '👑', name: 'Sovereign Keep Banner', cost: 60, tier: 'prestige' }
    ];

    const STICKER_CATALOG = [
        { id: 'stk_la_bear', icon: '🐻', name: 'California Grizzly', theme: 'History', cost: 3, tier: 'starter' },
        { id: 'stk_golden_poppy', icon: '🌼', name: 'California Poppy', theme: 'Science', cost: 3, tier: 'starter' },
        { id: 'stk_redwood', icon: '🌲', name: 'Giant Redwood', theme: 'Science', cost: 3, tier: 'starter' },
        { id: 'stk_spelling_bee', icon: '🐝', name: 'Spelling Bee Champ', theme: 'ELA', cost: 3, tier: 'starter' },
        { id: 'stk_story_book', icon: '📚', name: 'Chapter Bookworm', theme: 'ELA', cost: 3, tier: 'starter' },
        { id: 'stk_fraction_pie', icon: '🥧', name: 'Fraction Slice Pro', theme: 'Math', cost: 3, tier: 'starter' },
        { id: 'stk_solar_ring', icon: '🪐', name: 'Saturn Explorer', theme: 'Science', cost: 4, tier: 'starter' },
        { id: 'stk_water_cycle', icon: '🌧️', name: 'Water Cycle Cloud', theme: 'Science', cost: 4, tier: 'starter' },
        { id: 'stk_volcano', icon: '🌋', name: 'Tectonic Volcano', theme: 'Science', cost: 4, tier: 'starter' },
        { id: 'stk_gold_rush', icon: '⛏️', name: '49er Gold Pan', theme: 'History', cost: 4, tier: 'starter' },
        { id: 'stk_mission_bell', icon: '🔔', name: 'Mission Bell', theme: 'History', cost: 4, tier: 'starter' },
        { id: 'stk_compass', icon: '🧭', name: 'Navigator Compass', theme: 'History', cost: 4, tier: 'starter' },
        { id: 'stk_abacus', icon: '🧮', name: 'Multiplication Ace', theme: 'Math', cost: 4, tier: 'starter' },
        { id: 'stk_geometry_cube', icon: '🧊', name: 'Area & Volume Cube', theme: 'Math', cost: 5, tier: 'starter' },
        { id: 'stk_liberty_quill', icon: '🪶', name: 'Constitution Quill', theme: 'History', cost: 5, tier: 'starter' },
        { id: 'stk_rocket_trophy', icon: '🏆', name: 'LAUSD Honor Star', theme: 'Arcade', cost: 5, tier: 'starter' },
        // Mid-Tier Stickers (10–18 ⭐)
        { id: 'stk_pacific_whale', icon: '🐋', name: 'Pacific Gray Whale', theme: 'Science', cost: 10, tier: 'mid' },
        { id: 'stk_condor', icon: '🦅', name: 'California Condor', theme: 'Science', cost: 10, tier: 'mid' },
        { id: 'stk_observatory', icon: '🔭', name: 'Griffith Telescope', theme: 'Science', cost: 10, tier: 'mid' },
        { id: 'stk_circuit_spark', icon: '⚡', name: 'Circuit Spark', theme: 'Science', cost: 10, tier: 'mid' },
        { id: 'stk_fossil_amber', icon: '🦖', name: 'La Brea Fossil', theme: 'Science', cost: 12, tier: 'mid' },
        { id: 'stk_story_lantern', icon: '🔍', name: 'Mystery Magnifier', theme: 'ELA', cost: 10, tier: 'mid' },
        { id: 'stk_grammar_owl', icon: '🦉', name: 'Grammar Owl', theme: 'ELA', cost: 12, tier: 'mid' },
        { id: 'stk_poetry_scroll', icon: '📜', name: 'Storyteller Scroll', theme: 'ELA', cost: 14, tier: 'mid' },
        { id: 'stk_pattern_gear', icon: '⚙️', name: 'Pattern Clockwork', theme: 'Math', cost: 12, tier: 'mid' },
        { id: 'stk_decimal_gem', icon: '💎', name: 'Decimal Prism', theme: 'Math', cost: 14, tier: 'mid' },
        { id: 'stk_golden_gate', icon: '🌉', name: 'Golden Gate Arch', theme: 'History', cost: 16, tier: 'mid' },
        { id: 'stk_state_passport', icon: '🗺️', name: '50-State Atlas', theme: 'History', cost: 18, tier: 'mid' },
        // Prestige Stickers (30–50 ⭐)
        { id: 'stk_comet_rider', icon: '☄️', name: 'Halley Comet Rider', theme: 'Science', cost: 30, tier: 'prestige' },
        { id: 'stk_aurora_crown', icon: '🌌', name: 'Aurora Borealis', theme: 'Science', cost: 30, tier: 'prestige' },
        { id: 'stk_golden_quill', icon: '✒️', name: 'Master Author Pen', theme: 'ELA', cost: 30, tier: 'prestige' },
        { id: 'stk_infinity_medal', icon: '♾️', name: 'Math Infinity Crest', theme: 'Math', cost: 35, tier: 'prestige' },
        { id: 'stk_sierra_peak', icon: '🏔️', name: 'Mount Whitney Summit', theme: 'History', cost: 35, tier: 'prestige' },
        { id: 'stk_star_ship', icon: '🚀', name: 'Voyager Flagship', theme: 'Arcade', cost: 40, tier: 'prestige' },
        { id: 'stk_phoenix_crest', icon: '🔥', name: '100-Day Phoenix', theme: 'Arcade', cost: 45, tier: 'prestige' },
        { id: 'stk_luminary_sun', icon: '☀️', name: '180-Day Luminary Seal', theme: 'Arcade', cost: 50, tier: 'prestige' }
    ];

    const STREAK_MILESTONES = Object.freeze([
        Object.freeze({ days: 7, bonus: 5 }),
        Object.freeze({ days: 14, bonus: 10 }),
        Object.freeze({ days: 30, bonus: 15 }),
        Object.freeze({ days: 60, bonus: 25 }),
        Object.freeze({ days: 100, bonus: 40 }),
        Object.freeze({ days: 180, bonus: 60 })
    ]);

    const STICKER_BOARD_SLOTS = 8;

    const BOARD_THEMES = [
        { id: 'coast', icon: '🏖️', name: 'California Coast', desc: 'Sunny Pacific cove & boardwalk', cost: 0, tier: 'starter' },
        { id: 'space', icon: '🌌', name: 'Space Lab', desc: 'Deep-space observatory deck', cost: 15, tier: 'mid' },
        { id: 'trophy_wall', icon: '🏛️', name: 'Arcade Trophy Wall', desc: 'Champion oak & gold display', cost: 25, tier: 'mid' },
        { id: 'redwood_camp', icon: '🌲', name: 'Redwood Trail Camp', desc: 'Sierra pines under twilight stars', cost: 40, tier: 'prestige' },
        { id: 'golden_observatory', icon: '🔭', name: 'Golden Observatory', desc: 'Prestige celestia dome hall', cost: 75, tier: 'prestige' }
    ];

    const DAILY_QUEST_REWARD = 2;
    const DAILY_CHEST_BONUS = 3;
    const ALL_GAME_IDS = ['plane', 'dino', 'astro_math', 'word_quest', 'fraction_dash', 'science_explorer', 'fossil_miner', 'life_math', 'castle_siege', 'logic_patterns', 'star_market', 'story_detective', 'us_states', 'spelling_bee', 'math_tanks', 'spark_dash'];
    const SMART_REVIEW_GAMES = ['plane', 'dino', 'astro_math', 'word_quest', 'fraction_dash', 'science_explorer', 'fossil_miner', 'life_math', 'castle_siege', 'logic_patterns', 'star_market', 'story_detective', 'us_states', 'spelling_bee', 'math_tanks', 'spark_dash'];
    const SMART_REVIEW_SET = new Set(SMART_REVIEW_GAMES);

    const DAILY_QUEST_POOLS = {
        0: [
            { id: 'ela_plane', slot: 0, subject: 'ela', title: 'Neon Plane Run', desc: 'Complete a Neon Plane Typing run', targetGame: 'plane', targetGames: ['plane'], minAcc: 0, reward: DAILY_QUEST_REWARD },
            { id: 'ela_dino', slot: 0, subject: 'ela', title: 'Dino Adventure Run', desc: 'Complete a Dinosaur Adventure run', targetGame: 'dino', targetGames: ['dino'], minAcc: 0, reward: DAILY_QUEST_REWARD },
            { id: 'ela_word_quest', slot: 0, subject: 'ela', title: 'Word Quest Run', desc: 'Complete a Word Quest run', targetGame: 'word_quest', targetGames: ['word_quest'], minAcc: 0, reward: DAILY_QUEST_REWARD },
            { id: 'ela_story_detective', slot: 0, subject: 'ela', title: 'Story Detective Case', desc: 'Complete a Story Detective run', targetGame: 'story_detective', targetGames: ['story_detective'], minAcc: 0, reward: DAILY_QUEST_REWARD },
            { id: 'ela_spelling_bee', slot: 0, subject: 'ela', title: 'Spelling Bee Round', desc: 'Complete a Spelling Bee run', targetGame: 'spelling_bee', targetGames: ['spelling_bee'], minAcc: 0, reward: DAILY_QUEST_REWARD },
            { id: 'ela_acc_85', slot: 0, subject: 'ela', title: 'ELA Sharp Focus', desc: 'Finish any ELA or Typing game with 85%+ accuracy', targetGame: null, targetGames: ['plane', 'dino', 'word_quest', 'story_detective', 'spelling_bee'], minAcc: 85, reward: DAILY_QUEST_REWARD }
        ],
        1: [
            { id: 'math_astro', slot: 1, subject: 'math', title: 'Astro Math Defense', desc: 'Complete an Astro Math Defense run', targetGame: 'astro_math', targetGames: ['astro_math'], minAcc: 0, reward: DAILY_QUEST_REWARD },
            { id: 'math_fraction', slot: 1, subject: 'math', title: 'Fraction Pizza Dash', desc: 'Complete a Fraction Pizza Dash run', targetGame: 'fraction_dash', targetGames: ['fraction_dash'], minAcc: 0, reward: DAILY_QUEST_REWARD },
            { id: 'math_life', slot: 1, subject: 'math', title: 'Time, Money & Area', desc: 'Complete a Time, Money & Area Dash run', targetGame: 'life_math', targetGames: ['life_math'], minAcc: 0, reward: DAILY_QUEST_REWARD },
            { id: 'math_logic', slot: 1, subject: 'math', title: 'Pattern Factory Run', desc: 'Complete a Pattern Factory run', targetGame: 'logic_patterns', targetGames: ['logic_patterns'], minAcc: 0, reward: DAILY_QUEST_REWARD },
            { id: 'math_star_market', slot: 1, subject: 'math', title: 'Star Market Shift', desc: 'Complete a Star Market shift', targetGame: 'star_market', targetGames: ['star_market'], minAcc: 0, reward: DAILY_QUEST_REWARD },
            { id: 'math_tanks', slot: 1, subject: 'math', title: 'Math Tanks Mission', desc: 'Complete a Math Tanks mission', targetGame: 'math_tanks', targetGames: ['math_tanks'], minAcc: 0, reward: DAILY_QUEST_REWARD },
            { id: 'math_acc_85', slot: 1, subject: 'math', title: 'Math Accuracy Star', desc: 'Finish any Math game with 85%+ accuracy', targetGame: null, targetGames: ['astro_math', 'fraction_dash', 'life_math', 'logic_patterns', 'star_market', 'math_tanks'], minAcc: 85, reward: DAILY_QUEST_REWARD }
        ],
        2: [
            { id: 'stem_science', slot: 2, subject: 'stem', title: 'Science Expedition', desc: 'Complete a Science Explorer run', targetGame: 'science_explorer', targetGames: ['science_explorer'], minAcc: 0, reward: DAILY_QUEST_REWARD },
            { id: 'stem_fossil_miner', slot: 2, subject: 'stem', title: 'Fossil Miner Dig', desc: 'Complete a Fossil Miner expedition', targetGame: 'fossil_miner', targetGames: ['fossil_miner'], minAcc: 0, reward: DAILY_QUEST_REWARD },
            { id: 'stem_castle', slot: 2, subject: 'stem', title: 'Castle Siege Battle', desc: 'Complete a Castle Siege run', targetGame: 'castle_siege', targetGames: ['castle_siege'], minAcc: 0, reward: DAILY_QUEST_REWARD },
            { id: 'geo_us_states', slot: 2, subject: 'stem', title: 'Cross-Country Passport', desc: 'Complete a US 50 States & Capitals run', targetGame: 'us_states', targetGames: ['us_states'], minAcc: 0, reward: DAILY_QUEST_REWARD },
            { id: 'any_spark_dash', slot: 2, subject: 'any', title: 'Spark Dash Run', desc: 'Complete a Spark Dash Zone run', targetGame: 'spark_dash', targetGames: ['spark_dash'], minAcc: 0, reward: DAILY_QUEST_REWARD },
            { id: 'any_acc_90', slot: 2, subject: 'any', title: 'Precision Master', desc: 'Finish any game with 90%+ accuracy', targetGame: null, targetGames: null, minAcc: 90, reward: DAILY_QUEST_REWARD },
            { id: 'any_acc_95', slot: 2, subject: 'any', title: 'Sharp Shooter Run', desc: 'Finish any game with 95%+ accuracy', targetGame: null, targetGames: null, minAcc: 95, reward: DAILY_QUEST_REWARD }
        ]
    };

    function getLocalDateKey(date = new Date()) {
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, '0');
        const d = String(date.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    }

    function diffCalendarDays(fromKey, toKey) {
        const a = String(fromKey || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
        const b = String(toKey || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
        if (!a || !b) return null;
        const fromMs = Date.UTC(Number(a[1]), Number(a[2]) - 1, Number(a[3]));
        const toMs = Date.UTC(Number(b[1]), Number(b[2]) - 1, Number(b[3]));
        return Math.round((toMs - fromMs) / 86400000);
    }

    function getISOWeekKey(date = new Date()) {
        const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
        const dayNum = d.getUTCDay() || 7;
        d.setUTCDate(d.getUTCDate() + 4 - dayNum);
        const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
        const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
        return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
    }

    function hashString(str) {
        let h = 2166136261;
        const s = String(str || '');
        for (let i = 0; i < s.length; i++) {
            h ^= s.charCodeAt(i);
            h = Math.imul(h, 16777619);
        }
        return h >>> 0;
    }

    function createDefaultDailyQuests() {
        return { date: null, quests: [], bonusClaimed: false };
    }

    function normalizeDailyQuests(raw) {
        if (!raw || typeof raw !== 'object') return createDefaultDailyQuests();
        const quests = Array.isArray(raw.quests)
            ? raw.quests.filter(q => q && typeof q === 'object' && q.id).map(q => ({
                id: String(q.id),
                slot: Number(q.slot) || 0,
                subject: q.subject ? String(q.subject) : 'any',
                title: String(q.title || ''),
                desc: String(q.desc || ''),
                targetGame: q.targetGame ? String(q.targetGame) : null,
                targetGames: Array.isArray(q.targetGames) ? q.targetGames.map(String) : null,
                practice: q.practice ? String(q.practice) : null,
                minAcc: Math.max(0, Number(q.minAcc) || 0),
                reward: Math.max(0, Number(q.reward) || DAILY_QUEST_REWARD),
                done: Boolean(q.done)
            }))
            : [];
        return {
            date: raw.date ? String(raw.date) : null,
            quests,
            bonusClaimed: Boolean(raw.bonusClaimed)
        };
    }

    const DEFAULT_EQUIPPED = { avatar: null, plane: null, dino: null, explorer: null, pizza: null, astro: null, science: null, life: null, castle: null, logic_patterns: null, star_market: null, story_detective: null, us_states: null, spark_dash: null };
    const CORE_FREE_FEATURES = new Set([
        'core_games',
        'grade_3',
        'grade_4',
        'grade_5',
        'local_profile',
        'daily_quests',
        'star_shop',
        'sticker_album',
        'smart_review',
        'parent_report',
        ...ALL_GAME_IDS
    ]);

    const PAID_FEATURE_KEYS = Object.freeze({
        CLOUD_SYNC: 'cloud_sync',
        MULTI_DEVICE_FAMILY: 'multi_device_family',
        EXTENDED_OER_BANKS: 'extended_oer_banks',
        GRADE6_PLUS: 'grade6_plus',
        REPORT_EXPORTS: 'report_exports',
        AI_EXPLANATIONS: 'ai_explanations',
        TEACHER_DASHBOARD: 'teacher_dashboard'
    });

    function generateProfileId() {
        try {
            if (global.crypto && typeof global.crypto.randomUUID === 'function') {
                return global.crypto.randomUUID();
            }
        } catch {}
        const hex = () => Math.floor((1 + Math.random()) * 0x10000).toString(16).slice(1);
        return `${hex()}${hex()}-${hex()}-4${hex().slice(1)}-${((8 + Math.floor(Math.random() * 4)).toString(16))}${hex().slice(1)}-${hex()}${hex()}${hex()}`;
    }

    function normalizeClassCode(raw) {
        if (raw === null || raw === undefined) return null;
        const clean = String(raw).trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
        return clean.length === 6 ? clean : null;
    }

    function dedupeStrings(arr) {
        return Array.isArray(arr) ? Array.from(new Set(arr.filter(Boolean).map(String))) : [];
    }

    function normalizeEntitlements(raw) {
        if (Array.isArray(raw)) {
            return dedupeStrings(raw);
        }
        if (raw && typeof raw === 'object') {
            return Object.keys(raw).filter(k => Boolean(raw[k]));
        }
        return [];
    }

    function normalizeClearedMissed(raw) {
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
        const out = {};
        Object.keys(raw).forEach(k => {
            if (k && typeof raw[k] === 'string' && raw[k]) {
                out[String(k).toLowerCase()] = raw[k];
            }
        });
        return out;
    }

    const DEFAULT_SETTINGS = Object.freeze({ weaknessFocus: false, fastTrack: false, graphicsMode: null });
    const SKILL_HISTORY_LIMIT = 20;
    const SKILL_WINDOW_LIMIT = 10;
    const SKILL_MIN_QUESTIONS = 10;
    const SKILL_MIN_SESSIONS = 2;
    const SKILL_TREND_MIN_SESSIONS = 4;
    const SKILL_TREND_MIN_HALF_QUESTIONS = 5;
    const SKILL_STRONG_MIN_PCT = 85;
    const SKILL_DEVELOPING_MIN_PCT = 70;
    const SKILL_TREND_DEADBAND_PP = 8;
    const SKILL_FAST_TRACK_EXIT_MIN_PCT = 75;
    const SKILL_WEAK_CAP = 0.65;

    function normalizeGraphicsMode(raw) {
        return (raw === 'rich' || raw === 'performance') ? raw : null;
    }

    function normalizeSettings(raw) {
        const base = (raw && typeof raw === 'object' && !Array.isArray(raw)) ? { ...raw } : {};
        return {
            ...base,
            weaknessFocus: Boolean(base.weaknessFocus),
            fastTrack: Boolean(base.fastTrack),
            graphicsMode: normalizeGraphicsMode(base.graphicsMode)
        };
    }

    function prefersReducedMotionNow() {
        try {
            return Boolean(
                global && typeof global.matchMedia === 'function' &&
                global.matchMedia('(prefers-reduced-motion: reduce)').matches
            );
        } catch (_err) {
            return false;
        }
    }

    function getGraphicsMode() {
        const profile = loadProfile();
        const stored = normalizeGraphicsMode(profile.settings && profile.settings.graphicsMode);
        if (stored) return stored;
        return prefersReducedMotionNow() ? 'performance' : 'rich';
    }

    function setGraphicsMode(mode) {
        const profile = loadProfile();
        const next = normalizeGraphicsMode(mode);
        profile.settings = normalizeSettings({ ...(profile.settings || {}), graphicsMode: next });
        saveProfile(profile);
        return getGraphicsMode();
    }

    function normalizeSkillSnapshot(raw) {
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
        const rawTotal = Number(raw.total);
        if (!Number.isFinite(rawTotal)) return null;
        const total = Math.round(rawTotal);
        if (total <= 0) return null;
        const rawCorrect = Number(raw.correct);
        const correct = Number.isFinite(rawCorrect) ? Math.max(0, Math.min(total, Math.round(rawCorrect))) : 0;
        const ts = typeof raw.ts === 'string' ? raw.ts.trim() : '';
        const gameId = typeof raw.gameId === 'string' && raw.gameId.trim() ? raw.gameId.trim() : 'unknown';
        const grade = normalizeGradeKey(raw.grade);
        return { ts, gameId, grade, correct, total };
    }

    function skillSnapshotKey(snap) {
        return `${snap.ts}|${snap.gameId}|${snap.grade}|${snap.correct}|${snap.total}`;
    }

    function sortAndTrimSkillHistory(list) {
        return list
            .slice()
            .sort((a, b) => {
                const diff = parseTimestamp(a.ts) - parseTimestamp(b.ts);
                if (diff !== 0) return diff;
                return skillSnapshotKey(a).localeCompare(skillSnapshotKey(b));
            })
            .slice(-SKILL_HISTORY_LIMIT);
    }

    function normalizeFastTrackMap(raw) {
        const out = {};
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
        ['3', '4', '5'].forEach((g) => {
            if (typeof raw[g] === 'boolean') {
                out[g] = raw[g];
            }
        });
        return out;
    }

    function normalizeSkillStats(raw) {
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
        const out = {};
        Object.keys(raw).forEach((rawKey) => {
            const skillId = String(rawKey || '').trim();
            if (!skillId) return;
            const entry = raw[rawKey];
            if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return;
            const rawTotal = Number(entry.total);
            const total = Number.isFinite(rawTotal) && rawTotal > 0 ? Math.round(rawTotal) : 0;
            const rawCorrect = Number(entry.correct);
            const correct = Number.isFinite(rawCorrect) ? Math.max(0, Math.min(total, Math.round(rawCorrect))) : 0;
            const rawSessions = Number(entry.sessions);
            const sessions = Number.isFinite(rawSessions) && rawSessions > 0 ? Math.round(rawSessions) : 0;
            const lastPlayedAt = typeof entry.lastPlayedAt === 'string' ? entry.lastPlayedAt : '';
            const history = Array.isArray(entry.history)
                ? sortAndTrimSkillHistory(entry.history.map(normalizeSkillSnapshot).filter(Boolean))
                : [];
            out[skillId] = {
                correct,
                total,
                sessions,
                lastPlayedAt,
                history,
                fastTrackActiveByGrade: normalizeFastTrackMap(entry.fastTrackActiveByGrade)
            };
        });
        return out;
    }

    function normalizeStandardStats(raw) {
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
        const out = {};
        Object.keys(raw).forEach((rawKey) => {
            const code = String(rawKey || '').trim().toUpperCase();
            if (!code) return;
            const entry = raw[rawKey];
            if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return;
            const rawAttempts = Number(entry.attempts);
            const attempts = Number.isFinite(rawAttempts) && rawAttempts > 0 ? Math.round(rawAttempts) : 0;
            const rawCorrect = Number(entry.correct);
            const correct = Number.isFinite(rawCorrect) ? Math.max(0, Math.min(attempts, Math.round(rawCorrect))) : 0;
            const lastSeen = typeof entry.lastSeen === 'string' ? entry.lastSeen : '';
            out[code] = { attempts, correct, lastSeen };
        });
        return out;
    }

    const LEITNER_INTERVAL_DAYS = Object.freeze([1, 3, 7, 14, 30]);
    const MASTERY_SCHEDULE_LIMIT = 500;

    function normalizeMasteryScheduleEntry(rawKey, raw) {
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
        const key = String(raw.key || rawKey || '').trim();
        if (!key) return null;
        const gameId = String(raw.gameId || '').trim() || 'unknown';
        const gradeKey = normalizeGradeKey(raw.grade);
        const grade = gradeKey ? Number(gradeKey) : null;
        if (!grade) return null;
        const standard = typeof raw.standard === 'string' ? raw.standard.trim().toUpperCase() : '';
        const skillId = typeof raw.skillId === 'string' ? raw.skillId.trim() : '';
        const rawBox = Number(raw.box);
        const box = Number.isFinite(rawBox) ? Math.max(1, Math.min(5, Math.round(rawBox))) : 1;
        const rawStreak = Number(raw.streak);
        const streak = Number.isFinite(rawStreak) && rawStreak > 0 ? Math.round(rawStreak) : 0;
        const rawCorrect = Number(raw.correctCount);
        const correctCount = Number.isFinite(rawCorrect) && rawCorrect > 0 ? Math.round(rawCorrect) : 0;
        const rawMiss = Number(raw.missCount);
        const missCount = Number.isFinite(rawMiss) && rawMiss > 0 ? Math.round(rawMiss) : 0;
        const lastReviewedAt = typeof raw.lastReviewedAt === 'string' ? raw.lastReviewedAt : '';
        const nextDueAt = typeof raw.nextDueAt === 'string' ? raw.nextDueAt : '';
        return {
            key,
            gameId,
            grade,
            standard,
            skillId,
            box,
            streak,
            correctCount,
            missCount,
            lastReviewedAt,
            nextDueAt
        };
    }

    function enforceMasteryScheduleCap(scheduleMap) {
        const entries = Object.values(scheduleMap);
        if (entries.length <= MASTERY_SCHEDULE_LIMIT) return scheduleMap;
        const evictCount = entries.length - MASTERY_SCHEDULE_LIMIT;
        const sorted = entries.slice().sort((a, b) => {
            const aBox5 = a.box === 5 ? 0 : 1;
            const bBox5 = b.box === 5 ? 0 : 1;
            if (aBox5 !== bBox5) return aBox5 - bBox5;
            const tsDiff = parseTimestamp(a.lastReviewedAt) - parseTimestamp(b.lastReviewedAt);
            if (tsDiff !== 0) return tsDiff;
            return a.key.localeCompare(b.key);
        });
        const toEvict = new Set(sorted.slice(0, evictCount).map((e) => e.key));
        const capped = {};
        entries.forEach((e) => {
            if (!toEvict.has(e.key)) capped[e.key] = e;
        });
        return capped;
    }

    function normalizeMasterySchedule(raw) {
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
        const out = {};
        Object.keys(raw).forEach((rawKey) => {
            const entry = normalizeMasteryScheduleEntry(rawKey, raw[rawKey]);
            if (entry) out[entry.key] = entry;
        });
        return enforceMasteryScheduleCap(out);
    }

    function createDefaultStickerBoard() {
        return {
            theme: 'coast',
            unlockedThemes: ['coast'],
            slots: Array(STICKER_BOARD_SLOTS).fill(null)
        };
    }

    function normalizeStickerBoard(raw, ownedStickers) {
        const base = createDefaultStickerBoard();
        const validThemeIds = new Set(BOARD_THEMES.map(t => t.id));
        const ownedSet = new Set(Array.isArray(ownedStickers) ? ownedStickers : []);
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;

        const unlockedSet = new Set(['coast']);
        if (Array.isArray(raw.unlockedThemes)) {
            raw.unlockedThemes.forEach((id) => {
                const clean = String(id || '').trim();
                if (validThemeIds.has(clean)) unlockedSet.add(clean);
            });
        }
        const rawTheme = String(raw.theme || '').trim();
        const theme = (validThemeIds.has(rawTheme) && unlockedSet.has(rawTheme)) ? rawTheme : 'coast';

        const slots = Array(STICKER_BOARD_SLOTS).fill(null);
        if (Array.isArray(raw.slots)) {
            const placed = new Set();
            for (let i = 0; i < STICKER_BOARD_SLOTS; i++) {
                const sid = raw.slots[i];
                if (typeof sid === 'string' && sid && ownedSet.has(sid) && !placed.has(sid)) {
                    slots[i] = sid;
                    placed.add(sid);
                }
            }
        }
        return {
            theme,
            unlockedThemes: Array.from(unlockedSet),
            slots
        };
    }

    function normalizeMilestonesClaimed(raw) {
        if (!Array.isArray(raw)) return [];
        const validDays = new Set(STREAK_MILESTONES.map(m => m.days));
        const seen = new Set();
        raw.forEach((v) => {
            const n = Number(v);
            if (validDays.has(n)) seen.add(n);
        });
        return Array.from(seen).sort((a, b) => a - b);
    }

    const VALID_SOIL_STATES = new Set(['untilled', 'tilled', 'stubble']);
    const VALID_PLOT_EVENT_TYPES = new Set(['bugs', 'weeds', 'crow']);
    const PLOT_EVENT_MAX_MS = 180000;

    function normalizePlotEvent(rawEvent, cropId) {
        if (!cropId || !rawEvent || typeof rawEvent !== 'object') return null;
        const type = String(rawEvent.type || '');
        if (!VALID_PLOT_EVENT_TYPES.has(type)) return null;
        const remainingMs = Math.max(0, Math.min(PLOT_EVENT_MAX_MS, Math.round(Number(rawEvent.remainingMs) || 0)));
        return { type, remainingMs };
    }

    function normalizePlotSoilState(rawPlot, unlocked, hasLegacyEntry) {
        if (rawPlot && rawPlot.cropId) return 'tilled';
        if (rawPlot && VALID_SOIL_STATES.has(rawPlot.soilState)) return rawPlot.soilState;
        if (hasLegacyEntry && unlocked) return 'tilled';
        return 'untilled';
    }

    const FARM_DEFAULTS = Object.freeze({
        SCHEMA_VERSION: 2,
        STARTER_COINS: 100,
        STARTER_PLOTS: 3,
        PLOT_COUNT: 18,
        STARTER_SEED_CROP: 'wheat',
        STARTER_SEED_QTY: 3,
        STARTER_OWNED_SEEDS_QTY: 6,
        RETROACTIVE_COINS_PER_RUN: 10,
        RETROACTIVE_COINS_MAX: 200,
        DAILY_COIN_FULL_RUN_CAP: 8,
        DAILY_COIN_DIMINISHED_MULT: 0.5,
        DAILY_QUEST_COINS: 30,
        DAILY_CHEST_COINS: 60,
        DECOR_SLOTS: 8,
        DEFAULT_THEME: 'valley',
        MAX_ANIMALS_PER_PEN: 3,
        BASE_WORKSHOP_SLOTS: 2,
        MAX_WORKSHOP_SLOTS: 5,
        MAX_LEVEL: 25,
        MAX_SOIL_TIER: 3,
        ANIMAL_IDS: Object.freeze(['chicken', 'cow', 'bee', 'golden_duck']),
        WORKSHOP_IDS: Object.freeze(['feed_mill', 'dairy', 'bakery', 'juice_press']),
        NEIGHBORS: Object.freeze([
            Object.freeze({ id: 'rosa', unlockLv: 1 }),
            Object.freeze({ id: 'leo', unlockLv: 4 })
        ]),
        NEIGHBOR_CHORES_PER_DAY: 3,
        ENERGY: Object.freeze({
            BASE_MAX: 30,
            PER_LEVEL_MAX: 2,
            HAMMOCK_BONUS: 15,
            LEARNING_RUN_RECHARGE: 15,
            DAILY_MEAL_LIMIT: 3,
            DAILY_DRINK_LIMIT: 2
        })
    });

    function createDefaultFarm(now = new Date()) {
        const nowDate = now instanceof Date
            ? now
            : (typeof now === 'number' && Number.isFinite(now) ? new Date(now) : new Date());
        const today = getLocalDateKey(nowDate);
        const plots = [];
        for (let i = 0; i < FARM_DEFAULTS.PLOT_COUNT; i++) {
            plots.push({
                unlocked: i < FARM_DEFAULTS.STARTER_PLOTS,
                soilTier: 0,
                soilState: 'untilled',
                cropId: null,
                startedAt: 0,
                readyAt: 0,
                durationMs: 0,
                watered: false,
                fertilized: false,
                harvestsLeft: 0,
                plotEvent: null
            });
        }
        const animals = {};
        FARM_DEFAULTS.ANIMAL_IDS.forEach((id) => {
            animals[id] = { unlocked: false, count: 0, startedAt: 0, readyAt: 0, durationMs: 0, fertilized: false, readyCount: 0, list: [] };
        });
        const workshops = {};
        FARM_DEFAULTS.WORKSHOP_IDS.forEach((id) => {
            workshops[id] = { unlocked: false, slots: FARM_DEFAULTS.BASE_WORKSHOP_SLOTS, queue: [], readyTray: [], fertilized: false };
        });
        const neighborDone = {};
        FARM_DEFAULTS.NEIGHBORS.forEach((n) => {
            neighborDone[n.id] = Array(FARM_DEFAULTS.NEIGHBOR_CHORES_PER_DAY).fill(false);
        });
        return {
            schemaVersion: FARM_DEFAULTS.SCHEMA_VERSION,
            updatedAt: nowDate.toISOString(),
            starterGranted: true,
            coins: FARM_DEFAULTS.STARTER_COINS,
            xp: 0,
            level: 1,
            fertilizer: 0,
            plots,
            animals,
            workshops,
            barn: { [FARM_DEFAULTS.STARTER_SEED_CROP]: FARM_DEFAULTS.STARTER_SEED_QTY },
            seeds: { [FARM_DEFAULTS.STARTER_SEED_CROP]: FARM_DEFAULTS.STARTER_OWNED_SEEDS_QTY },
            orders: {
                slots: [],
                dailySpecialDate: today,
                dailySpecialDone: false
            },
            unlocks: {
                crops: [],
                decor: []
            },
            tools: {
                sprinkler: false,
                harvester: false,
                ranchBell: false,
                cozyHammock: false
            },
            energy: {
                date: today,
                current: FARM_DEFAULTS.ENERGY.BASE_MAX,
                tempCapBonus: 0,
                mealsUsed: 0,
                drinksUsed: 0
            },
            decor: {
                theme: FARM_DEFAULTS.DEFAULT_THEME,
                unlockedThemes: [FARM_DEFAULTS.DEFAULT_THEME],
                slots: Array(FARM_DEFAULTS.DECOR_SLOTS).fill(null)
            },
            dailyCoinRuns: { date: today, count: 0 },
            plotEvents: { lastRollAt: 0 },
            neighbors: {
                date: today,
                done: neighborDone
            },
            ranchShift: { date: today, active: false },
            npcs: createDefaultFarmNpcs(true)
        };
    }

    const NPC_HOST_IDS = Object.freeze(['rosa', 'leo', 'gus', 'mei', 'nia']);
    const NPC_HEART_THRESHOLDS = Object.freeze([0, 40, 100, 200, 360, 620]);
    const NPC_HIGHLIGHT_PRIORITY = Object.freeze({
        daily_chest: 5,
        streak_milestone: 4,
        badge: 3,
        mastery: 2,
        fast_track: 2,
        perfect_run: 1
    });
    const NPC_HIGHLIGHT_TTL_MS = 48 * 60 * 60 * 1000;

    function createDefaultHostFriendship() {
        return {
            points: 0,
            floorHeart: 0,
            lastVisitDate: null,
            lastChatDate: null,
            lastActionDate: null,
            lastGiftDate: null,
            lastGiftItemId: null,
            giftRepeatStreak: 0,
            weeklyCravingWeek: null,
            weeklyCravingDone: false,
            claimedHearts: [],
            discoveredPrefs: []
        };
    }

    function createDefaultFarmNpcs(baselineSeeded) {
        const friendship = {};
        NPC_HOST_IDS.forEach((id) => {
            friendship[id] = createDefaultHostFriendship();
        });
        return {
            lastVisitAt: null,
            baselineSeeded: Boolean(baselineSeeded),
            metHosts: [],
            seenEvents: [],
            holidayClaimed: [],
            holidayGreeted: {},
            pendingHighlights: [],
            friendship,
            mailbox: {
                friendLetter: null,
                holidayCard: null,
                lastLetterCheckDate: null,
                daysSinceLetter: 0
            }
        };
    }

    function computeBaselineSeenEvents(parsedProfile) {
        const events = [];
        if (!parsedProfile || typeof parsedProfile !== 'object') return events;
        if (Array.isArray(parsedProfile.badges)) {
            parsedProfile.badges.forEach((b) => {
                if (b) events.push(`badge:${String(b)}`);
            });
        }
        if (parsedProfile.streak && Array.isArray(parsedProfile.streak.milestonesAwarded)) {
            parsedProfile.streak.milestonesAwarded.forEach((m) => {
                if (m) events.push(`streak:${Number(m)}`);
            });
        }
        if (parsedProfile.mastery && typeof parsedProfile.mastery === 'object') {
            Object.keys(parsedProfile.mastery).forEach((gid) => {
                const byGrade = parsedProfile.mastery[gid];
                if (byGrade && typeof byGrade === 'object') {
                    Object.keys(byGrade).forEach((gr) => {
                        if (byGrade[gr]) events.push(`mastery:${gid}:${gr}:${byGrade[gr]}`);
                    });
                }
            });
        }
        return dedupeStrings(events).slice(-30);
    }

    function normalizePendingHighlights(rawList, seenSet, nowMs) {
        if (!Array.isArray(rawList)) return [];
        const byId = new Map();
        rawList.forEach((item) => {
            if (!item || typeof item !== 'object' || !item.id || !item.type) return;
            const id = String(item.id);
            if (seenSet && seenSet.has(id)) return;
            const ts = parseTimestamp(item.createdAt);
            if (ts > 0 && nowMs - ts > NPC_HIGHLIGHT_TTL_MS) return;
            const prev = byId.get(id);
            if (!prev || ts > parseTimestamp(prev.createdAt)) {
                byId.set(id, {
                    id,
                    type: String(item.type),
                    label: String(item.label || ''),
                    gameId: String(item.gameId || ''),
                    createdAt: typeof item.createdAt === 'string' && item.createdAt ? item.createdAt : new Date(nowMs).toISOString()
                });
            }
        });
        return Array.from(byId.values())
            .sort((a, b) => {
                const pa = NPC_HIGHLIGHT_PRIORITY[a.type] || 0;
                const pb = NPC_HIGHLIGHT_PRIORITY[b.type] || 0;
                if (pb !== pa) return pb - pa;
                return parseTimestamp(b.createdAt) - parseTimestamp(a.createdAt);
            })
            .slice(0, 3);
    }

    function normalizeHostFriendship(raw) {
        const base = createDefaultHostFriendship();
        if (!raw || typeof raw !== 'object') return base;
        const floorHeart = Math.max(0, Math.min(5, Math.floor(Number(raw.floorHeart) || 0)));
        const minPts = NPC_HEART_THRESHOLDS[floorHeart] || 0;
        const points = Math.max(minPts, Math.min(620, Math.floor(Number(raw.points) || 0)));
        const claimedHearts = Array.isArray(raw.claimedHearts)
            ? Array.from(new Set(raw.claimedHearts.map((n) => Math.floor(Number(n))).filter((n) => n >= 1 && n <= 5))).sort((a, b) => a - b)
            : [];
        return {
            points,
            floorHeart,
            lastVisitDate: typeof raw.lastVisitDate === 'string' && raw.lastVisitDate ? raw.lastVisitDate : null,
            lastChatDate: typeof raw.lastChatDate === 'string' && raw.lastChatDate ? raw.lastChatDate : null,
            lastActionDate: typeof raw.lastActionDate === 'string' && raw.lastActionDate ? raw.lastActionDate : null,
            lastGiftDate: typeof raw.lastGiftDate === 'string' && raw.lastGiftDate ? raw.lastGiftDate : null,
            lastGiftItemId: typeof raw.lastGiftItemId === 'string' && raw.lastGiftItemId ? raw.lastGiftItemId : null,
            giftRepeatStreak: Math.max(0, Math.floor(Number(raw.giftRepeatStreak) || 0)),
            weeklyCravingWeek: typeof raw.weeklyCravingWeek === 'string' && raw.weeklyCravingWeek ? raw.weeklyCravingWeek : null,
            weeklyCravingDone: Boolean(raw.weeklyCravingDone),
            claimedHearts,
            discoveredPrefs: dedupeStrings(raw.discoveredPrefs)
        };
    }

    function normalizeFarmNpcs(raw, parsedProfile, isV1Upgrade, nowDate) {
        const now = nowDate instanceof Date ? nowDate : new Date();
        const nowMs = now.getTime();
        const currentYearPrefix = `${now.getFullYear()}:`;
        const src = (raw && typeof raw === 'object' && !Array.isArray(raw)) ? raw : {};

        let baselineSeeded = Boolean(src.baselineSeeded);
        let seenEvents = dedupeStrings(src.seenEvents).slice(-30);
        if (!baselineSeeded) {
            if (isV1Upgrade || !raw) {
                const seeded = computeBaselineSeenEvents(parsedProfile);
                seenEvents = dedupeStrings([...seenEvents, ...seeded]).slice(-30);
            }
            baselineSeeded = true;
        }
        const seenSet = new Set(seenEvents);

        const metHosts = dedupeStrings(src.metHosts).filter((id) => NPC_HOST_IDS.includes(id)).slice(0, 5);
        const holidayClaimed = dedupeStrings(src.holidayClaimed)
            .filter((k) => k.startsWith(currentYearPrefix))
            .slice(0, 6);

        const holidayGreeted = {};
        if (src.holidayGreeted && typeof src.holidayGreeted === 'object' && !Array.isArray(src.holidayGreeted)) {
            Object.keys(src.holidayGreeted).forEach((k) => {
                if (k.startsWith(currentYearPrefix)) {
                    const hosts = dedupeStrings(src.holidayGreeted[k]).filter((id) => NPC_HOST_IDS.includes(id));
                    if (hosts.length > 0) holidayGreeted[k] = hosts;
                }
            });
        }

        const friendship = {};
        const rawFr = (src.friendship && typeof src.friendship === 'object') ? src.friendship : {};
        NPC_HOST_IDS.forEach((id) => {
            friendship[id] = normalizeHostFriendship(rawFr[id]);
        });

        const rawMb = (src.mailbox && typeof src.mailbox === 'object') ? src.mailbox : {};
        const fl = (rawMb.friendLetter && typeof rawMb.friendLetter === 'object' && rawMb.friendLetter.hostId)
            ? {
                id: String(rawMb.friendLetter.id || ''),
                hostId: String(rawMb.friendLetter.hostId),
                templateId: String(rawMb.friendLetter.templateId || ''),
                createdDate: String(rawMb.friendLetter.createdDate || ''),
                gift: rawMb.friendLetter.gift && typeof rawMb.friendLetter.gift === 'object' ? { ...rawMb.friendLetter.gift } : null
            }
            : null;
        let hc = (rawMb.holidayCard && typeof rawMb.holidayCard === 'object' && rawMb.holidayCard.holidayId)
            ? {
                year: Math.floor(Number(rawMb.holidayCard.year) || now.getFullYear()),
                holidayId: String(rawMb.holidayCard.holidayId),
                createdDate: String(rawMb.holidayCard.createdDate || ''),
                gift: rawMb.holidayCard.gift && typeof rawMb.holidayCard.gift === 'object' ? { ...rawMb.holidayCard.gift } : null
            }
            : null;
        if (hc && holidayClaimed.includes(`${hc.year}:${hc.holidayId}`)) {
            hc = null;
        }

        return {
            lastVisitAt: typeof src.lastVisitAt === 'string' && src.lastVisitAt ? src.lastVisitAt : null,
            baselineSeeded,
            metHosts,
            seenEvents,
            holidayClaimed,
            holidayGreeted,
            pendingHighlights: normalizePendingHighlights(src.pendingHighlights, seenSet, nowMs),
            friendship,
            mailbox: {
                friendLetter: fl,
                holidayCard: hc,
                lastLetterCheckDate: typeof rawMb.lastLetterCheckDate === 'string' && rawMb.lastLetterCheckDate ? rawMb.lastLetterCheckDate : null,
                daysSinceLetter: Math.max(0, Math.floor(Number(rawMb.daysSinceLetter) || 0))
            }
        };
    }

    function stampPendingHighlights(profile, candidates, nowDate) {
        if (!profile || !profile.farm || !Array.isArray(candidates) || candidates.length === 0) return;
        const now = nowDate instanceof Date ? nowDate : new Date();
        const nowMs = now.getTime();
        const nowIso = now.toISOString();
        if (!profile.farm.npcs) {
            profile.farm.npcs = normalizeFarmNpcs(null, profile, false, now);
        }
        const seenSet = new Set(profile.farm.npcs.seenEvents || []);
        const combined = [...(profile.farm.npcs.pendingHighlights || [])];
        candidates.forEach((c) => {
            if (!c || !c.id || !c.type || seenSet.has(c.id)) return;
            combined.push({
                id: String(c.id),
                type: String(c.type),
                label: String(c.label || ''),
                gameId: String(c.gameId || ''),
                createdAt: nowIso
            });
        });
        profile.farm.npcs.pendingHighlights = normalizePendingHighlights(combined, seenSet, nowMs);
    }

    function computeFarmBaseMaxEnergy(level, hasHammock) {
        const lv = Math.max(1, Math.min(FARM_DEFAULTS.MAX_LEVEL, Math.floor(Number(level) || 1)));
        return FARM_DEFAULTS.ENERGY.BASE_MAX
            + (lv - 1) * FARM_DEFAULTS.ENERGY.PER_LEVEL_MAX
            + (hasHammock ? FARM_DEFAULTS.ENERGY.HAMMOCK_BONUS : 0);
    }

    function normalizeFarmEnergy(rawEnergy, level, hasHammock, todayKey) {
        const today = todayKey || getLocalDateKey();
        const baseMax = computeFarmBaseMaxEnergy(level, hasHammock);
        if (!rawEnergy || typeof rawEnergy !== 'object' || String(rawEnergy.date || '') !== today) {
            return {
                date: today,
                current: baseMax,
                tempCapBonus: 0,
                mealsUsed: 0,
                drinksUsed: 0
            };
        }
        const tempCapBonus = Math.max(0, Math.floor(Number(rawEnergy.tempCapBonus) || 0));
        const effMax = baseMax + tempCapBonus;
        return {
            date: today,
            current: Math.max(0, Math.min(effMax, Math.floor(Number(rawEnergy.current ?? baseMax) || 0))),
            tempCapBonus,
            mealsUsed: Math.max(0, Math.min(FARM_DEFAULTS.ENERGY.DAILY_MEAL_LIMIT, Math.floor(Number(rawEnergy.mealsUsed) || 0))),
            drinksUsed: Math.max(0, Math.min(FARM_DEFAULTS.ENERGY.DAILY_DRINK_LIMIT, Math.floor(Number(rawEnergy.drinksUsed) || 0)))
        };
    }

    function normalizeFarmBarn(rawBarn) {
        const out = {};
        if (!rawBarn || typeof rawBarn !== 'object' || Array.isArray(rawBarn)) return out;
        Object.keys(rawBarn).forEach((k) => {
            const qty = Math.floor(Number(rawBarn[k]) || 0);
            if (k && qty > 0) out[String(k)] = qty;
        });
        return out;
    }

    const LIVESTOCK_DEFAULTS = Object.freeze({
        chicken: Object.freeze({ growthDays: 2, names: Object.freeze(['Clucky', 'Pip', 'Sunny']) }),
        cow: Object.freeze({ growthDays: 4, names: Object.freeze(['Daisy', 'Buttercup', 'Clover']) }),
        golden_duck: Object.freeze({ growthDays: 3, names: Object.freeze(['Goldie', 'Waddles', 'Daffy']) })
    });

    function normalizeLivestockList(penId, rawList, count, today) {
        const spec = LIVESTOCK_DEFAULTS[penId];
        if (!spec) return [];
        const maxC = Math.max(0, Math.min(FARM_DEFAULTS.MAX_ANIMALS_PER_PEN, count));
        if (maxC <= 0) return [];
        const src = Array.isArray(rawList) ? rawList : [];
        const list = [];
        for (let i = 0; i < maxC; i++) {
            const ra = (src[i] && typeof src[i] === 'object') ? src[i] : null;
            if (ra) {
                const stage = ra.stage === 'baby' ? 'baby' : 'adult';
                const q = ra.readyQuality === 'silver' || ra.readyQuality === 'gold' || ra.readyQuality === 'normal' ? ra.readyQuality : null;
                list.push({
                    id: String(ra.id || `${penId}_${i + 1}`),
                    name: String(ra.name || spec.names[i] || `Buddy ${i + 1}`).slice(0, 18),
                    stage,
                    growthDays: Math.max(0, Math.min(spec.growthDays, Math.floor(Number(ra.growthDays) || (stage === 'adult' ? spec.growthDays : 0)))),
                    bond: Math.max(0, Math.min(100, Math.floor(Number(ra.bond) || 0))),
                    careDate: ra.careDate ? String(ra.careDate) : today,
                    fedToday: ra.careDate === today ? Boolean(ra.fedToday) : false,
                    wateredToday: ra.careDate === today ? Boolean(ra.wateredToday) : false,
                    pettedToday: ra.careDate === today ? Boolean(ra.pettedToday) : false,
                    startedAt: Math.max(0, Number(ra.startedAt) || 0),
                    readyAt: Math.max(0, Number(ra.readyAt) || 0),
                    durationMs: Math.max(0, Number(ra.durationMs) || 0),
                    fertilized: Boolean(ra.fertilized),
                    readyQuality: q
                });
            } else {
                // Legacy pen.count migration: migrate existing animals as adults with 0 bond
                list.push({
                    id: `${penId}_${i + 1}`,
                    name: spec.names[i] || `Buddy ${i + 1}`,
                    stage: 'adult',
                    growthDays: spec.growthDays,
                    bond: 0,
                    careDate: today,
                    fedToday: false,
                    wateredToday: false,
                    pettedToday: false,
                    startedAt: 0,
                    readyAt: 0,
                    durationMs: 0,
                    fertilized: false,
                    readyQuality: null
                });
            }
        }
        return list;
    }

    const ORDER_CUSTOMER_IDS = Object.freeze(['rosa', 'leo', 'gus', 'mei']);

    function getOrderCustomerIds() {
        const dbIds = global.ArcadeDB && global.ArcadeDB.FARM_NPCS && global.ArcadeDB.FARM_NPCS.ORDER_CUSTOMER_IDS;
        return (Array.isArray(dbIds) && dbIds.length > 0) ? dbIds : ORDER_CUSTOMER_IDS;
    }

    function resolveOrderCustomerId(rawCustomerId, orderId, slotIdx, usedIds) {
        const validIds = getOrderCustomerIds();
        const candidate = String(rawCustomerId || '').trim();
        if (validIds.includes(candidate)) return candidate;
        const seedStr = String(orderId || `slot_${slotIdx}`);
        let hash = 0;
        for (let i = 0; i < seedStr.length; i++) {
            hash = ((hash * 31) + seedStr.charCodeAt(i)) >>> 0;
        }
        const startIdx = hash % validIds.length;
        if (usedIds && typeof usedIds.has === 'function') {
            for (let offset = 0; offset < validIds.length; offset++) {
                const pick = validIds[(startIdx + offset) % validIds.length];
                if (!usedIds.has(pick)) return pick;
            }
        }
        return validIds[startIdx];
    }

    function normalizeFarm(raw, parsedProfile, nowDate) {
        const base = createDefaultFarm();
        const isFirstGrant = !raw || typeof raw !== 'object' || !raw.starterGranted;
        if (isFirstGrant) {
            let priorValidRuns = 0;
            if (parsedProfile && parsedProfile.games && typeof parsedProfile.games === 'object') {
                Object.values(parsedProfile.games).forEach((g) => {
                    priorValidRuns += getValidPlays(g);
                });
            }
            const retroBonus = Math.min(FARM_DEFAULTS.RETROACTIVE_COINS_MAX, Math.max(0, priorValidRuns) * FARM_DEFAULTS.RETROACTIVE_COINS_PER_RUN);
            base.coins = FARM_DEFAULTS.STARTER_COINS + retroBonus;
            base.starterGranted = true;
            base.npcs = normalizeFarmNpcs(null, parsedProfile, true, nowDate);
            if (parsedProfile && typeof parsedProfile.updatedAt === 'string' && parsedProfile.updatedAt) {
                base.updatedAt = parsedProfile.updatedAt;
            }
            return base;
        }

        const plots = [];
        const rawPlots = Array.isArray(raw.plots) ? raw.plots : [];
        for (let i = 0; i < FARM_DEFAULTS.PLOT_COUNT; i++) {
            const hasEntry = Boolean(rawPlots[i] && typeof rawPlots[i] === 'object');
            const rp = hasEntry ? rawPlots[i] : {};
            const unlocked = i < FARM_DEFAULTS.STARTER_PLOTS ? true : Boolean(rp.unlocked);
            plots.push({
                unlocked,
                soilTier: Math.max(0, Math.min(FARM_DEFAULTS.MAX_SOIL_TIER, Math.floor(Number(rp.soilTier) || 0))),
                soilState: normalizePlotSoilState(rp, unlocked, hasEntry),
                cropId: rp.cropId ? String(rp.cropId) : null,
                startedAt: Math.max(0, Number(rp.startedAt) || 0),
                readyAt: Math.max(0, Number(rp.readyAt) || 0),
                durationMs: Math.max(0, Number(rp.durationMs) || 0),
                watered: Boolean(rp.watered),
                fertilized: Boolean(rp.fertilized),
                harvestsLeft: Math.max(0, Math.floor(Number(rp.harvestsLeft) || 0)),
                plotEvent: normalizePlotEvent(rp.plotEvent, rp.cropId ? String(rp.cropId) : null)
            });
        }

        const today = getLocalDateKey();
        const animals = {};
        FARM_DEFAULTS.ANIMAL_IDS.forEach((k) => {
            const ra = (raw.animals && raw.animals[k] && typeof raw.animals[k] === 'object') ? raw.animals[k] : {};
            const unlocked = Boolean(ra.unlocked);
            const rawCount = unlocked ? Math.max(0, Math.min(FARM_DEFAULTS.MAX_ANIMALS_PER_PEN, Math.floor(Number(ra.count) || 0))) : 0;
            const list = (unlocked && LIVESTOCK_DEFAULTS[k])
                ? normalizeLivestockList(k, ra.list, Math.max(rawCount, Array.isArray(ra.list) ? ra.list.length : 0), today)
                : [];
            animals[k] = {
                unlocked,
                count: (unlocked && LIVESTOCK_DEFAULTS[k]) ? list.length : rawCount,
                startedAt: Math.max(0, Number(ra.startedAt) || 0),
                readyAt: Math.max(0, Number(ra.readyAt) || 0),
                durationMs: Math.max(0, Number(ra.durationMs) || 0),
                fertilized: Boolean(ra.fertilized),
                readyCount: Math.max(0, Math.floor(Number(ra.readyCount) || 0)),
                list
            };
        });

        const workshops = {};
        FARM_DEFAULTS.WORKSHOP_IDS.forEach((k) => {
            const rw = (raw.workshops && raw.workshops[k] && typeof raw.workshops[k] === 'object') ? raw.workshops[k] : {};
            const queue = Array.isArray(rw.queue)
                ? rw.queue.filter((q) => q && typeof q === 'object' && q.recipeId).map((q) => ({
                    recipeId: String(q.recipeId),
                    startedAt: Math.max(0, Number(q.startedAt) || 0),
                    durationMs: Math.max(0, Number(q.durationMs) || 0),
                    readyAt: Math.max(0, Number(q.readyAt) || 0)
                }))
                : [];
            const readyTray = Array.isArray(rw.readyTray)
                ? rw.readyTray.filter((t) => t && typeof t === 'object' && t.recipeId).map((t) => ({
                    recipeId: String(t.recipeId),
                    completedAt: Math.max(0, Number(t.completedAt) || 0)
                }))
                : [];
            workshops[k] = {
                unlocked: Boolean(rw.unlocked),
                slots: Math.max(FARM_DEFAULTS.BASE_WORKSHOP_SLOTS, Math.min(FARM_DEFAULTS.MAX_WORKSHOP_SLOTS, Math.floor(Number(rw.slots) || FARM_DEFAULTS.BASE_WORKSHOP_SLOTS))),
                queue,
                readyTray,
                fertilized: Boolean(rw.fertilized)
            };
        });

        const rawOrders = (raw.orders && typeof raw.orders === 'object') ? raw.orders : {};
        const validOrderCustomerIds = getOrderCustomerIds();
        const rawOrderSlots = Array.isArray(rawOrders.slots) ? rawOrders.slots.slice(0, 4) : [];
        const usedOrderCustomerIds = new Set();
        rawOrderSlots.forEach((o) => {
            if (!o || typeof o !== 'object') return;
            const hasItems = Array.isArray(o.items) && o.items.some((it) => it && it.id);
            if (!hasItems) return;
            const explicitId = String(o.customerId || '').trim();
            if (validOrderCustomerIds.includes(explicitId)) {
                usedOrderCustomerIds.add(explicitId);
            }
        });
        const orderSlots = rawOrderSlots.map((o, idx) => {
            if (!o || typeof o !== 'object') return null;
            const items = Array.isArray(o.items)
                ? o.items.filter((it) => it && it.id).map((it) => ({ id: String(it.id), qty: Math.max(1, Math.floor(Number(it.qty) || 1)) }))
                : [];
            const orderId = String(o.id || '');
            let customerId = '';
            if (items.length > 0) {
                customerId = resolveOrderCustomerId(o.customerId, orderId, idx, usedOrderCustomerIds);
                usedOrderCustomerIds.add(customerId);
            }
            return {
                id: orderId,
                customerId,
                isDailySpecial: Boolean(o.isDailySpecial),
                items,
                rewardCoins: Math.max(0, Math.floor(Number(o.rewardCoins) || 0)),
                rewardXp: Math.max(0, Math.floor(Number(o.rewardXp) || 0)),
                refreshReadyAt: Math.max(0, Number(o.refreshReadyAt) || 0)
            };
        });

        const rawUnlocks = (raw.unlocks && typeof raw.unlocks === 'object') ? raw.unlocks : {};
        const rawTools = (raw.tools && typeof raw.tools === 'object') ? raw.tools : {};
        const rawDecor = (raw.decor && typeof raw.decor === 'object') ? raw.decor : {};
        const unlockedThemes = Array.from(new Set([FARM_DEFAULTS.DEFAULT_THEME, ...dedupeStrings(rawDecor.unlockedThemes)]));
        const theme = unlockedThemes.includes(String(rawDecor.theme || '')) ? String(rawDecor.theme) : FARM_DEFAULTS.DEFAULT_THEME;
        const decorSlots = Array(FARM_DEFAULTS.DECOR_SLOTS).fill(null);
        if (Array.isArray(rawDecor.slots)) {
            for (let i = 0; i < FARM_DEFAULTS.DECOR_SLOTS; i++) {
                decorSlots[i] = rawDecor.slots[i] ? String(rawDecor.slots[i]) : null;
            }
        }

        const rawDaily = (raw.dailyCoinRuns && typeof raw.dailyCoinRuns === 'object') ? raw.dailyCoinRuns : {};
        const rawRanchShift = (raw.ranchShift && typeof raw.ranchShift === 'object') ? raw.ranchShift : {};
        const rawNeighbors = (raw.neighbors && typeof raw.neighbors === 'object') ? raw.neighbors : {};
        const normNeighborArr = (arr) => Array.from({ length: FARM_DEFAULTS.NEIGHBOR_CHORES_PER_DAY }, (_, i) => Boolean(Array.isArray(arr) && arr[i]));
        const normLevel = Math.max(1, Math.min(FARM_DEFAULTS.MAX_LEVEL, Math.floor(Number(raw.level) || 1)));
        const hasHammock = Boolean(rawTools.cozyHammock);
        const energy = normalizeFarmEnergy(raw.energy, normLevel, hasHammock, today);
        const isV1Upgrade = (Number(raw.schemaVersion) || 1) < FARM_DEFAULTS.SCHEMA_VERSION || !raw.npcs;
        const npcs = normalizeFarmNpcs(raw.npcs, parsedProfile, isV1Upgrade, nowDate);

        return {
            schemaVersion: FARM_DEFAULTS.SCHEMA_VERSION,
            updatedAt: (typeof raw.updatedAt === 'string' && raw.updatedAt.trim()) ? raw.updatedAt.trim() : base.updatedAt,
            starterGranted: true,
            coins: Math.max(0, Math.floor(Number(raw.coins) || 0)),
            xp: Math.max(0, Math.floor(Number(raw.xp) || 0)),
            level: normLevel,
            fertilizer: Math.max(0, Math.floor(Number(raw.fertilizer) || 0)),
            plots,
            animals,
            workshops,
            barn: normalizeFarmBarn(raw.barn),
            seeds: raw.seeds === undefined ? { [FARM_DEFAULTS.STARTER_SEED_CROP]: FARM_DEFAULTS.STARTER_OWNED_SEEDS_QTY } : normalizeFarmBarn(raw.seeds),
            orders: {
                slots: orderSlots,
                dailySpecialDate: rawOrders.dailySpecialDate ? String(rawOrders.dailySpecialDate) : today,
                dailySpecialDone: Boolean(rawOrders.dailySpecialDone)
            },
            unlocks: {
                crops: dedupeStrings(rawUnlocks.crops),
                decor: dedupeStrings(rawUnlocks.decor)
            },
            tools: {
                sprinkler: Boolean(rawTools.sprinkler),
                harvester: Boolean(rawTools.harvester),
                ranchBell: Boolean(rawTools.ranchBell),
                cozyHammock: hasHammock
            },
            energy,
            decor: {
                theme,
                unlockedThemes,
                slots: decorSlots
            },
            dailyCoinRuns: {
                date: rawDaily.date ? String(rawDaily.date) : today,
                count: Math.max(0, Math.floor(Number(rawDaily.count) || 0))
            },
            plotEvents: {
                lastRollAt: Math.max(0, Number(raw.plotEvents && raw.plotEvents.lastRollAt) || 0)
            },
            neighbors: {
                date: rawNeighbors.date ? String(rawNeighbors.date) : today,
                done: Object.fromEntries(FARM_DEFAULTS.NEIGHBORS.map((n) => [
                    n.id,
                    normNeighborArr(rawNeighbors.done && rawNeighbors.done[n.id])
                ]))
            },
            ranchShift: {
                date: rawRanchShift.date ? String(rawRanchShift.date) : today,
                active: rawRanchShift.date === today ? Boolean(rawRanchShift.active) : false
            },
            npcs
        };
    }

    function createDefaultProfile() {
        return {
            profileId: generateProfileId(),
            classCode: null,
            updatedAt: new Date().toISOString(),
            stars: 0,
            badges: [],
            unlocks: [],
            stickers: [],
            stickerBoard: createDefaultStickerBoard(),
            entitlements: [],
            equipped: { ...DEFAULT_EQUIPPED },
            settings: { ...DEFAULT_SETTINGS },
            streak: { count: 0, lastPlayDate: null, graceWeek: null, milestonesClaimed: [] },
            sessions: { count: 0, lastPlayedAt: null },
            questsCompleted: 0,
            dailyQuests: createDefaultDailyQuests(),
            farm: createDefaultFarm(),
            games: {},
            gameData: {},
            mastery: {},
            masterySchedule: {},
            skillStats: {},
            standardStats: {},
            missedLog: [],
            clearedMissed: {}
        };
    }

    function normalizeProfile(parsed, nowDate) {
        const base = createDefaultProfile();
        if (!parsed || typeof parsed !== 'object') return base;
        const profileId = (typeof parsed.profileId === 'string' && parsed.profileId.trim().length > 0)
            ? parsed.profileId.trim()
            : base.profileId;
        const updatedAt = (typeof parsed.updatedAt === 'string' && parsed.updatedAt.trim().length > 0)
            ? parsed.updatedAt.trim()
            : ((parsed.sessions && typeof parsed.sessions.lastPlayedAt === 'string' && parsed.sessions.lastPlayedAt) || null);
        return {
            ...base,
            ...parsed,
            profileId,
            classCode: normalizeClassCode(parsed.classCode),
            updatedAt,
            streak: {
                count: 0,
                lastPlayDate: null,
                graceWeek: null,
                ...(parsed.streak || {}),
                milestonesClaimed: normalizeMilestonesClaimed(parsed.streak && parsed.streak.milestonesClaimed)
            },
            sessions: { count: 0, lastPlayedAt: null, ...(parsed.sessions || {}) },
            questsCompleted: Math.max(0, Number(parsed.questsCompleted) || 0),
            dailyQuests: normalizeDailyQuests(parsed.dailyQuests),
            farm: normalizeFarm(parsed.farm, parsed, nowDate),
            equipped: { ...DEFAULT_EQUIPPED, ...(parsed.equipped || {}) },
            settings: normalizeSettings(parsed.settings),
            games: parsed.games || {},
            gameData: (parsed.gameData && typeof parsed.gameData === 'object') ? parsed.gameData : {},
            mastery: (parsed.mastery && typeof parsed.mastery === 'object') ? parsed.mastery : {},
            masterySchedule: normalizeMasterySchedule(parsed.masterySchedule),
            skillStats: normalizeSkillStats(parsed.skillStats),
            standardStats: normalizeStandardStats(parsed.standardStats),
            badges: dedupeStrings(parsed.badges),
            unlocks: dedupeStrings(parsed.unlocks),
            stickers: dedupeStrings(parsed.stickers),
            stickerBoard: normalizeStickerBoard(parsed.stickerBoard, dedupeStrings(parsed.stickers)),
            entitlements: normalizeEntitlements(parsed.entitlements),
            missedLog: Array.isArray(parsed.missedLog) ? parsed.missedLog : [],
            clearedMissed: normalizeClearedMissed(parsed.clearedMissed)
        };
    }

    const LocalOnlyAdapter = Object.freeze({
        name: 'local-only',
        pull() {
            return Promise.resolve(null);
        },
        push() {
            return Promise.resolve({ ok: true });
        }
    });

    let activeStorageAdapter = LocalOnlyAdapter;

    function isFileProtocol() {
        try {
            return Boolean(global.location && global.location.protocol === 'file:');
        } catch {
            return false;
        }
    }

    function setStorageAdapter(adapter) {
        if (adapter === null || adapter === undefined) {
            activeStorageAdapter = LocalOnlyAdapter;
            return activeStorageAdapter;
        }
        if (typeof adapter !== 'object' || typeof adapter.pull !== 'function' || typeof adapter.push !== 'function') {
            throw new TypeError('ArcadeProfile.setStorageAdapter: adapter must provide pull(profileId) and push(profileId, snapshot) functions');
        }
        activeStorageAdapter = adapter;
        return activeStorageAdapter;
    }

    function getStorageAdapter() {
        return activeStorageAdapter;
    }

    function cloneSnapshot(profile) {
        return JSON.parse(JSON.stringify(profile));
    }

    function scheduleAdapterPush(profile) {
        if (!profile || !profile.profileId) return;
        if (activeStorageAdapter === LocalOnlyAdapter || isFileProtocol()) return;
        try {
            const snapshot = cloneSnapshot(profile);
            Promise.resolve()
                .then(() => activeStorageAdapter.push(snapshot.profileId, snapshot))
                .catch(() => {});
        } catch {
            // Never throw into synchronous game loops
        }
    }

    function migrateLegacyGlobalKeys(store) {
        let migrated = false;
        try {
            const rawPlaneStats = global.localStorage.getItem(LEGACY_PLANE_STATS_KEY);
            const rawPlaneCustom = global.localStorage.getItem(LEGACY_PLANE_CUSTOM_KEY);
            const rawDinoStats = global.localStorage.getItem(LEGACY_DINO_STATS_KEY);
            if (!rawPlaneStats && !rawPlaneCustom && !rawDinoStats) return false;

            const guest = normalizeProfile(store.users.Guest);

            if (rawPlaneStats) {
                try {
                    const planeStats = JSON.parse(rawPlaneStats);
                    if (planeStats && typeof planeStats === 'object') {
                        const prevPlaneData = (guest.gameData.plane && typeof guest.gameData.plane === 'object') ? guest.gameData.plane : {};
                        const prevSectors = (prevPlaneData.sectors && typeof prevPlaneData.sectors === 'object') ? prevPlaneData.sectors : {};
                        guest.gameData.plane = {
                            ...prevPlaneData,
                            sectors: { ...planeStats, ...prevSectors }
                        };
                        const vals = Object.values(planeStats).filter(v => v && typeof v === 'object');
                        const maxScore = vals.reduce((m, s) => Math.max(m, Number(s.highScore) || 0), 0);
                        const maxWpm = vals.reduce((m, s) => Math.max(m, Number(s.bestWpm) || 0), 0);
                        const maxAcc = vals.reduce((m, s) => Math.max(m, Number(s.bestAcc) || 0), 0);
                        const prevGame = guest.games.plane || { plays: 0, bestScore: 0, bestWpm: 0, bestAcc: 0 };
                        guest.games.plane = {
                            plays: prevGame.plays || 0,
                            bestScore: Math.max(prevGame.bestScore || 0, maxScore),
                            bestWpm: Math.max(prevGame.bestWpm || 0, maxWpm),
                            bestAcc: Math.max(prevGame.bestAcc || 0, maxAcc)
                        };
                    }
                } catch {}
                global.localStorage.removeItem(LEGACY_PLANE_STATS_KEY);
                migrated = true;
            }

            if (rawPlaneCustom) {
                const prevPlaneData = (guest.gameData.plane && typeof guest.gameData.plane === 'object') ? guest.gameData.plane : {};
                if (!prevPlaneData.customWords) {
                    guest.gameData.plane = { ...prevPlaneData, customWords: String(rawPlaneCustom) };
                }
                global.localStorage.removeItem(LEGACY_PLANE_CUSTOM_KEY);
                migrated = true;
            }

            if (rawDinoStats) {
                try {
                    const dinoStats = JSON.parse(rawDinoStats);
                    if (dinoStats && typeof dinoStats === 'object') {
                        const prevGame = guest.games.dino || { plays: 0, bestScore: 0, bestWpm: 0, bestAcc: 0 };
                        guest.games.dino = {
                            plays: prevGame.plays || 0,
                            bestScore: prevGame.bestScore || 0,
                            bestWpm: Math.max(prevGame.bestWpm || 0, Number(dinoStats.bestWpm) || 0),
                            bestAcc: Math.max(prevGame.bestAcc || 0, Number(dinoStats.bestAcc) || 0)
                        };
                    }
                } catch {}
                global.localStorage.removeItem(LEGACY_DINO_STATS_KEY);
                migrated = true;
            }

            store.users.Guest = guest;
        } catch {
            // Ignore storage errors
        }
        return migrated;
    }

    function loadStore() {
        try {
            const raw = global.localStorage.getItem(PROFILES_KEY);
            if (raw) {
                const store = JSON.parse(raw);
                if (store && store.users && typeof store.users === 'object') {
                    const names = Object.keys(store.users);
                    const active = (store.activeUser && store.users[store.activeUser]) ? store.activeUser : (names[0] || 'Guest');
                    if (!store.users[active]) store.users[active] = createDefaultProfile();
                    const normalized = { activeUser: active, users: store.users };
                    let dirty = migrateLegacyGlobalKeys(normalized);
                    Object.keys(normalized.users).forEach(u => {
                        const rawUser = normalized.users[u];
                        if (!rawUser || typeof rawUser !== 'object' || typeof rawUser.profileId !== 'string' || !rawUser.profileId.trim()) {
                            normalized.users[u] = normalizeProfile(rawUser);
                            dirty = true;
                        }
                    });
                    if (dirty) saveStore(normalized);
                    return normalized;
                }
            }
            // Migrate legacy single-user profile into Guest
            const legacyRaw = global.localStorage.getItem(PROFILE_KEY);
            const guestProfile = legacyRaw ? normalizeProfile(JSON.parse(legacyRaw)) : createDefaultProfile();
            const initStore = { activeUser: 'Guest', users: { Guest: guestProfile } };
            migrateLegacyGlobalKeys(initStore);
            global.localStorage.setItem(PROFILES_KEY, JSON.stringify(initStore));
            return initStore;
        } catch (err) {
            if (global.ArcadeDiagnostics && typeof global.ArcadeDiagnostics.logError === 'function') {
                global.ArcadeDiagnostics.logError('storage_load_error', err);
            }
            return { activeUser: 'Guest', users: { Guest: createDefaultProfile() } };
        }
    }

    function saveStore(store) {
        try {
            global.localStorage.setItem(PROFILES_KEY, JSON.stringify(store));
            const activeProf = store.users[store.activeUser];
            if (activeProf) {
                global.localStorage.setItem(PROFILE_KEY, JSON.stringify(activeProf));
            }
        } catch (err) {
            if (global.ArcadeDiagnostics && typeof global.ArcadeDiagnostics.logError === 'function') {
                global.ArcadeDiagnostics.logError('storage_save_error', err);
            }
        }
        return store;
    }

    function loadProfile() {
        const store = loadStore();
        return normalizeProfile(store.users[store.activeUser]);
    }

    function commitProfile(store, userName, profile, nowDate) {
        const now = nowDate instanceof Date ? nowDate : new Date();
        const saved = normalizeProfile(profile, now);
        saved.updatedAt = now.toISOString();
        store.users[userName] = saved;
        saveStore(store);
        scheduleAdapterPush(saved);
        return saved;
    }

    function saveProfile(profile) {
        const store = loadStore();
        return commitProfile(store, store.activeUser, profile);
    }

    function getActiveUser() {
        return loadStore().activeUser;
    }

    function listUsers() {
        return Object.keys(loadStore().users);
    }

    function switchUser(name) {
        const clean = String(name || '').trim().slice(0, 24);
        if (!clean) return loadProfile();
        const store = loadStore();
        if (!store.users[clean]) {
            store.users[clean] = createDefaultProfile();
        }
        store.activeUser = clean;
        saveStore(store);
        return normalizeProfile(store.users[clean]);
    }

    function exportProfileJSON(name = null) {
        const store = loadStore();
        const target = name && store.users[name] ? name : store.activeUser;
        const payload = {
            version: 1,
            name: target,
            exportedAt: new Date().toISOString(),
            profile: normalizeProfile(store.users[target])
        };
        return JSON.stringify(payload, null, 2);
    }

    function importProfileJSON(jsonText) {
        try {
            const data = JSON.parse(jsonText);
            const rawName = (data && data.name) ? data.name : 'Imported';
            const cleanName = String(rawName).trim().slice(0, 24) || 'Imported';
            const rawProfile = (data && data.profile) ? data.profile : data;
            const prof = normalizeProfile(rawProfile);
            const store = loadStore();
            store.users[cleanName] = prof;
            store.activeUser = cleanName;
            saveStore(store);
            return { ok: true, name: cleanName, profile: prof };
        } catch {
            return { ok: false, reason: 'Invalid JSON profile file' };
        }
    }

    function updateStreak(profile, now = new Date()) {
        const today = getLocalDateKey(now);
        const last = profile.streak.lastPlayDate;

        if (last !== today) {
            if (last) {
                const gap = diffCalendarDays(last, today);
                if (gap === 1) {
                    profile.streak.count = (profile.streak.count || 0) + 1;
                } else if (gap === 2) {
                    const currentWeek = getISOWeekKey(now);
                    if (profile.streak.graceWeek !== currentWeek) {
                        profile.streak.count = (profile.streak.count || 0) + 1;
                        profile.streak.graceWeek = currentWeek;
                    } else {
                        profile.streak.count = 1;
                    }
                } else {
                    profile.streak.count = 1;
                }
            } else {
                profile.streak.count = 1;
            }
            profile.streak.lastPlayDate = today;
        }

        const unlocked = [];
        if (profile.streak.count >= 3 && unlockBadgeInProfile(profile, 'streak_3')) {
            unlocked.push('streak_3');
        }
        if (profile.streak.count >= 7 && unlockBadgeInProfile(profile, 'streak_7')) {
            unlocked.push('streak_7');
        }

        const claimed = normalizeMilestonesClaimed(profile.streak.milestonesClaimed);
        const claimedSet = new Set(claimed);
        let milestoneStars = 0;
        const milestonesAwarded = [];
        STREAK_MILESTONES.forEach((m) => {
            if (profile.streak.count >= m.days && !claimedSet.has(m.days)) {
                claimedSet.add(m.days);
                profile.stars = (Number(profile.stars) || 0) + m.bonus;
                milestoneStars += m.bonus;
                milestonesAwarded.push(m.days);
            }
        });
        profile.streak.milestonesClaimed = Array.from(claimedSet).sort((a, b) => a - b);

        return { badges: unlocked, milestoneStars, milestonesAwarded };
    }

    function getStreakGraceStatus(now = new Date()) {
        const profile = loadProfile();
        const currentWeek = getISOWeekKey(now);
        const usedThisWeek = Boolean(profile.streak && profile.streak.graceWeek === currentWeek);
        return {
            graceWeek: profile.streak ? profile.streak.graceWeek : null,
            currentWeek,
            usedThisWeek,
            available: !usedThisWeek
        };
    }

    function ensureDailyQuests(profile, userName, now = new Date()) {
        const today = getLocalDateKey(now);
        if (
            profile.dailyQuests &&
            profile.dailyQuests.date === today &&
            Array.isArray(profile.dailyQuests.quests) &&
            profile.dailyQuests.quests.length === 3
        ) {
            return false;
        }
        const smartTarget = computeSmartReviewTarget(profile.missedLog);
        const quests = [0, 1, 2].map(slot => {
            let pool = DAILY_QUEST_POOLS[slot];
            if (slot === 2 && smartTarget && smartTarget.total >= 3) {
                pool = [
                    ...pool,
                    {
                        id: 'smart_review',
                        slot: 2,
                        subject: 'review',
                        title: 'Smart Review Mission',
                        desc: 'Practice missed items in a Smart Review run',
                        targetGame: smartTarget.gameId,
                        targetGames: [smartTarget.gameId],
                        practice: 'missed',
                        minAcc: 0,
                        reward: DAILY_QUEST_REWARD
                    }
                ];
            }
            const idx = hashString(`${userName}:${today}:slot${slot}`) % pool.length;
            const tpl = pool[idx];
            return {
                ...tpl,
                targetGames: Array.isArray(tpl.targetGames) ? [...tpl.targetGames] : null,
                practice: tpl.practice ? String(tpl.practice) : null,
                done: false
            };
        });
        profile.dailyQuests = {
            date: today,
            quests,
            bonusClaimed: false
        };
        return true;
    }

    function getDailyQuests(now = new Date()) {
        const store = loadStore();
        const activeUser = store.activeUser;
        const profile = normalizeProfile(store.users[activeUser]);
        if (ensureDailyQuests(profile, activeUser, now)) {
            store.users[activeUser] = profile;
            saveStore(store);
        }
        const dq = profile.dailyQuests;
        const completedCount = dq.quests.filter(q => q.done).length;
        return {
            date: dq.date,
            quests: dq.quests.map(q => ({ ...q, targetGames: Array.isArray(q.targetGames) ? [...q.targetGames] : null })),
            bonusClaimed: Boolean(dq.bonusClaimed),
            completedCount,
            totalCount: dq.quests.length
        };
    }

    function evaluateDailyQuests(profile, gameId, effectiveAcc, validRun, sessionIso) {
        const completedQuests = [];
        let questStarsEarned = 0;
        let questCoinsEarned = 0;
        let dailyChestAwarded = false;
        let dailyChestCoins = 0;
        let dailyHeroUnlocked = false;

        if (!validRun || !profile.dailyQuests || !Array.isArray(profile.dailyQuests.quests)) {
            return { questStarsEarned, questCoinsEarned, dailyChestAwarded, dailyChestCoins, dailyHeroUnlocked, completedQuests };
        }

        profile.dailyQuests.quests.forEach(q => {
            if (!q || q.done) return;
            let gameMatch = true;
            if (q.targetGame) {
                gameMatch = q.targetGame === gameId;
            } else if (Array.isArray(q.targetGames) && q.targetGames.length > 0) {
                gameMatch = q.targetGames.includes(gameId);
            }
            const accMatch = effectiveAcc >= (Number(q.minAcc) || 0);
            if (gameMatch && accMatch) {
                q.done = true;
                const reward = Math.max(0, Number(q.reward) || DAILY_QUEST_REWARD);
                profile.stars += reward;
                questStarsEarned += reward;
                questCoinsEarned += FARM_DEFAULTS.DAILY_QUEST_COINS;
                profile.questsCompleted = (profile.questsCompleted || 0) + 1;
                completedQuests.push(q.id);
            }
        });

        if (
            !profile.dailyQuests.bonusClaimed &&
            profile.dailyQuests.quests.length === 3 &&
            profile.dailyQuests.quests.every(q => q.done)
        ) {
            profile.dailyQuests.bonusClaimed = true;
            profile.stars += DAILY_CHEST_BONUS;
            questStarsEarned += DAILY_CHEST_BONUS;
            dailyChestCoins = FARM_DEFAULTS.DAILY_CHEST_COINS;
            dailyChestAwarded = true;
            dailyHeroUnlocked = unlockBadgeInProfile(profile, 'daily_hero');
        }

        if ((questCoinsEarned > 0 || dailyChestCoins > 0) && profile.farm) {
            profile.farm.coins = Math.max(0, Number(profile.farm.coins) || 0) + questCoinsEarned + dailyChestCoins;
            profile.farm.updatedAt = sessionIso || new Date().toISOString();
        }

        return { questStarsEarned, questCoinsEarned, dailyChestAwarded, dailyChestCoins, dailyHeroUnlocked, completedQuests };
    }

    function unlockBadgeInProfile(profile, badgeId) {
        if (!badgeId || profile.badges.includes(badgeId)) return false;
        profile.badges.push(badgeId);
        return true;
    }

    function normalizeMissedEntry(rawItem, gameId) {
        if (rawItem && typeof rawItem === 'object') {
            const baseItem = String(rawItem.item || rawItem.key || '').trim();
            const answer = String(rawItem.answer || '').trim();
            const key = String(rawItem.key || baseItem.split(' — ')[0] || '').trim();
            if (!baseItem) return null;
            const display = (answer && !baseItem.includes(' — ')) ? `${baseItem} — ${answer}` : baseItem;
            const entry = { item: display, key: key || display, answer };
            if (typeof rawItem.prompt === 'string' && rawItem.prompt.trim()) entry.prompt = rawItem.prompt.trim();
            if (typeof rawItem.rule === 'string' && rawItem.rule.trim()) entry.rule = rawItem.rule.trim();
            if (rawItem.meta && typeof rawItem.meta === 'object') entry.meta = rawItem.meta;
            return entry;
        }
        const str = String(rawItem || '').trim();
        if (!str) return null;
        const sepIdx = str.indexOf(' — ');
        const key = sepIdx > 0 ? str.slice(0, sepIdx).trim() : str;
        const answer = sepIdx > 0 ? str.slice(sepIdx + 3).trim() : '';
        return { item: str, key, answer };
    }

    function logMissedItems(profile, gameId, items) {
        if (!Array.isArray(items) || items.length === 0) return;
        const now = new Date().toISOString();
        const map = new Map();
        profile.missedLog.forEach(entry => {
            if (!entry || !entry.item) return;
            const normKey = entry.key || String(entry.item).split(' — ')[0].trim();
            map.set(`${entry.game}::${normKey.toLowerCase()}`, { ...entry, key: normKey });
        });

        items.forEach(rawItem => {
            const norm = normalizeMissedEntry(rawItem, gameId);
            if (!norm) return;
            const mapKey = `${gameId}::${norm.key.toLowerCase()}`;
            const prev = map.get(mapKey);
            if (prev) {
                prev.count += 1;
                prev.lastSeen = now;
                if (norm.item.includes(' — ') || !prev.item.includes(' — ')) prev.item = norm.item;
                if (norm.answer) prev.answer = norm.answer;
                if (norm.prompt) prev.prompt = norm.prompt;
                if (norm.rule) prev.rule = norm.rule;
                if (norm.meta) prev.meta = norm.meta;
            } else {
                const nextEntry = { item: norm.item, key: norm.key, answer: norm.answer, game: gameId, count: 1, lastSeen: now };
                if (norm.prompt) nextEntry.prompt = norm.prompt;
                if (norm.rule) nextEntry.rule = norm.rule;
                if (norm.meta) nextEntry.meta = norm.meta;
                map.set(mapKey, nextEntry);
            }
        });

        profile.missedLog = Array.from(map.values())
            .sort((a, b) => b.count - a.count)
            .slice(0, 50);
    }

    function getMissedItems(gameId = null) {
        const profile = loadProfile();
        const list = Array.isArray(profile.missedLog) ? profile.missedLog : [];
        return list
            .filter(entry => entry && entry.item && (!gameId || entry.game === gameId))
            .map(entry => {
                const str = String(entry.item);
                const sepIdx = str.indexOf(' — ');
                const key = entry.key || (sepIdx > 0 ? str.slice(0, sepIdx).trim() : str);
                const answer = entry.answer || (sepIdx > 0 ? str.slice(sepIdx + 3).trim() : '');
                return { ...entry, key, answer };
            });
    }

    function clearMissedItem(gameId, keyOrItem) {
        const target = String(keyOrItem || '').trim().toLowerCase();
        if (!gameId || !target) return false;
        const targetPrefix = target.split(' — ')[0].trim();
        const profile = loadProfile();
        const before = profile.missedLog.length;
        const now = new Date().toISOString();
        const clearedKeys = [];
        profile.missedLog = (profile.missedLog || []).filter(entry => {
            if (!entry || entry.game !== gameId) return true;
            const eItem = String(entry.item || '').trim().toLowerCase();
            const eKey = String(entry.key || eItem.split(' — ')[0] || '').trim().toLowerCase();
            const match = eItem === target || eKey === target || eKey === targetPrefix;
            if (match) clearedKeys.push(`${gameId}::${eKey}`);
            return !match;
        });
        if (profile.missedLog.length !== before) {
            if (!profile.clearedMissed || typeof profile.clearedMissed !== 'object') {
                profile.clearedMissed = {};
            }
            clearedKeys.forEach(k => { profile.clearedMissed[k] = now; });
            saveProfile(profile);
            return true;
        }
        return false;
    }

    function computeSmartReviewTarget(missedLog) {
        const counts = {};
        let total = 0;
        (Array.isArray(missedLog) ? missedLog : []).forEach(entry => {
            if (!entry || !entry.item || !SMART_REVIEW_SET.has(entry.game)) return;
            counts[entry.game] = (counts[entry.game] || 0) + 1;
            total += 1;
        });
        if (total === 0) return null;
        let bestGame = null;
        let bestCount = 0;
        for (let i = 0; i < SMART_REVIEW_GAMES.length; i++) {
            const g = SMART_REVIEW_GAMES[i];
            const c = counts[g] || 0;
            if (c > bestCount) {
                bestCount = c;
                bestGame = g;
            }
        }
        return bestGame ? { gameId: bestGame, count: bestCount, total } : null;
    }

    function getSmartReviewTarget() {
        const profile = loadProfile();
        return computeSmartReviewTarget(profile.missedLog);
    }

    const MASTERY_ORDER = { bronze: 1, silver: 2, gold: 3 };
    const MASTERY_XP = { bronze: 10, silver: 20, gold: 30 };

    const EXPLORER_RANKS = [
        { tier: 1, name: 'Rookie Cadet', icon: '🚀', minXp: 0, nextXp: 80 },
        { tier: 2, name: 'Star Explorer', icon: '🌟', minXp: 80, nextXp: 200 },
        { tier: 3, name: 'Galactic Scholar', icon: '🔭', minXp: 200, nextXp: 400 },
        { tier: 4, name: 'Master Architect', icon: '🏛️', minXp: 400, nextXp: 700 },
        { tier: 5, name: 'Arcade Legend', icon: '👑', minXp: 700, nextXp: 1200 },
        { tier: 6, name: 'Cosmic Pioneer', icon: '🌌', minXp: 1200, nextXp: 2000 },
        { tier: 7, name: 'Grand Scholar', icon: '🎓', minXp: 2000, nextXp: 3000 },
        { tier: 8, name: '180-Day Luminary', icon: '☀️', minXp: 3000, nextXp: null }
    ];

    function summarizeMastery(profile) {
        let xp = 0;
        let count = 0;
        const mastery = (profile && profile.mastery && typeof profile.mastery === 'object') ? profile.mastery : {};
        Object.values(mastery).forEach(gradeMap => {
            if (!gradeMap || typeof gradeMap !== 'object') return;
            Object.values(gradeMap).forEach(rank => {
                const pts = MASTERY_XP[rank];
                if (pts) {
                    xp += pts;
                    count += 1;
                }
            });
        });
        return { xp, count };
    }

    function computeExplorerRank(profileInput) {
        const profile = (profileInput && typeof profileInput === 'object') ? profileInput : loadProfile();
        const masterySummary = summarizeMastery(profile);
        const badgeCount = Array.isArray(profile.badges) ? profile.badges.length : 0;
        const questsCompleted = Math.max(0, Number(profile.questsCompleted) || 0);
        const sessionsCount = Math.max(0, Number(profile.sessions && profile.sessions.count) || 0);
        const xp = masterySummary.xp + (badgeCount * 15) + (questsCompleted * 10) + (sessionsCount * 2);

        let rank = EXPLORER_RANKS[0];
        for (let i = EXPLORER_RANKS.length - 1; i >= 0; i--) {
            if (xp >= EXPLORER_RANKS[i].minXp) {
                rank = EXPLORER_RANKS[i];
                break;
            }
        }

        const isMaxRank = rank.nextXp === null;
        const progressPct = isMaxRank
            ? 100
            : Math.max(0, Math.min(100, Math.round(((xp - rank.minXp) / (rank.nextXp - rank.minXp)) * 100)));
        const nextRank = isMaxRank ? null : EXPLORER_RANKS[rank.tier] || null;

        return {
            xp,
            tier: rank.tier,
            name: rank.name,
            icon: rank.icon,
            minXp: rank.minXp,
            nextXp: rank.nextXp,
            progressPct,
            isMaxRank,
            nextRankName: nextRank ? nextRank.name : null
        };
    }

    function computeMasteryRank(accuracy, completed = true, attempts = null, thresholds = null) {
        if (!completed || (attempts !== null && Number(attempts) <= 0)) return null;
        const acc = Number(accuracy) || 0;
        const goldMin = (thresholds && typeof thresholds.gold === 'number') ? thresholds.gold : 95;
        const silverMin = (thresholds && typeof thresholds.silver === 'number') ? thresholds.silver : 85;
        const bronzeMin = (thresholds && typeof thresholds.bronze === 'number') ? thresholds.bronze : 70;
        if (acc >= goldMin) return 'gold';
        if (acc >= silverMin) return 'silver';
        if (acc >= bronzeMin) return 'bronze';
        return null;
    }

    function normalizeGradeKey(grade) {
        if (grade === null || grade === undefined) return null;
        const m = String(grade).match(/[345]/);
        return m ? m[0] : null;
    }

    function getValidPlays(gameEntry) {
        if (!gameEntry || typeof gameEntry !== 'object') return 0;
        return typeof gameEntry.validPlays === 'number' ? gameEntry.validPlays : (Number(gameEntry.plays) || 0);
    }

    function hasValidRunInAllGames(profile) {
        const games = (profile && profile.games && typeof profile.games === 'object') ? profile.games : {};
        return ALL_GAME_IDS.every(id => getValidPlays(games[id]) > 0);
    }

    function computeSkillPerformanceFromStat(skillId, stat, filterGrade) {
        const lifetime = stat
            ? {
                correct: Math.max(0, Number(stat.correct) || 0),
                total: Math.max(0, Number(stat.total) || 0),
                sessions: Math.max(0, Number(stat.sessions) || 0),
                lastPlayedAt: typeof stat.lastPlayedAt === 'string' ? stat.lastPlayedAt : ''
            }
            : { correct: 0, total: 0, sessions: 0, lastPlayedAt: '' };

        const rawHistory = (stat && Array.isArray(stat.history)) ? stat.history : [];
        const filtered = filterGrade === null
            ? rawHistory
            : rawHistory.filter((snap) => snap && snap.grade === filterGrade);
        const windowSnaps = filtered.slice(-SKILL_WINDOW_LIMIT);

        let correct = 0;
        let total = 0;
        for (let i = 0; i < windowSnaps.length; i++) {
            correct += windowSnaps[i].correct;
            total += windowSnaps[i].total;
        }
        const sessions = windowSnaps.length;
        const accRatio = total > 0 ? (correct / total) : null;
        const accuracy = accRatio === null ? null : Math.round(accRatio * 1000) / 10;

        let status = 'unrated';
        if (total >= SKILL_MIN_QUESTIONS && sessions >= SKILL_MIN_SESSIONS && accRatio !== null) {
            if (correct * 100 >= SKILL_STRONG_MIN_PCT * total) status = 'strong';
            else if (correct * 100 >= SKILL_DEVELOPING_MIN_PCT * total) status = 'developing';
            else status = 'weak';
        }

        let trend = null;
        let delta = null;
        if (sessions >= SKILL_TREND_MIN_SESSIONS) {
            const split = Math.floor(sessions / 2);
            const priorSnaps = windowSnaps.slice(0, split);
            const recentSnaps = windowSnaps.slice(split);
            let priorCorrect = 0;
            let priorTotal = 0;
            let recentCorrect = 0;
            let recentTotal = 0;
            for (let i = 0; i < priorSnaps.length; i++) {
                priorCorrect += priorSnaps[i].correct;
                priorTotal += priorSnaps[i].total;
            }
            for (let i = 0; i < recentSnaps.length; i++) {
                recentCorrect += recentSnaps[i].correct;
                recentTotal += recentSnaps[i].total;
            }
            if (priorTotal >= SKILL_TREND_MIN_HALF_QUESTIONS && recentTotal >= SKILL_TREND_MIN_HALF_QUESTIONS) {
                const rawDeltaPp = ((recentCorrect / recentTotal) - (priorCorrect / priorTotal)) * 100;
                const diffNum = (recentCorrect * priorTotal - priorCorrect * recentTotal) * 100;
                const deadband = SKILL_TREND_DEADBAND_PP * recentTotal * priorTotal;
                delta = Math.round(rawDeltaPp * 10) / 10;
                if (diffNum >= deadband) trend = 'improving';
                else if (diffNum <= -deadband) trend = 'declining';
                else trend = 'steady';
            }
        }

        return {
            skillId,
            grade: filterGrade,
            status,
            trend,
            accuracy,
            delta,
            correct,
            total,
            sessions,
            accRatio,
            lifetime
        };
    }

    function resolveProfileFromOptions(options) {
        const opts = (options && typeof options === 'object') ? options : {};
        return (opts.profile && typeof opts.profile === 'object')
            ? normalizeProfile(opts.profile)
            : loadProfile();
    }

    function evaluateFastTrackEligibility(perf, wasActive) {
        if (!perf || perf.total < SKILL_MIN_QUESTIONS || perf.sessions < SKILL_MIN_SESSIONS || perf.accRatio === null) {
            return false;
        }
        return wasActive
            ? (perf.correct * 100 >= SKILL_FAST_TRACK_EXIT_MIN_PCT * perf.total)
            : (perf.correct * 100 >= SKILL_STRONG_MIN_PCT * perf.total);
    }

    function updateFastTrackHysteresisForGrade(stat, skillId, gradeKey) {
        if (!stat || !gradeKey) return false;
        const perf = computeSkillPerformanceFromStat(skillId, stat, gradeKey);
        if (!stat.fastTrackActiveByGrade || typeof stat.fastTrackActiveByGrade !== 'object') {
            stat.fastTrackActiveByGrade = {};
        }
        const wasActive = Boolean(stat.fastTrackActiveByGrade[gradeKey]);
        const nextActive = evaluateFastTrackEligibility(perf, wasActive);
        stat.fastTrackActiveByGrade[gradeKey] = nextActive;
        return nextActive;
    }

    function recordSkillBreakdown(profile, gameId, gradeKey, skillBreakdown, sessionIso) {
        if (!skillBreakdown || typeof skillBreakdown !== 'object' || Array.isArray(skillBreakdown)) return;
        if (!profile.skillStats || typeof profile.skillStats !== 'object') profile.skillStats = {};

        Object.keys(skillBreakdown).forEach((rawSkillId) => {
            const skillId = String(rawSkillId || '').trim();
            if (!skillId) return;
            const snap = normalizeSkillSnapshot({
                ts: sessionIso,
                gameId,
                grade: gradeKey,
                ...(skillBreakdown[rawSkillId] && typeof skillBreakdown[rawSkillId] === 'object' ? skillBreakdown[rawSkillId] : {})
            });
            if (!snap) return;

            const prev = profile.skillStats[skillId] || {
                correct: 0,
                total: 0,
                sessions: 0,
                lastPlayedAt: '',
                history: [],
                fastTrackActiveByGrade: {}
            };
            prev.correct = (Number(prev.correct) || 0) + snap.correct;
            prev.total = (Number(prev.total) || 0) + snap.total;
            prev.sessions = (Number(prev.sessions) || 0) + 1;
            prev.lastPlayedAt = maxIsoTimestamp(prev.lastPlayedAt, sessionIso) || sessionIso;
            prev.history = sortAndTrimSkillHistory([...(Array.isArray(prev.history) ? prev.history : []), snap]);
            if (gradeKey) {
                updateFastTrackHysteresisForGrade(prev, skillId, gradeKey);
            }
            profile.skillStats[skillId] = prev;
        });
    }

    function recordStandardBreakdown(profile, standardBreakdown, sessionIso) {
        if (!standardBreakdown || typeof standardBreakdown !== 'object' || Array.isArray(standardBreakdown)) return;
        if (!profile.standardStats || typeof profile.standardStats !== 'object') profile.standardStats = {};

        Object.keys(standardBreakdown).forEach((rawCode) => {
            const code = String(rawCode || '').trim().toUpperCase();
            if (!code) return;
            const item = standardBreakdown[rawCode];
            if (!item || typeof item !== 'object' || Array.isArray(item)) return;
            const rawTotal = Number(item.total);
            if (!Number.isFinite(rawTotal)) return;
            const total = Math.round(rawTotal);
            if (total <= 0) return;
            const rawCorrect = Number(item.correct);
            const correct = Number.isFinite(rawCorrect) ? Math.max(0, Math.min(total, Math.round(rawCorrect))) : 0;

            const prev = profile.standardStats[code] || { attempts: 0, correct: 0, lastSeen: '' };
            prev.attempts = (Number(prev.attempts) || 0) + total;
            prev.correct = Math.min(prev.attempts, (Number(prev.correct) || 0) + correct);
            prev.lastSeen = maxIsoTimestamp(prev.lastSeen, sessionIso) || sessionIso;
            profile.standardStats[code] = prev;
        });
    }

    function getStandardStats(code, options = {}) {
        const cleanCode = String(code || '').trim().toUpperCase();
        const profile = resolveProfileFromOptions(options);
        const entry = (cleanCode && profile.standardStats && profile.standardStats[cleanCode]) || null;
        const attempts = entry ? Math.max(0, Number(entry.attempts) || 0) : 0;
        const correct = entry ? Math.max(0, Math.min(attempts, Number(entry.correct) || 0)) : 0;
        const accuracy = attempts > 0 ? Math.round((correct / attempts) * 1000) / 10 : null;
        const lastSeen = entry && typeof entry.lastSeen === 'string' ? entry.lastSeen : '';
        return {
            code: cleanCode,
            attempts,
            correct,
            accuracy,
            lastSeen
        };
    }

    function recordScheduleUpdates(profile, defaultGameId, defaultGradeKey, scheduleUpdates, sessionDate) {
        if (!Array.isArray(scheduleUpdates) || scheduleUpdates.length === 0) return;
        if (!profile.masterySchedule || typeof profile.masterySchedule !== 'object') {
            profile.masterySchedule = {};
        }
        const sessionMs = sessionDate instanceof Date ? sessionDate.getTime() : Date.now();
        const sessionIso = new Date(sessionMs).toISOString();

        scheduleUpdates.forEach((raw) => {
            if (!raw || typeof raw !== 'object') return;
            const key = String(raw.key || '').trim();
            if (!key) return;
            const gameId = String(raw.gameId || defaultGameId || '').trim() || 'unknown';
            const gradeKey = normalizeGradeKey(raw.grade !== undefined && raw.grade !== null ? raw.grade : defaultGradeKey);
            if (!gradeKey) return;
            const grade = Number(gradeKey);
            const isCorrect = Boolean(raw.correct);
            const prev = profile.masterySchedule[key] || null;

            let nextBox;
            let nextStreak;
            let nextIntervalDays;
            if (isCorrect) {
                const prevBox = prev ? prev.box : 0;
                nextBox = Math.min(5, prevBox + 1);
                nextStreak = (prev ? prev.streak : 0) + 1;
                nextIntervalDays = LEITNER_INTERVAL_DAYS[nextBox - 1];
            } else {
                const prevBox = prev ? prev.box : 1;
                nextBox = prevBox <= 2 ? 1 : prevBox - 1;
                nextStreak = 0;
                nextIntervalDays = LEITNER_INTERVAL_DAYS[0];
            }

            const standard = typeof raw.standard === 'string' && raw.standard.trim()
                ? raw.standard.trim().toUpperCase()
                : (prev ? prev.standard : '');
            const skillId = typeof raw.skillId === 'string' && raw.skillId.trim()
                ? raw.skillId.trim()
                : (prev ? prev.skillId : '');

            profile.masterySchedule[key] = {
                key,
                gameId,
                grade,
                standard,
                skillId,
                box: nextBox,
                streak: nextStreak,
                correctCount: (prev ? prev.correctCount : 0) + (isCorrect ? 1 : 0),
                missCount: (prev ? prev.missCount : 0) + (isCorrect ? 0 : 1),
                lastReviewedAt: sessionIso,
                nextDueAt: new Date(sessionMs + nextIntervalDays * 86400000).toISOString()
            };
        });

        profile.masterySchedule = enforceMasteryScheduleCap(profile.masterySchedule);
    }

    function getDueScheduleItems(options = {}) {
        const opts = (options && typeof options === 'object') ? options : {};
        const profile = resolveProfileFromOptions(opts);
        const gameId = opts.gameId ? String(opts.gameId).trim() : null;
        const gradeKey = (opts.grade === null || opts.grade === undefined) ? null : normalizeGradeKey(opts.grade);
        const filterGrade = gradeKey ? Number(gradeKey) : null;
        const nowDate = opts.now instanceof Date ? opts.now : (opts.now ? new Date(opts.now) : new Date());
        const nowMs = nowDate.getTime();
        const limit = (typeof opts.limit === 'number' && opts.limit > 0) ? Math.floor(opts.limit) : null;

        const schedule = (profile.masterySchedule && typeof profile.masterySchedule === 'object')
            ? profile.masterySchedule
            : {};

        const due = Object.values(schedule).filter((entry) => {
            if (!entry || typeof entry !== 'object') return false;
            if (gameId && entry.gameId !== gameId) return false;
            if (filterGrade !== null && Number(entry.grade) !== filterGrade) return false;
            return parseTimestamp(entry.nextDueAt) <= nowMs;
        });

        due.sort((a, b) => {
            const dueDiff = parseTimestamp(a.nextDueAt) - parseTimestamp(b.nextDueAt);
            if (dueDiff !== 0) return dueDiff;
            if (a.box !== b.box) return a.box - b.box;
            return String(a.key).localeCompare(String(b.key));
        });

        return limit !== null ? due.slice(0, limit) : due;
    }

    function getMasterySchedule(options = {}) {
        const profile = resolveProfileFromOptions(options);
        return { ...(profile.masterySchedule || {}) };
    }

    function getSkillPerformance(skillId, options = {}) {
        const cleanId = String(skillId || '').trim();
        const opts = (options && typeof options === 'object') ? options : {};
        const profile = resolveProfileFromOptions(opts);
        const filterGrade = (opts.grade === null || opts.grade === undefined) ? null : normalizeGradeKey(opts.grade);
        const stat = (cleanId && profile.skillStats && profile.skillStats[cleanId]) || null;
        return computeSkillPerformanceFromStat(cleanId, stat, filterGrade);
    }

    function getAllSkillPerformance(options = {}) {
        const opts = (options && typeof options === 'object') ? options : {};
        const profile = resolveProfileFromOptions(opts);
        const filterGrade = (opts.grade === null || opts.grade === undefined) ? null : normalizeGradeKey(opts.grade);
        const out = {};
        const stats = profile.skillStats || {};
        Object.keys(stats).forEach((skillId) => {
            out[skillId] = computeSkillPerformanceFromStat(skillId, stats[skillId], filterGrade);
        });
        return out;
    }

    function getSkillWeights(skillIds, options = {}) {
        if (!Array.isArray(skillIds) || skillIds.length === 0) return {};
        const unique = dedupeStrings(skillIds);
        if (unique.length === 0) return {};
        const profile = resolveProfileFromOptions(options);
        const statuses = unique.map((id) => computeSkillPerformanceFromStat(id, profile.skillStats[id] || null, null).status);
        const firstStatus = statuses[0];

        const weights = {};
        if (!profile.settings || !profile.settings.weaknessFocus || statuses.every((st) => st === firstStatus)) {
            const uniform = 1 / unique.length;
            unique.forEach((id) => { weights[id] = uniform; });
            return weights;
        }

        const rawMap = { weak: 3, developing: 1.5, strong: 1, unrated: 1 };
        const rawWeights = statuses.map((st) => rawMap[st] || 1);
        let weakSum = 0;
        let nonWeakSum = 0;
        for (let i = 0; i < unique.length; i++) {
            if (statuses[i] === 'weak') weakSum += rawWeights[i];
            else nonWeakSum += rawWeights[i];
        }
        const totalRaw = weakSum + nonWeakSum;

        if (weakSum > 0 && nonWeakSum > 0 && (weakSum / totalRaw) > SKILL_WEAK_CAP) {
            const nonWeakShare = 1 - SKILL_WEAK_CAP;
            for (let i = 0; i < unique.length; i++) {
                weights[unique[i]] = statuses[i] === 'weak'
                    ? (rawWeights[i] / weakSum) * SKILL_WEAK_CAP
                    : (rawWeights[i] / nonWeakSum) * nonWeakShare;
            }
            return weights;
        }

        for (let i = 0; i < unique.length; i++) {
            weights[unique[i]] = rawWeights[i] / totalRaw;
        }
        return weights;
    }

    function pickWeightedSkill(skillIds, options = {}) {
        const weights = getSkillWeights(skillIds, options);
        const ids = Object.keys(weights);
        if (ids.length === 0) return null;
        const rng = (options && typeof options.rng === 'function') ? options.rng : Math.random;
        const r = rng();
        let acc = 0;
        for (let i = 0; i < ids.length; i++) {
            acc += weights[ids[i]];
            if (r < acc) return ids[i];
        }
        return ids[ids.length - 1];
    }

    function isFastTrackActive(skillId, activeGrade, options = {}) {
        const cleanId = String(skillId || '').trim();
        const gradeKey = normalizeGradeKey(activeGrade);
        if (!cleanId || !gradeKey) return false;
        const profile = resolveProfileFromOptions(options);
        if (!profile.settings || !profile.settings.fastTrack) return false;
        const stat = (profile.skillStats && profile.skillStats[cleanId]) || null;
        if (!stat) return false;
        const perf = computeSkillPerformanceFromStat(cleanId, stat, gradeKey);
        const wasActive = Boolean(stat.fastTrackActiveByGrade && stat.fastTrackActiveByGrade[gradeKey]);
        return evaluateFastTrackEligibility(perf, wasActive);
    }

    function recordSession(options = {}) {
        const {
            gameId = 'unknown',
            grade = null,
            accuracy = 0,
            score = 0,
            wpm = 0,
            missedItems = [],
            bossDefeated = false,
            badgeId = null,
            completed = true,
            attempts = null,
            masteryThresholds = null,
            skillBreakdown = null,
            standardBreakdown = null,
            scheduleUpdates = null,
            isPracticeDrill = false,
            now = new Date()
        } = options;

        const sessionDate = now instanceof Date ? now : new Date(now);
        const sessionIso = sessionDate.toISOString();
        const hasAttempts = attempts === null ? true : Number(attempts) > 0;
        const validRun = Boolean(completed) && hasAttempts;
        const effectiveAcc = hasAttempts ? Math.max(0, Math.min(100, Number(accuracy) || 0)) : 0;

        if (global.ArcadeDiagnostics && typeof global.ArcadeDiagnostics.logEvent === 'function') {
            global.ArcadeDiagnostics.logEvent('funnel', 'session_recorded', {
                grade: grade !== null && grade !== undefined ? Number(grade) : null,
                accuracy: Math.round(effectiveAcc),
                score: Number(score) || 0,
                missedCount: Array.isArray(missedItems) ? missedItems.length : 0,
                completed: Boolean(completed),
                isPracticeDrill: Boolean(isPracticeDrill)
            }, { gameId: String(gameId || 'unknown') });
        }

        const store = loadStore();
        const activeUser = store.activeUser;
        const profile = normalizeProfile(store.users[activeUser]);
        const streakResult = updateStreak(profile, sessionDate);
        const streakBadgesUnlocked = streakResult.badges;
        ensureDailyQuests(profile, activeUser, sessionDate);

        profile.sessions.count += 1;
        profile.sessions.lastPlayedAt = sessionIso;

        const starsEarned = computeMasteryStars(effectiveAcc, validRun, attempts);
        profile.stars += starsEarned;

        // Learning-to-Farm Coin & Energy Bridge (soft 50% diminishing returns on Coins after 8 valid runs/day; flat +15 Energy recharge; 0 for Practice Drills)
        let farmCoinsEarned = 0;
        let farmCoinsDiminished = false;
        let farmEnergyRestored = 0;
        let farmEnergy = null;
        if (validRun && !isPracticeDrill && profile.farm) {
            const todayKey = getLocalDateKey(sessionDate);
            if (!profile.farm.dailyCoinRuns || profile.farm.dailyCoinRuns.date !== todayKey) {
                profile.farm.dailyCoinRuns = { date: todayKey, count: 0 };
            }
            const priorCount = Math.max(0, Number(profile.farm.dailyCoinRuns.count) || 0);
            const baseCoins = effectiveAcc >= 95 ? 60 : (effectiveAcc >= 80 ? 40 : 25);
            farmCoinsDiminished = priorCount >= FARM_DEFAULTS.DAILY_COIN_FULL_RUN_CAP;
            farmCoinsEarned = farmCoinsDiminished ? Math.max(1, Math.floor(baseCoins * FARM_DEFAULTS.DAILY_COIN_DIMINISHED_MULT)) : baseCoins;
            profile.farm.dailyCoinRuns.count = priorCount + 1;
            profile.farm.coins = Math.max(0, Number(profile.farm.coins) || 0) + farmCoinsEarned;

            const hasHammock = Boolean(profile.farm.tools && profile.farm.tools.cozyHammock);
            profile.farm.energy = normalizeFarmEnergy(profile.farm.energy, profile.farm.level, hasHammock, todayKey);
            const effMax = computeFarmBaseMaxEnergy(profile.farm.level, hasHammock) + profile.farm.energy.tempCapBonus;
            const beforeEnergy = profile.farm.energy.current;
            const afterEnergy = Math.min(effMax, beforeEnergy + FARM_DEFAULTS.ENERGY.LEARNING_RUN_RECHARGE);
            profile.farm.energy.current = afterEnergy;
            farmEnergyRestored = afterEnergy - beforeEnergy;
            farmEnergy = { current: afterEnergy, max: effMax };

            profile.farm.updatedAt = sessionIso;
        }

        const prevGame = profile.games[gameId] || { plays: 0, validPlays: 0, bestScore: 0, bestWpm: 0, bestAcc: 0 };
        profile.games[gameId] = {
            plays: (Number(prevGame.plays) || 0) + 1,
            validPlays: getValidPlays(prevGame) + (validRun ? 1 : 0),
            bestScore: Math.max(prevGame.bestScore || 0, score),
            bestWpm: Math.max(prevGame.bestWpm || 0, wpm),
            bestAcc: Math.max(prevGame.bestAcc || 0, hasAttempts ? effectiveAcc : 0)
        };

        const gradeKey = normalizeGradeKey(grade);
        const earnedRank = computeMasteryRank(effectiveAcc, validRun, attempts, masteryThresholds);
        let masteryUpgraded = false;
        if (gradeKey && earnedRank) {
            if (!profile.mastery || typeof profile.mastery !== 'object') profile.mastery = {};
            if (!profile.mastery[gameId] || typeof profile.mastery[gameId] !== 'object') profile.mastery[gameId] = {};
            const prevRank = profile.mastery[gameId][gradeKey];
            if (!prevRank || (MASTERY_ORDER[earnedRank] || 0) > (MASTERY_ORDER[prevRank] || 0)) {
                profile.mastery[gameId][gradeKey] = earnedRank;
                masteryUpgraded = true;
            }
        }

        const questResult = evaluateDailyQuests(profile, gameId, effectiveAcc, validRun, sessionIso);

        const newlyUnlocked = [];
        streakBadgesUnlocked.forEach(id => newlyUnlocked.push(id));
        if (questResult.dailyHeroUnlocked) newlyUnlocked.push('daily_hero');
        if (validRun && !isPracticeDrill && badgeId && unlockBadgeInProfile(profile, badgeId)) newlyUnlocked.push(badgeId);
        if (gameId === 'spark_dash' && validRun && !isPracticeDrill && unlockBadgeInProfile(profile, 'spark_dash')) newlyUnlocked.push('spark_dash');
        if (validRun && !isPracticeDrill && effectiveAcc >= 95 && unlockBadgeInProfile(profile, 'sharp_shooter')) newlyUnlocked.push('sharp_shooter');
        if (bossDefeated && hasAttempts && !isPracticeDrill && unlockBadgeInProfile(profile, 'boss_slayer')) newlyUnlocked.push('boss_slayer');
        if (validRun && hasValidRunInAllGames(profile) && unlockBadgeInProfile(profile, 'all_rounder')) newlyUnlocked.push('all_rounder');
        if (validRun && summarizeMastery(profile).count >= 8 && unlockBadgeInProfile(profile, 'mastery_8')) newlyUnlocked.push('mastery_8');

        // Stamp prioritized cross-game learning highlights for Arcade Farm Room Hosts (max 3, 48h TTL)
        if (validRun && !isPracticeDrill && profile.farm) {
            const hlToday = getLocalDateKey(sessionDate);
            const hlCandidates = [];
            if (questResult.dailyChestAwarded) {
                hlCandidates.push({ id: `daily_chest:${hlToday}`, type: 'daily_chest', label: 'Daily Chest', gameId: String(gameId || '') });
            }
            (streakResult.milestonesAwarded || []).forEach((days) => {
                hlCandidates.push({ id: `streak:${days}`, type: 'streak_milestone', label: `${days}-Day Streak`, gameId: String(gameId || '') });
            });
            newlyUnlocked.forEach((bId) => {
                const bDef = BADGE_CATALOG.find((b) => b.id === bId);
                hlCandidates.push({ id: `badge:${bId}`, type: 'badge', label: (bDef && bDef.name) || String(bId), gameId: String(gameId || '') });
            });
            if (masteryUpgraded && gradeKey && earnedRank) {
                hlCandidates.push({ id: `mastery:${gameId}:${gradeKey}:${earnedRank}`, type: 'mastery', label: String(gameId || ''), gameId: String(gameId || '') });
            }
            if (effectiveAcc >= 100) {
                hlCandidates.push({ id: `perfect:${gameId}:${hlToday}`, type: 'perfect_run', label: String(gameId || ''), gameId: String(gameId || '') });
            }
            stampPendingHighlights(profile, hlCandidates, sessionDate);
        }

        logMissedItems(profile, gameId, missedItems);
        const prevFastTrack = {};
        if (gradeKey && skillBreakdown && typeof skillBreakdown === 'object') {
            Object.keys(skillBreakdown).forEach((sid) => {
                const st = profile.skillStats && profile.skillStats[sid];
                prevFastTrack[sid] = Boolean(st && st.fastTrackActiveByGrade && st.fastTrackActiveByGrade[gradeKey]);
            });
        }
        recordSkillBreakdown(profile, gameId, gradeKey, skillBreakdown, sessionIso);
        if (validRun && !isPracticeDrill && profile.farm && gradeKey && skillBreakdown && typeof skillBreakdown === 'object') {
            const ftCandidates = [];
            Object.keys(skillBreakdown).forEach((sid) => {
                const st = profile.skillStats && profile.skillStats[sid];
                const nowActive = Boolean(st && st.fastTrackActiveByGrade && st.fastTrackActiveByGrade[gradeKey]);
                if (nowActive && !prevFastTrack[sid]) {
                    ftCandidates.push({ id: `fast_track:${sid}:${gradeKey}`, type: 'fast_track', label: sid, gameId: String(gameId || '') });
                }
            });
            if (ftCandidates.length > 0) stampPendingHighlights(profile, ftCandidates, sessionDate);
        }
        recordStandardBreakdown(profile, standardBreakdown, sessionIso);
        recordScheduleUpdates(profile, gameId, gradeKey, scheduleUpdates, sessionDate);
        commitProfile(store, activeUser, profile, sessionDate);

        return {
            starsEarned,
            questStarsEarned: questResult.questStarsEarned,
            farmCoinsEarned,
            farmCoinsDiminished,
            farmEnergyRestored,
            farmEnergy,
            questCoinsEarned: questResult.questCoinsEarned,
            dailyChestCoins: questResult.dailyChestCoins,
            streakMilestoneStars: streakResult.milestoneStars,
            streakMilestonesAwarded: streakResult.milestonesAwarded,
            dailyChestAwarded: questResult.dailyChestAwarded,
            completedQuests: questResult.completedQuests,
            newlyUnlocked,
            profile: store.users[activeUser]
        };
    }

    function getFarmState() {
        return loadProfile().farm;
    }

    function saveFarmState(farmObj) {
        const profile = loadProfile();
        const nextFarm = normalizeFarm(farmObj, profile);
        nextFarm.updatedAt = new Date().toISOString();
        profile.farm = nextFarm;
        const saved = saveProfile(profile);
        return saved.farm;
    }

    function spendStarsForFarm(cost) {
        const amount = Math.max(0, Math.floor(Number(cost) || 0));
        const profile = loadProfile();
        if (amount === 0) return { ok: true, stars: profile.stars, profile };
        if ((Number(profile.stars) || 0) < amount) {
            return { ok: false, reason: 'Not enough stars', stars: profile.stars, profile };
        }
        profile.stars -= amount;
        const saved = saveProfile(profile);
        return { ok: true, stars: saved.stars, profile: saved };
    }

    function computeFarmReadySummary(farm, nowMs = Date.now(), localDateKey = null) {
        const ts = typeof nowMs === 'number' && Number.isFinite(nowMs) ? nowMs : Date.now();
        const today = localDateKey || getLocalDateKey(new Date(ts));
        if (!farm || typeof farm !== 'object') {
            return {
                readyCrops: 0,
                readyAnimals: 0,
                readyWorkshops: 0,
                totalReady: 0,
                neighborChoresLeft: FARM_DEFAULTS.NEIGHBOR_CHORES_PER_DAY,
                unreadMailCount: 0,
                starterOnly: true
            };
        }

        let readyCrops = 0;
        let anyPlanted = false;
        (Array.isArray(farm.plots) ? farm.plots : []).forEach((p) => {
            if (!p || !p.unlocked || !p.cropId) return;
            anyPlanted = true;
            if (p.readyAt > 0 && p.readyAt <= ts) readyCrops += 1;
        });

        let readyAnimals = 0;
        Object.values(farm.animals || {}).forEach((pen) => {
            if (!pen || !pen.unlocked) return;
            const ready = (Number(pen.readyCount) || 0) + ((pen.readyAt > 0 && pen.readyAt <= ts) ? Math.max(1, Number(pen.count) || 1) : 0);
            if (ready > 0) readyAnimals += 1;
        });

        let readyWorkshops = 0;
        Object.values(farm.workshops || {}).forEach((ws) => {
            if (!ws || !ws.unlocked) return;
            let count = Array.isArray(ws.readyTray) ? ws.readyTray.length : 0;
            if (Array.isArray(ws.queue)) {
                ws.queue.forEach((item) => {
                    if (item && item.readyAt > 0 && item.readyAt <= ts) count += 1;
                });
            }
            readyWorkshops += count;
        });

        const lv = Math.max(1, Number(farm.level) || 1);
        const sameDay = farm.neighbors && farm.neighbors.date === today;
        let neighborChoresLeft = 0;
        FARM_DEFAULTS.NEIGHBORS.forEach((n) => {
            if (lv < n.unlockLv) return;
            const doneArr = sameDay && farm.neighbors.done && Array.isArray(farm.neighbors.done[n.id])
                ? farm.neighbors.done[n.id]
                : Array(FARM_DEFAULTS.NEIGHBOR_CHORES_PER_DAY).fill(false);
            neighborChoresLeft += doneArr.filter((d) => !d).length;
        });

        const mailbox = (farm.npcs && farm.npcs.mailbox) || {};
        const unreadMailCount = (mailbox.friendLetter ? 1 : 0) + (mailbox.holidayCard ? 1 : 0);
        const totalReady = readyCrops + readyAnimals + readyWorkshops;
        const starterOnly = (Number(farm.xp) || 0) === 0 && !anyPlanted && totalReady === 0;
        return { readyCrops, readyAnimals, readyWorkshops, totalReady, neighborChoresLeft, unreadMailCount, starterOnly };
    }

    function getFarmReadySummary(nowMs = Date.now(), profileInput = null) {
        const profile = (profileInput && typeof profileInput === 'object') ? normalizeProfile(profileInput) : loadProfile();
        return computeFarmReadySummary(profile.farm, nowMs);
    }

    function getFarmHudSummary(nowMs = Date.now(), profileInput = null) {
        return getFarmReadySummary(nowMs, profileInput);
    }

    function getGameData(gameId, fallback = {}) {
        const profile = loadProfile();
        const data = profile.gameData && profile.gameData[gameId];
        return (data !== undefined && data !== null) ? data : fallback;
    }

    function setGameData(gameId, value) {
        const profile = loadProfile();
        if (!profile.gameData || typeof profile.gameData !== 'object') {
            profile.gameData = {};
        }
        profile.gameData[gameId] = value;
        saveProfile(profile);
        return value;
    }

    function awardStars(amount) {
        const profile = loadProfile();
        profile.stars = Math.max(0, profile.stars + (Number(amount) || 0));
        saveProfile(profile);
        return profile.stars;
    }

    function unlockBadge(badgeId) {
        const profile = loadProfile();
        const unlocked = unlockBadgeInProfile(profile, badgeId);
        if (unlocked) saveProfile(profile);
        return unlocked;
    }

    function purchaseItem(itemId) {
        const item = SHOP_ITEMS.find(i => i.id === itemId);
        if (!item) return { ok: false, reason: 'Item not found' };
        const profile = loadProfile();
        if (profile.unlocks.includes(itemId)) {
            profile.equipped[item.category] = itemId;
            saveProfile(profile);
            return { ok: true, profile };
        }
        if (profile.stars < item.cost) {
            return { ok: false, reason: 'Not enough stars' };
        }
        profile.stars -= item.cost;
        profile.unlocks.push(itemId);
        profile.equipped[item.category] = itemId;
        saveProfile(profile);
        return { ok: true, profile };
    }

    function equipItem(category, itemId) {
        const profile = loadProfile();
        if (itemId && !profile.unlocks.includes(itemId)) return profile;
        profile.equipped[category] = (profile.equipped[category] === itemId) ? null : itemId;
        saveProfile(profile);
        return profile;
    }

    function getEquippedAvatar(profileInput) {
        const profile = (profileInput && typeof profileInput === 'object') ? profileInput : loadProfile();
        const avatarId = profile.equipped && profile.equipped.avatar;
        if (!avatarId) return null;
        return SHOP_ITEMS.find(item => item.category === 'avatar' && item.id === avatarId) || null;
    }

    function purchaseSticker(stickerId) {
        const sticker = STICKER_CATALOG.find(s => s.id === stickerId);
        if (!sticker) return { ok: false, reason: 'Sticker not found' };
        const profile = loadProfile();
        if (profile.stickers.includes(stickerId)) {
            return { ok: false, reason: 'Already owned', profile };
        }
        if (profile.stars < sticker.cost) {
            return { ok: false, reason: 'Not enough stars', profile };
        }
        profile.stars -= sticker.cost;
        profile.stickers.push(stickerId);
        saveProfile(profile);
        return { ok: true, profile };
    }

    function purchaseBoardTheme(themeId) {
        const theme = BOARD_THEMES.find(t => t.id === themeId);
        if (!theme) return { ok: false, reason: 'Theme not found' };
        const profile = loadProfile();
        const board = normalizeStickerBoard(profile.stickerBoard, profile.stickers);
        if (board.unlockedThemes.includes(themeId)) {
            board.theme = themeId;
            profile.stickerBoard = board;
            saveProfile(profile);
            return { ok: true, profile };
        }
        if (profile.stars < theme.cost) {
            return { ok: false, reason: 'Not enough stars', profile };
        }
        profile.stars -= theme.cost;
        board.unlockedThemes.push(themeId);
        board.theme = themeId;
        profile.stickerBoard = board;
        saveProfile(profile);
        return { ok: true, profile };
    }

    function setStickerBoardTheme(themeId) {
        const theme = BOARD_THEMES.find(t => t.id === themeId);
        if (!theme) return { ok: false, reason: 'Theme not found' };
        const profile = loadProfile();
        const board = normalizeStickerBoard(profile.stickerBoard, profile.stickers);
        if (!board.unlockedThemes.includes(themeId)) {
            return { ok: false, reason: 'Theme locked', profile };
        }
        board.theme = themeId;
        profile.stickerBoard = board;
        saveProfile(profile);
        return { ok: true, profile };
    }

    function placeStickerOnBoard(slotIndex, stickerId) {
        const idx = Number(slotIndex);
        if (!Number.isInteger(idx) || idx < 0 || idx >= STICKER_BOARD_SLOTS) {
            return { ok: false, reason: 'Invalid slot index' };
        }
        const sid = String(stickerId || '').trim();
        const profile = loadProfile();
        if (!sid || !profile.stickers.includes(sid)) {
            return { ok: false, reason: 'Sticker not owned', profile };
        }
        const board = normalizeStickerBoard(profile.stickerBoard, profile.stickers);
        for (let i = 0; i < board.slots.length; i++) {
            if (board.slots[i] === sid) board.slots[i] = null;
        }
        board.slots[idx] = sid;
        profile.stickerBoard = board;
        saveProfile(profile);
        return { ok: true, profile };
    }

    function removeStickerFromBoard(slotIndex) {
        const idx = Number(slotIndex);
        if (!Number.isInteger(idx) || idx < 0 || idx >= STICKER_BOARD_SLOTS) {
            return { ok: false, reason: 'Invalid slot index' };
        }
        const profile = loadProfile();
        const board = normalizeStickerBoard(profile.stickerBoard, profile.stickers);
        board.slots[idx] = null;
        profile.stickerBoard = board;
        saveProfile(profile);
        return { ok: true, profile };
    }

    function getMasteryRanks(gameId) {
        const profile = loadProfile();
        const m = (profile.mastery && profile.mastery[gameId]) || {};
        return { '3': m['3'] || null, '4': m['4'] || null, '5': m['5'] || null };
    }

    function getGradeParam() {
        try {
            const g = new URLSearchParams(global.location.search).get('grade');
            if (g === '3' || g === '4' || g === '5') return g;
            if (g === '6' && hasEntitlement(PAID_FEATURE_KEYS.GRADE6_PLUS)) return '6';
            return null;
        } catch {
            return null;
        }
    }

    function getPracticeParam() {
        try {
            return new URLSearchParams(global.location.search).get('practice') === 'missed';
        } catch {
            return false;
        }
    }

    function computeMasteryStars(accuracy, completed = true, attempts = null) {
        if (!completed || (attempts !== null && Number(attempts) <= 0)) return 0;
        const acc = Number(accuracy) || 0;
        if (acc >= 95) return 3;
        if (acc >= 80) return 2;
        return 1;
    }

    function parseTimestamp(iso) {
        if (!iso || typeof iso !== 'string') return 0;
        const t = Date.parse(iso);
        return Number.isNaN(t) ? 0 : t;
    }

    function maxString(a, b) {
        if (a && b) return b > a ? b : a;
        return a || b || null;
    }

    function maxIsoTimestamp(a, b) {
        const ta = parseTimestamp(a);
        const tb = parseTimestamp(b);
        if (ta === 0 && tb === 0) return a || b || null;
        return tb > ta ? b : a;
    }

    function unionStrings(a, b) {
        const set = new Set();
        (Array.isArray(a) ? a : []).forEach(v => { if (v) set.add(String(v)); });
        (Array.isArray(b) ? b : []).forEach(v => { if (v) set.add(String(v)); });
        return Array.from(set);
    }

    function mergeDailyQuests(localDQ, remoteDQ) {
        const lDate = localDQ && localDQ.date ? String(localDQ.date) : null;
        const rDate = remoteDQ && remoteDQ.date ? String(remoteDQ.date) : null;
        if (lDate && rDate && lDate === rDate) {
            const byId = new Map();
            const order = [];
            const addQuest = (q) => {
                if (!q || !q.id) return;
                const existing = byId.get(q.id);
                if (existing) {
                    existing.done = Boolean(existing.done || q.done);
                } else {
                    const copy = { ...q, targetGames: Array.isArray(q.targetGames) ? [...q.targetGames] : null, done: Boolean(q.done) };
                    byId.set(q.id, copy);
                    order.push(copy);
                }
            };
            (localDQ.quests || []).forEach(addQuest);
            (remoteDQ.quests || []).forEach(addQuest);
            return {
                date: lDate,
                quests: order,
                bonusClaimed: Boolean(localDQ.bonusClaimed || remoteDQ.bonusClaimed)
            };
        }
        if (rDate && (!lDate || rDate > lDate)) {
            return normalizeDailyQuests(remoteDQ);
        }
        return normalizeDailyQuests(localDQ);
    }

    function mergeFarmNpcs(localRaw, remoteRaw, remoteNewer, nowDate) {
        const now = nowDate instanceof Date ? nowDate : new Date();
        const lNpcs = normalizeFarmNpcs(localRaw, null, false, now);
        const rNpcs = normalizeFarmNpcs(remoteRaw, null, false, now);
        const nowYearPrefix = `${now.getFullYear()}:`;
        const mergedSeen = dedupeStrings([...lNpcs.seenEvents, ...rNpcs.seenEvents]).slice(-30);
        const mergedHolidayClaimed = dedupeStrings([...lNpcs.holidayClaimed, ...rNpcs.holidayClaimed])
            .filter((k) => k.startsWith(nowYearPrefix))
            .slice(0, 6);
        const mergedHolidayGreeted = {};
        const allGreetKeys = new Set([...Object.keys(lNpcs.holidayGreeted), ...Object.keys(rNpcs.holidayGreeted)]);
        allGreetKeys.forEach((k) => {
            if (k.startsWith(nowYearPrefix)) {
                mergedHolidayGreeted[k] = unionStrings(lNpcs.holidayGreeted[k], rNpcs.holidayGreeted[k]);
            }
        });
        const mergedFriendship = {};
        const maxDate = (d1, d2) => {
            if (!d1) return d2 || null;
            if (!d2) return d1;
            return d2 > d1 ? d2 : d1;
        };
        NPC_HOST_IDS.forEach((hostId) => {
            const a = lNpcs.friendship[hostId] || createDefaultHostFriendship();
            const b = rNpcs.friendship[hostId] || createDefaultHostFriendship();
            const floorHeart = Math.max(a.floorHeart || 0, b.floorHeart || 0);
            const points = Math.max(NPC_HEART_THRESHOLDS[floorHeart] || 0, a.points || 0, b.points || 0);
            const weeklyCravingWeek = maxDate(a.weeklyCravingWeek, b.weeklyCravingWeek);
            let weeklyCravingDone = false;
            if (a.weeklyCravingWeek && b.weeklyCravingWeek && a.weeklyCravingWeek === b.weeklyCravingWeek) {
                weeklyCravingDone = Boolean(a.weeklyCravingDone || b.weeklyCravingDone);
            } else if (weeklyCravingWeek === b.weeklyCravingWeek) {
                weeklyCravingDone = Boolean(b.weeklyCravingDone);
            } else {
                weeklyCravingDone = Boolean(a.weeklyCravingDone);
            }
            const lastGiftDate = maxDate(a.lastGiftDate, b.lastGiftDate);
            const sameGiftDay = Boolean(a.lastGiftDate && b.lastGiftDate && a.lastGiftDate === b.lastGiftDate);
            mergedFriendship[hostId] = {
                points,
                floorHeart,
                lastVisitDate: maxDate(a.lastVisitDate, b.lastVisitDate),
                lastChatDate: maxDate(a.lastChatDate, b.lastChatDate),
                lastActionDate: maxDate(a.lastActionDate, b.lastActionDate),
                lastGiftDate,
                lastGiftItemId: lastGiftDate === b.lastGiftDate ? b.lastGiftItemId : a.lastGiftItemId,
                giftRepeatStreak: sameGiftDay
                    ? Math.max(a.giftRepeatStreak || 0, b.giftRepeatStreak || 0)
                    : (lastGiftDate === b.lastGiftDate ? (b.giftRepeatStreak || 0) : (a.giftRepeatStreak || 0)),
                weeklyCravingWeek,
                weeklyCravingDone,
                claimedHearts: Array.from(new Set([...(a.claimedHearts || []), ...(b.claimedHearts || [])])).sort((x, y) => x - y),
                discoveredPrefs: unionStrings(a.discoveredPrefs, b.discoveredPrefs)
            };
        });

        function pickSlot(lSlot, rSlot) {
            if (lSlot && !rSlot) return { ...lSlot };
            if (rSlot && !lSlot) return { ...rSlot };
            if (!lSlot && !rSlot) return null;
            const ld = lSlot.createdDate || '';
            const rd = rSlot.createdDate || '';
            if (rd > ld) return { ...rSlot };
            if (ld > rd) return { ...lSlot };
            return remoteNewer ? { ...rSlot } : { ...lSlot };
        }

        const mergedFriendLetter = pickSlot(lNpcs.mailbox.friendLetter, rNpcs.mailbox.friendLetter);
        let mergedHolidayCard = pickSlot(lNpcs.mailbox.holidayCard, rNpcs.mailbox.holidayCard);
        if (mergedHolidayCard && mergedHolidayClaimed.includes(`${mergedHolidayCard.year}:${mergedHolidayCard.holidayId}`)) {
            mergedHolidayCard = null;
        }
        const prefMb = remoteNewer ? rNpcs.mailbox : lNpcs.mailbox;

        return {
            lastVisitAt: maxIsoTimestamp(lNpcs.lastVisitAt, rNpcs.lastVisitAt) || null,
            baselineSeeded: Boolean(lNpcs.baselineSeeded || rNpcs.baselineSeeded),
            metHosts: unionStrings(lNpcs.metHosts, rNpcs.metHosts).slice(0, 5),
            seenEvents: mergedSeen,
            holidayClaimed: mergedHolidayClaimed,
            holidayGreeted: mergedHolidayGreeted,
            pendingHighlights: normalizePendingHighlights(
                [...lNpcs.pendingHighlights, ...rNpcs.pendingHighlights],
                new Set(mergedSeen),
                now.getTime()
            ),
            friendship: mergedFriendship,
            mailbox: {
                friendLetter: mergedFriendLetter,
                holidayCard: mergedHolidayCard,
                lastLetterCheckDate: maxDate(lNpcs.mailbox.lastLetterCheckDate, rNpcs.mailbox.lastLetterCheckDate),
                daysSinceLetter: Math.max(0, Number(prefMb.daysSinceLetter) || 0)
            }
        };
    }

    function mergeFarmStates(localFarm, remoteFarm, localProfileTs, remoteProfileTs, nowDate) {
        const lf = localFarm;
        const rf = remoteFarm;
        const lTs = parseTimestamp(lf.updatedAt) || localProfileTs;
        const rTs = parseTimestamp(rf.updatedAt) || remoteProfileTs;
        const remoteNewer = rTs > lTs;
        const pref = remoteNewer ? rf : lf;

        const plots = [];
        for (let i = 0; i < FARM_DEFAULTS.PLOT_COUNT; i++) {
            const lp = (lf.plots && lf.plots[i]) || {};
            const rp = (rf.plots && rf.plots[i]) || {};
            const pp = remoteNewer ? rp : lp;
            const unlocked = Boolean(lp.unlocked || rp.unlocked);
            plots.push({
                unlocked,
                soilTier: Math.max(Number(lp.soilTier) || 0, Number(rp.soilTier) || 0),
                soilState: normalizePlotSoilState(pp, unlocked, Boolean(pp && Object.keys(pp).length > 0)),
                cropId: pp.cropId || null,
                startedAt: Number(pp.startedAt) || 0,
                readyAt: Number(pp.readyAt) || 0,
                durationMs: Number(pp.durationMs) || 0,
                watered: Boolean(pp.watered),
                fertilized: Boolean(pp.fertilized),
                harvestsLeft: Number(pp.harvestsLeft) || 0,
                plotEvent: normalizePlotEvent(pp.plotEvent, pp.cropId || null)
            });
        }

        const todayKey = getLocalDateKey();
        const animals = {};
        FARM_DEFAULTS.ANIMAL_IDS.forEach((k) => {
            const la = (lf.animals && lf.animals[k]) || {};
            const ra = (rf.animals && rf.animals[k]) || {};
            const pa = remoteNewer ? ra : la;
            const unlocked = Boolean(la.unlocked || ra.unlocked);
            const rawCount = unlocked ? Math.max(0, Number(la.count) || 0, Number(ra.count) || 0) : 0;
            let list = [];
            if (unlocked && LIVESTOCK_DEFAULTS[k]) {
                const pList = Array.isArray(pa.list) ? pa.list : [];
                const oList = Array.isArray((remoteNewer ? la : ra).list) ? (remoteNewer ? la : ra).list : [];
                const mergedRaw = pList.length >= oList.length ? pList : oList;
                list = normalizeLivestockList(k, mergedRaw, Math.max(rawCount, mergedRaw.length), todayKey);
            }
            animals[k] = {
                unlocked,
                count: (unlocked && LIVESTOCK_DEFAULTS[k]) ? list.length : rawCount,
                startedAt: Number(pa.startedAt) || 0,
                readyAt: Number(pa.readyAt) || 0,
                durationMs: Number(pa.durationMs) || 0,
                fertilized: Boolean(pa.fertilized),
                readyCount: Number(pa.readyCount) || 0,
                list
            };
        });

        const workshops = {};
        FARM_DEFAULTS.WORKSHOP_IDS.forEach((k) => {
            const lw = (lf.workshops && lf.workshops[k]) || {};
            const rw = (rf.workshops && rf.workshops[k]) || {};
            const pw = remoteNewer ? rw : lw;
            workshops[k] = {
                unlocked: Boolean(lw.unlocked || rw.unlocked),
                slots: Math.max(FARM_DEFAULTS.BASE_WORKSHOP_SLOTS, Number(lw.slots) || FARM_DEFAULTS.BASE_WORKSHOP_SLOTS, Number(rw.slots) || FARM_DEFAULTS.BASE_WORKSHOP_SLOTS),
                queue: Array.isArray(pw.queue) ? pw.queue.map((q) => ({ ...q })) : [],
                readyTray: Array.isArray(pw.readyTray) ? pw.readyTray.map((t) => ({ ...t })) : [],
                fertilized: Boolean(pw.fertilized)
            };
        });

        const lDaily = lf.dailyCoinRuns || { date: '', count: 0 };
        const rDaily = rf.dailyCoinRuns || { date: '', count: 0 };
        let dailyCoinRuns;
        if (lDaily.date && rDaily.date && lDaily.date === rDaily.date) {
            dailyCoinRuns = { date: lDaily.date, count: Math.max(Number(lDaily.count) || 0, Number(rDaily.count) || 0) };
        } else if (rDaily.date && (!lDaily.date || rDaily.date > lDaily.date)) {
            dailyCoinRuns = { date: rDaily.date, count: Number(rDaily.count) || 0 };
        } else {
            dailyCoinRuns = { date: lDaily.date || getLocalDateKey(), count: Number(lDaily.count) || 0 };
        }

        const choreIdx = Array.from({ length: FARM_DEFAULTS.NEIGHBOR_CHORES_PER_DAY }, (_, i) => i);
        const emptyNeighborDone = () => Object.fromEntries(
            FARM_DEFAULTS.NEIGHBORS.map((n) => [n.id, Array(FARM_DEFAULTS.NEIGHBOR_CHORES_PER_DAY).fill(false)])
        );
        const lN = lf.neighbors || { date: '', done: emptyNeighborDone() };
        const rN = rf.neighbors || { date: '', done: emptyNeighborDone() };
        let neighbors;
        if (lN.date && rN.date && lN.date === rN.date) {
            neighbors = {
                date: lN.date,
                done: Object.fromEntries(FARM_DEFAULTS.NEIGHBORS.map((n) => [
                    n.id,
                    choreIdx.map((i) => Boolean((lN.done && lN.done[n.id] && lN.done[n.id][i]) || (rN.done && rN.done[n.id] && rN.done[n.id][i])))
                ]))
            };
        } else if (rN.date && (!lN.date || rN.date > lN.date)) {
            neighbors = {
                date: rN.date,
                done: Object.fromEntries(FARM_DEFAULTS.NEIGHBORS.map((n) => [
                    n.id,
                    choreIdx.map((i) => Boolean(rN.done && rN.done[n.id] && rN.done[n.id][i]))
                ]))
            };
        } else {
            neighbors = {
                date: lN.date || getLocalDateKey(),
                done: Object.fromEntries(FARM_DEFAULTS.NEIGHBORS.map((n) => [
                    n.id,
                    choreIdx.map((i) => Boolean(lN.done && lN.done[n.id] && lN.done[n.id][i]))
                ]))
            };
        }

        const unlockedThemes = unionStrings(lf.decor && lf.decor.unlockedThemes, rf.decor && rf.decor.unlockedThemes);
        const prefDecor = pref.decor || { theme: FARM_DEFAULTS.DEFAULT_THEME, slots: Array(FARM_DEFAULTS.DECOR_SLOTS).fill(null) };

        const mergedLevel = Math.max(Number(lf.level) || 1, Number(rf.level) || 1);
        const mergedHammock = Boolean((lf.tools && lf.tools.cozyHammock) || (rf.tools && rf.tools.cozyHammock));
        const mergedEnergy = normalizeFarmEnergy(pref.energy, mergedLevel, mergedHammock, getLocalDateKey());
        const mergedNpcs = mergeFarmNpcs(lf.npcs, rf.npcs, remoteNewer, nowDate);

        return {
            schemaVersion: FARM_DEFAULTS.SCHEMA_VERSION,
            updatedAt: maxIsoTimestamp(lf.updatedAt, rf.updatedAt),
            starterGranted: Boolean(lf.starterGranted || rf.starterGranted),
            coins: Number(pref.coins) || 0,
            xp: Math.max(Number(lf.xp) || 0, Number(rf.xp) || 0),
            level: mergedLevel,
            fertilizer: Number(pref.fertilizer) || 0,
            plots,
            animals,
            workshops,
            barn: normalizeFarmBarn(pref.barn),
            seeds: pref.seeds === undefined ? { [FARM_DEFAULTS.STARTER_SEED_CROP]: FARM_DEFAULTS.STARTER_OWNED_SEEDS_QTY } : normalizeFarmBarn(pref.seeds),
            orders: pref.orders ? JSON.parse(JSON.stringify(pref.orders)) : { slots: [], dailySpecialDate: getLocalDateKey(), dailySpecialDone: false },
            unlocks: {
                crops: unionStrings(lf.unlocks && lf.unlocks.crops, rf.unlocks && rf.unlocks.crops),
                decor: unionStrings(lf.unlocks && lf.unlocks.decor, rf.unlocks && rf.unlocks.decor)
            },
            tools: {
                sprinkler: Boolean((lf.tools && lf.tools.sprinkler) || (rf.tools && rf.tools.sprinkler)),
                harvester: Boolean((lf.tools && lf.tools.harvester) || (rf.tools && rf.tools.harvester)),
                ranchBell: Boolean((lf.tools && lf.tools.ranchBell) || (rf.tools && rf.tools.ranchBell)),
                cozyHammock: mergedHammock
            },
            energy: mergedEnergy,
            ranchShift: (() => {
                const ls = (lf.ranchShift && typeof lf.ranchShift === 'object') ? lf.ranchShift : {};
                const rs = (rf.ranchShift && typeof rf.ranchShift === 'object') ? rf.ranchShift : {};
                if (ls.date === todayKey && rs.date === todayKey) {
                    return { date: todayKey, active: Boolean(ls.active || rs.active) };
                }
                if (rs.date === todayKey) return { date: todayKey, active: Boolean(rs.active) };
                if (ls.date === todayKey) return { date: todayKey, active: Boolean(ls.active) };
                return { date: todayKey, active: false };
            })(),
            decor: {
                theme: unlockedThemes.includes(prefDecor.theme) ? prefDecor.theme : FARM_DEFAULTS.DEFAULT_THEME,
                unlockedThemes,
                slots: Array.isArray(prefDecor.slots) ? prefDecor.slots.slice(0, FARM_DEFAULTS.DECOR_SLOTS) : Array(FARM_DEFAULTS.DECOR_SLOTS).fill(null)
            },
            dailyCoinRuns,
            plotEvents: {
                lastRollAt: Math.max(
                    Number(lf.plotEvents && lf.plotEvents.lastRollAt) || 0,
                    Number(rf.plotEvents && rf.plotEvents.lastRollAt) || 0
                )
            },
            neighbors,
            npcs: mergedNpcs
        };
    }

    function mergeProfiles(localInput, remoteInput, nowDate) {
        const now = nowDate instanceof Date ? nowDate : new Date();
        const local = normalizeProfile(localInput, now);
        if (!remoteInput || typeof remoteInput !== 'object') return local;
        const remote = normalizeProfile(remoteInput, now);

        const localTs = parseTimestamp(local.updatedAt);
        const remoteTs = parseTimestamp(remote.updatedAt);
        const remoteIsNewer = remoteTs > localTs;

        // Mastery: highest tier per (gameId, grade)
        const mastery = {};
        const masteryGames = new Set([...Object.keys(local.mastery || {}), ...Object.keys(remote.mastery || {})]);
        masteryGames.forEach(g => {
            const lm = (local.mastery && local.mastery[g]) || {};
            const rm = (remote.mastery && remote.mastery[g]) || {};
            const grades = new Set([...Object.keys(lm), ...Object.keys(rm)]);
            mastery[g] = {};
            grades.forEach(gr => {
                const lr = lm[gr];
                const rr = rm[gr];
                const lo = MASTERY_ORDER[lr] || 0;
                const ro = MASTERY_ORDER[rr] || 0;
                if (lo > 0 || ro > 0) {
                    mastery[g][gr] = ro > lo ? rr : lr;
                }
            });
        });

        // Games: max per metric
        const games = {};
        const gameKeys = new Set([...Object.keys(local.games || {}), ...Object.keys(remote.games || {})]);
        gameKeys.forEach(g => {
            const lg = (local.games && local.games[g]) || {};
            const rg = (remote.games && remote.games[g]) || {};
            games[g] = {
                plays: Math.max(Number(lg.plays) || 0, Number(rg.plays) || 0),
                validPlays: Math.max(getValidPlays(lg), getValidPlays(rg)),
                bestScore: Math.max(Number(lg.bestScore) || 0, Number(rg.bestScore) || 0),
                bestWpm: Math.max(Number(lg.bestWpm) || 0, Number(rg.bestWpm) || 0),
                bestAcc: Math.max(Number(lg.bestAcc) || 0, Number(rg.bestAcc) || 0)
            };
        });

        // GameData: merge per gameId, preferring newer snapshot on conflicts
        const gameData = {};
        const dataKeys = new Set([...Object.keys(local.gameData || {}), ...Object.keys(remote.gameData || {})]);
        dataKeys.forEach(g => {
            const ld = local.gameData && local.gameData[g];
            const rd = remote.gameData && remote.gameData[g];
            if (ld && rd && typeof ld === 'object' && typeof rd === 'object' && !Array.isArray(ld) && !Array.isArray(rd)) {
                gameData[g] = remoteIsNewer ? { ...ld, ...rd } : { ...rd, ...ld };
            } else {
                gameData[g] = remoteIsNewer ? (rd !== undefined ? rd : ld) : (ld !== undefined ? ld : rd);
            }
        });

        // Cleared missed timestamps: latest timestamp per key
        const clearedMissed = { ...(local.clearedMissed || {}) };
        Object.keys(remote.clearedMissed || {}).forEach(k => {
            clearedMissed[k] = maxIsoTimestamp(clearedMissed[k], remote.clearedMissed[k]);
        });

        // MissedLog: union by game::key, max count, newer lastSeen, omit if explicitly cleared more recently
        const missedMap = new Map();
        const ingestMissed = (list) => {
            (Array.isArray(list) ? list : []).forEach(entry => {
                if (!entry || !entry.item || !entry.game) return;
                const normKey = String(entry.key || String(entry.item).split(' — ')[0] || '').trim();
                if (!normKey) return;
                const mapKey = `${entry.game}::${normKey.toLowerCase()}`;
                const prev = missedMap.get(mapKey);
                if (!prev) {
                    missedMap.set(mapKey, { ...entry, key: normKey, count: Math.max(1, Number(entry.count) || 1) });
                } else {
                    const newerLastSeen = maxIsoTimestamp(prev.lastSeen, entry.lastSeen);
                    const nextItem = (String(entry.item).includes(' — ') && !String(prev.item).includes(' — ')) ? entry.item : prev.item;
                    missedMap.set(mapKey, {
                        ...prev,
                        item: nextItem,
                        answer: prev.answer || entry.answer || '',
                        count: Math.max(prev.count, Math.max(1, Number(entry.count) || 1)),
                        lastSeen: newerLastSeen
                    });
                }
            });
        };
        ingestMissed(local.missedLog);
        ingestMissed(remote.missedLog);

        const missedLog = Array.from(missedMap.entries())
            .filter(([mapKey, entry]) => {
                const clearedAt = clearedMissed[mapKey];
                if (!clearedAt) return true;
                return parseTimestamp(entry.lastSeen) > parseTimestamp(clearedAt);
            })
            .map(([, entry]) => entry)
            .sort((a, b) => b.count - a.count)
            .slice(0, 50);

        // SkillStats: merge per skillId (dedupe history, sort asc, trim newest 20, max lifetime counters, latest timestamp)
        const skillStats = {};
        const skillKeys = new Set([...Object.keys(local.skillStats || {}), ...Object.keys(remote.skillStats || {})]);
        skillKeys.forEach(skillId => {
            const ls = (local.skillStats && local.skillStats[skillId]) || null;
            const rs = (remote.skillStats && remote.skillStats[skillId]) || null;
            const snapMap = new Map();
            const ingestSnaps = (list) => {
                (Array.isArray(list) ? list : []).forEach(raw => {
                    const snap = normalizeSkillSnapshot(raw);
                    if (!snap) return;
                    const key = skillSnapshotKey(snap);
                    if (!snapMap.has(key)) snapMap.set(key, snap);
                });
            };
            ingestSnaps(ls && ls.history);
            ingestSnaps(rs && rs.history);
            const total = Math.max(Number(ls && ls.total) || 0, Number(rs && rs.total) || 0);
            const correct = Math.min(total, Math.max(Number(ls && ls.correct) || 0, Number(rs && rs.correct) || 0));
            const sessions = Math.max(Number(ls && ls.sessions) || 0, Number(rs && rs.sessions) || 0);
            const lastPlayedAt = maxIsoTimestamp(ls && ls.lastPlayedAt, rs && rs.lastPlayedAt) || '';
            const lFlags = normalizeFastTrackMap(ls && ls.fastTrackActiveByGrade);
            const rFlags = normalizeFastTrackMap(rs && rs.fastTrackActiveByGrade);
            const mergedFlags = remoteIsNewer ? { ...lFlags, ...rFlags } : { ...rFlags, ...lFlags };
            skillStats[skillId] = {
                correct,
                total,
                sessions,
                lastPlayedAt,
                history: sortAndTrimSkillHistory(Array.from(snapMap.values())),
                fastTrackActiveByGrade: mergedFlags
            };
        });

        const standardStats = {};
        const standardKeys = new Set([...Object.keys(local.standardStats || {}), ...Object.keys(remote.standardStats || {})]);
        standardKeys.forEach((code) => {
            const ls = (local.standardStats && local.standardStats[code]) || null;
            const rs = (remote.standardStats && remote.standardStats[code]) || null;
            const attempts = Math.max(Number(ls && ls.attempts) || 0, Number(rs && rs.attempts) || 0);
            const correct = Math.min(attempts, Math.max(Number(ls && ls.correct) || 0, Number(rs && rs.correct) || 0));
            const lastSeen = maxIsoTimestamp(ls && ls.lastSeen, rs && rs.lastSeen) || '';
            standardStats[code] = { attempts, correct, lastSeen };
        });

        // MasterySchedule: union keys, prefer newer lastReviewedAt (tie-break on higher attempts), enforce 500 cap
        const masteryScheduleRaw = {};
        const scheduleKeys = new Set([
            ...Object.keys(local.masterySchedule || {}),
            ...Object.keys(remote.masterySchedule || {})
        ]);
        scheduleKeys.forEach((k) => {
            const le = (local.masterySchedule && local.masterySchedule[k]) || null;
            const re = (remote.masterySchedule && remote.masterySchedule[k]) || null;
            if (le && !re) {
                masteryScheduleRaw[k] = { ...le };
            } else if (re && !le) {
                masteryScheduleRaw[k] = { ...re };
            } else if (le && re) {
                const lts = parseTimestamp(le.lastReviewedAt);
                const rts = parseTimestamp(re.lastReviewedAt);
                if (rts > lts) {
                    masteryScheduleRaw[k] = { ...re };
                } else if (lts > rts) {
                    masteryScheduleRaw[k] = { ...le };
                } else {
                    const lAttempts = (Number(le.correctCount) || 0) + (Number(le.missCount) || 0);
                    const rAttempts = (Number(re.correctCount) || 0) + (Number(re.missCount) || 0);
                    masteryScheduleRaw[k] = rAttempts > lAttempts ? { ...re } : { ...le };
                }
            }
        });
        const masterySchedule = enforceMasteryScheduleCap(masteryScheduleRaw);

        const lastPlayDate = maxString(local.streak.lastPlayDate, remote.streak.lastPlayDate);
        const graceWeek = maxString(local.streak.graceWeek, remote.streak.graceWeek);

        const newerClassCode = remoteIsNewer ? (remote.classCode || local.classCode) : (local.classCode || remote.classCode);

        const mergedStickers = unionStrings(local.stickers, remote.stickers);
        const mergedUnlockedThemes = unionStrings(
            local.stickerBoard && local.stickerBoard.unlockedThemes,
            remote.stickerBoard && remote.stickerBoard.unlockedThemes
        );
        const preferredBoard = remoteIsNewer ? remote.stickerBoard : local.stickerBoard;
        const mergedStickerBoard = normalizeStickerBoard({
            theme: preferredBoard && preferredBoard.theme,
            unlockedThemes: mergedUnlockedThemes,
            slots: preferredBoard && preferredBoard.slots
        }, mergedStickers);

        return normalizeProfile({
            profileId: local.profileId || remote.profileId,
            classCode: newerClassCode,
            updatedAt: maxIsoTimestamp(local.updatedAt, remote.updatedAt),
            stars: Math.max(Number(local.stars) || 0, Number(remote.stars) || 0),
            badges: unionStrings(local.badges, remote.badges),
            unlocks: unionStrings(local.unlocks, remote.unlocks),
            stickers: mergedStickers,
            stickerBoard: mergedStickerBoard,
            entitlements: unionStrings(local.entitlements, remote.entitlements),
            equipped: remoteIsNewer ? { ...DEFAULT_EQUIPPED, ...remote.equipped } : { ...DEFAULT_EQUIPPED, ...local.equipped },
            settings: normalizeSettings(remoteIsNewer ? { ...local.settings, ...remote.settings } : { ...remote.settings, ...local.settings }),
            streak: {
                count: Math.max(Number(local.streak.count) || 0, Number(remote.streak.count) || 0),
                lastPlayDate,
                graceWeek,
                milestonesClaimed: normalizeMilestonesClaimed([
                    ...(local.streak.milestonesClaimed || []),
                    ...(remote.streak.milestonesClaimed || [])
                ])
            },
            sessions: {
                count: Math.max(Number(local.sessions.count) || 0, Number(remote.sessions.count) || 0),
                lastPlayedAt: maxIsoTimestamp(local.sessions.lastPlayedAt, remote.sessions.lastPlayedAt)
            },
            questsCompleted: Math.max(Number(local.questsCompleted) || 0, Number(remote.questsCompleted) || 0),
            dailyQuests: mergeDailyQuests(local.dailyQuests, remote.dailyQuests),
            farm: mergeFarmStates(local.farm, remote.farm, localTs, remoteTs, now),
            games,
            gameData,
            mastery,
            masterySchedule,
            skillStats,
            standardStats,
            missedLog,
            clearedMissed
        });
    }

    function syncProfile(userName = null) {
        const store = loadStore();
        const targetUser = (userName && store.users[userName]) ? userName : store.activeUser;
        const localProfile = normalizeProfile(store.users[targetUser]);

        if (isFileProtocol()) {
            return Promise.resolve({ ok: true, skipped: true, reason: 'file-protocol', profile: localProfile });
        }
        if (activeStorageAdapter === LocalOnlyAdapter) {
            return Promise.resolve({ ok: true, skipped: true, reason: 'local-only', profile: localProfile });
        }

        return Promise.resolve()
            .then(() => activeStorageAdapter.pull(localProfile.profileId))
            .then((remote) => {
                const latestStore = loadStore();
                const currentLocal = normalizeProfile(latestStore.users[targetUser] || localProfile);
                const hasRemote = Boolean(remote && typeof remote === 'object');
                const merged = hasRemote ? mergeProfiles(currentLocal, remote) : currentLocal;
                latestStore.users[targetUser] = merged;
                saveStore(latestStore);
                return Promise.resolve(activeStorageAdapter.push(merged.profileId, cloneSnapshot(merged)))
                    .then((pushResult) => ({
                        ok: true,
                        skipped: false,
                        merged: hasRemote,
                        profile: merged,
                        pushResult
                    }));
            })
            .catch((err) => ({
                ok: false,
                error: err && err.message ? err.message : String(err),
                profile: localProfile
            }));
    }

    function hasEntitlement(featureKey, profileInput = null) {
        const key = String(featureKey || '').trim();
        if (!key) return false;
        if (CORE_FREE_FEATURES.has(key) || key.startsWith('core_')) return true;
        const profile = (profileInput && typeof profileInput === 'object') ? normalizeProfile(profileInput) : loadProfile();
        if (Array.isArray(profile.entitlements) && (profile.entitlements.includes(key) || profile.entitlements.includes('*'))) {
            return true;
        }
        if (activeStorageAdapter && typeof activeStorageAdapter.hasEntitlement === 'function') {
            try {
                if (activeStorageAdapter.hasEntitlement(key, profile)) return true;
            } catch {}
        }
        return false;
    }

    function loadCloudTokens() {
        try {
            const raw = global.localStorage.getItem(CLOUD_TOKENS_KEY);
            if (!raw) return {};
            const parsed = JSON.parse(raw);
            return (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) ? parsed : {};
        } catch {
            return {};
        }
    }

    function saveCloudTokens(tokens) {
        try {
            global.localStorage.setItem(CLOUD_TOKENS_KEY, JSON.stringify(tokens || {}));
        } catch {
            // Ignore quota / private mode errors
        }
    }

    function getCloudLink(userName = null) {
        const store = loadStore();
        const targetUser = (userName && store.users[userName]) ? userName : store.activeUser;
        const profile = normalizeProfile(store.users[targetUser]);
        const tokens = loadCloudTokens();
        const studentToken = typeof tokens[profile.profileId] === 'string' && tokens[profile.profileId].length > 0
            ? tokens[profile.profileId]
            : null;
        return {
            profileId: profile.profileId,
            classCode: profile.classCode || null,
            studentToken,
            linked: Boolean(profile.classCode && studentToken)
        };
    }

    function setCloudLink({ classCode, studentToken, entitlements } = {}, userName = null) {
        const store = loadStore();
        const targetUser = (userName && store.users[userName]) ? userName : store.activeUser;
        const profile = normalizeProfile(store.users[targetUser]);
        const normalizedCode = normalizeClassCode(classCode);
        if (normalizedCode) profile.classCode = normalizedCode;
        if (Array.isArray(entitlements)) {
            profile.entitlements = normalizeEntitlements(entitlements);
        }
        profile.updatedAt = new Date().toISOString();
        store.users[targetUser] = profile;
        saveStore(store);

        if (typeof studentToken === 'string' && studentToken.trim().length > 0) {
            const tokens = loadCloudTokens();
            tokens[profile.profileId] = studentToken.trim();
            saveCloudTokens(tokens);
        }
        return getCloudLink(targetUser);
    }

    function clearCloudLink(userName = null) {
        const store = loadStore();
        const targetUser = (userName && store.users[userName]) ? userName : store.activeUser;
        const profile = normalizeProfile(store.users[targetUser]);
        const tokens = loadCloudTokens();
        if (Object.prototype.hasOwnProperty.call(tokens, profile.profileId)) {
            delete tokens[profile.profileId];
            saveCloudTokens(tokens);
        }
        profile.classCode = null;
        profile.entitlements = [];
        profile.updatedAt = new Date().toISOString();
        store.users[targetUser] = profile;
        saveStore(store);
        return getCloudLink(targetUser);
    }

    function getStudentTokenByProfileId(profileId) {
        if (!profileId) return null;
        const tokens = loadCloudTokens();
        return typeof tokens[profileId] === 'string' && tokens[profileId].length > 0
            ? tokens[profileId]
            : null;
    }

    function resetProfile() {
        const fresh = createDefaultProfile();
        saveProfile(fresh);
        return fresh;
    }

    // ---- Local Parent PIN (salted SHA-256, file:// safe, device-local) ----
    const PARENT_PIN_RE = /^\d{4,6}$/;
    const PARENT_PIN_MAX_ATTEMPTS = 5;
    const PARENT_PIN_LOCKOUT_MS = 60000;

    function sha256FallbackHex(message) {
        const str = unescape(encodeURIComponent(String(message ?? '')));
        const K = [
            0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
            0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
            0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
            0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
            0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
            0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
            0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
            0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
        ];
        const H = [
            0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
            0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
        ];
        const bytes = [];
        for (let i = 0; i < str.length; i++) bytes.push(str.charCodeAt(i));
        const bitLen = bytes.length * 8;
        bytes.push(0x80);
        while ((bytes.length % 64) !== 56) bytes.push(0);
        const hi = Math.floor(bitLen / 0x100000000);
        const lo = bitLen >>> 0;
        bytes.push((hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255);
        bytes.push((lo >>> 24) & 255, (lo >>> 16) & 255, (lo >>> 8) & 255, lo & 255);

        const w = new Array(64);
        const rotr = (n, x) => (x >>> n) | (x << (32 - n));
        for (let i = 0; i < bytes.length; i += 64) {
            for (let t = 0; t < 16; t++) {
                w[t] = ((bytes[i + t * 4] << 24) | (bytes[i + t * 4 + 1] << 16) | (bytes[i + t * 4 + 2] << 8) | bytes[i + t * 4 + 3]) >>> 0;
            }
            for (let t = 16; t < 64; t++) {
                const s0 = rotr(7, w[t - 15]) ^ rotr(18, w[t - 15]) ^ (w[t - 15] >>> 3);
                const s1 = rotr(17, w[t - 2]) ^ rotr(19, w[t - 2]) ^ (w[t - 2] >>> 10);
                w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0;
            }
            let [a, b, c, d, e, f, g, h] = H;
            for (let t = 0; t < 64; t++) {
                const S1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e);
                const ch = (e & f) ^ ((~e) & g);
                const temp1 = (h + S1 + ch + K[t] + w[t]) >>> 0;
                const S0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a);
                const maj = (a & b) ^ (a & c) ^ (b & c);
                const temp2 = (S0 + maj) >>> 0;
                h = g; g = f; f = e; e = (d + temp1) >>> 0;
                d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
            }
            H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
            H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
        }
        return H.map((v) => v.toString(16).padStart(8, '0')).join('');
    }

    async function sha256LocalHex(message) {
        try {
            if (global.crypto && global.crypto.subtle && typeof global.TextEncoder === 'function') {
                const data = new global.TextEncoder().encode(String(message ?? ''));
                const buf = await global.crypto.subtle.digest('SHA-256', data);
                const bytes = new Uint8Array(buf);
                let out = '';
                for (let i = 0; i < bytes.length; i++) out += bytes[i].toString(16).padStart(2, '0');
                return out;
            }
        } catch {
            // Fall through to pure-JS SHA-256 for non-secure / file:// contexts
        }
        return sha256FallbackHex(message);
    }

    function randomSaltHex(byteLength = 16) {
        const bytes = new Uint8Array(byteLength);
        if (global.crypto && typeof global.crypto.getRandomValues === 'function') {
            global.crypto.getRandomValues(bytes);
        } else {
            for (let i = 0; i < byteLength; i++) bytes[i] = Math.floor(Math.random() * 256);
        }
        let out = '';
        for (let i = 0; i < bytes.length; i++) out += bytes[i].toString(16).padStart(2, '0');
        return out;
    }

    function constantTimeEqualHex(a, b) {
        const sa = String(a || '');
        const sb = String(b || '');
        const len = Math.max(sa.length, sb.length);
        let diff = sa.length ^ sb.length;
        for (let i = 0; i < len; i++) {
            diff |= (i < sa.length ? sa.charCodeAt(i) : 0) ^ (i < sb.length ? sb.charCodeAt(i) : 0);
        }
        return diff === 0;
    }

    function loadParentPinRecord() {
        try {
            const raw = global.localStorage.getItem(PARENT_PIN_KEY);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            if (!parsed || typeof parsed !== 'object' || !parsed.saltHex || !parsed.hashHex) return null;
            return {
                saltHex: String(parsed.saltHex),
                hashHex: String(parsed.hashHex),
                failedAttempts: Math.max(0, Number(parsed.failedAttempts) || 0),
                lockedUntilMs: Math.max(0, Number(parsed.lockedUntilMs) || 0)
            };
        } catch {
            return null;
        }
    }

    function saveParentPinRecord(record) {
        try {
            global.localStorage.setItem(PARENT_PIN_KEY, JSON.stringify(record));
        } catch {
            // Ignore storage quota errors
        }
    }

    function hasParentPin() {
        return Boolean(loadParentPinRecord());
    }

    function getParentPinStatus(nowMs = Date.now()) {
        const rec = loadParentPinRecord();
        if (!rec) {
            return { enabled: false, failedAttempts: 0, lockedUntilMs: 0, remainingLockSeconds: 0 };
        }
        const remainingMs = Math.max(0, rec.lockedUntilMs - nowMs);
        return {
            enabled: true,
            failedAttempts: rec.failedAttempts,
            lockedUntilMs: rec.lockedUntilMs,
            remainingLockSeconds: remainingMs > 0 ? Math.ceil(remainingMs / 1000) : 0
        };
    }

    async function setParentPin(pin) {
        const clean = String(pin || '').trim();
        if (!PARENT_PIN_RE.test(clean)) {
            return { ok: false, error: 'PIN must be 4 to 6 digits.' };
        }
        const saltHex = randomSaltHex(16);
        const hashHex = await sha256LocalHex(`${saltHex}:${clean}`);
        saveParentPinRecord({ saltHex, hashHex, failedAttempts: 0, lockedUntilMs: 0 });
        return { ok: true };
    }

    async function verifyParentPin(pin, nowMs = Date.now()) {
        const rec = loadParentPinRecord();
        if (!rec) return { ok: true, unlocked: true };
        if (rec.lockedUntilMs > nowMs) {
            const remainingLockSeconds = Math.ceil((rec.lockedUntilMs - nowMs) / 1000);
            return {
                ok: false,
                locked: true,
                remainingLockSeconds,
                failedAttempts: rec.failedAttempts,
                error: `Too many failed attempts. Try again in ${remainingLockSeconds}s.`
            };
        }

        const clean = String(pin || '').trim();
        const candidateHash = await sha256LocalHex(`${rec.saltHex}:${clean}`);
        if (constantTimeEqualHex(rec.hashHex, candidateHash)) {
            saveParentPinRecord({ ...rec, failedAttempts: 0, lockedUntilMs: 0 });
            return { ok: true, unlocked: true };
        }

        const nextAttempts = rec.failedAttempts + 1;
        const locked = nextAttempts >= PARENT_PIN_MAX_ATTEMPTS;
        const lockedUntilMs = locked ? nowMs + PARENT_PIN_LOCKOUT_MS : 0;
        saveParentPinRecord({
            ...rec,
            failedAttempts: locked ? 0 : nextAttempts,
            lockedUntilMs
        });
        return {
            ok: false,
            locked,
            remainingLockSeconds: locked ? Math.ceil(PARENT_PIN_LOCKOUT_MS / 1000) : 0,
            failedAttempts: nextAttempts,
            error: locked
                ? '5 failed attempts. Locked for 60 seconds.'
                : `Incorrect PIN (${nextAttempts}/${PARENT_PIN_MAX_ATTEMPTS}).`
        };
    }

    function clearParentPin() {
        try {
            global.localStorage.removeItem(PARENT_PIN_KEY);
        } catch {
            // Ignore storage errors
        }
        return { ok: true };
    }

    function escapeCsvCell(value) {
        const str = String(value == null ? '' : value);
        if (/[",\r\n]/.test(str)) {
            return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
    }

    function buildCsv(rows) {
        if (!Array.isArray(rows) || rows.length === 0) return '';
        return rows.map((row) => (Array.isArray(row) ? row : [row]).map(escapeCsvCell).join(',')).join('\r\n') + '\r\n';
    }

    function downloadCsvFile(csvText, filename = 'brainspark-report.csv') {
        const doc = global.document;
        const UrlApi = global.URL;
        const BlobCtor = global.Blob;
        if (!doc || typeof doc.createElement !== 'function' || !doc.body || !UrlApi || typeof UrlApi.createObjectURL !== 'function' || typeof BlobCtor !== 'function') {
            return false;
        }
        const blob = new BlobCtor([String(csvText == null ? '' : csvText)], { type: 'text/csv;charset=utf-8' });
        const url = UrlApi.createObjectURL(blob);
        const a = doc.createElement('a');
        a.href = url;
        a.download = String(filename || 'brainspark-report.csv');
        doc.body.appendChild(a);
        a.click();
        if (typeof a.remove === 'function') a.remove();
        else if (a.parentNode) a.parentNode.removeChild(a);
        if (typeof UrlApi.revokeObjectURL === 'function' && typeof global.setTimeout === 'function') {
            global.setTimeout(() => UrlApi.revokeObjectURL(url), 1000);
        }
        return true;
    }

    function exportProfileCSV(profileInput = null) {
        const profile = (profileInput && typeof profileInput === 'object') ? normalizeProfile(profileInput) : loadProfile();
        const rows = [
            ['section', 'key', 'metric_1', 'metric_2', 'metric_3', 'detail']
        ];

        const skillStats = (profile.skillStats && typeof profile.skillStats === 'object') ? profile.skillStats : {};
        Object.keys(skillStats).sort().forEach((skillId) => {
            const st = skillStats[skillId] || {};
            const total = Number(st.total != null ? st.total : st.attempted) || 0;
            const correct = Number(st.correct) || 0;
            const acc = total > 0 ? `${Math.round((correct / total) * 100)}%` : '0%';
            rows.push(['skillStats', skillId, correct, total, acc, st.lastPlayedAt || '']);
        });

        const games = (profile.games && typeof profile.games === 'object') ? profile.games : {};
        Object.keys(games).sort().forEach((gameId) => {
            const st = games[gameId] || {};
            rows.push([
                'games',
                gameId,
                Number(st.sessions) || 0,
                Number(st.bestScore) || 0,
                Number(st.bestAcc != null ? st.bestAcc : st.bestAccuracy) || 0,
                st.lastPlayed || ''
            ]);
        });

        const missed = Array.isArray(profile.missedLog) ? profile.missedLog : [];
        missed.forEach((item) => {
            if (!item || typeof item !== 'object') return;
            rows.push([
                'missedLog',
                item.game || item.gameId || '',
                item.grade || '',
                item.skillId || '',
                item.expectedAnswer || item.answer || item.count || '',
                item.item || item.prompt || item.question || item.word || ''
            ]);
        });

        return buildCsv(rows);
    }

    global.ArcadeProfile = {
        BADGE_CATALOG,
        SHOP_ITEMS,
        STICKER_CATALOG,
        BOARD_THEMES,
        STICKER_BOARD_SLOTS,
        STREAK_MILESTONES,
        SMART_REVIEW_GAMES,
        EXPLORER_RANKS,
        LEITNER_INTERVAL_DAYS,
        MASTERY_SCHEDULE_LIMIT,
        PAID_FEATURE_KEYS,
        FARM_DEFAULTS,
        ORDER_CUSTOMER_IDS,
        resolveOrderCustomerId,
        LocalOnlyAdapter,
        loadProfile,
        saveProfile,
        getActiveUser,
        listUsers,
        switchUser,
        exportProfileJSON,
        importProfileJSON,
        escapeCsvCell,
        buildCsv,
        downloadCsvFile,
        exportProfileCSV,
        hasParentPin,
        getParentPinStatus,
        setParentPin,
        verifyParentPin,
        clearParentPin,
        getCloudLink,
        setCloudLink,
        clearCloudLink,
        getStudentTokenByProfileId,
        setStorageAdapter,
        getStorageAdapter,
        syncProfile,
        mergeProfiles,
        hasEntitlement,
        recordSession,
        getFarmState,
        saveFarmState,
        spendStarsForFarm,
        createDefaultFarm,
        computeFarmReadySummary,
        getFarmReadySummary,
        getFarmHudSummary,
        getDailyQuests,
        getStreakGraceStatus,
        getLocalDateKey,
        getISOWeekKey,
        getMissedItems,
        clearMissedItem,
        getSmartReviewTarget,
        getGameData,
        setGameData,
        awardStars,
        unlockBadge,
        purchaseItem,
        equipItem,
        getEquippedAvatar,
        purchaseSticker,
        purchaseBoardTheme,
        setStickerBoardTheme,
        placeStickerOnBoard,
        removeStickerFromBoard,
        getGradeParam,
        getPracticeParam,
        computeMasteryStars,
        computeMasteryRank,
        computeExplorerRank,
        getMasteryRanks,
        getSkillPerformance,
        getAllSkillPerformance,
        getStandardStats,
        getDueScheduleItems,
        getMasterySchedule,
        getSkillWeights,
        pickWeightedSkill,
        isFastTrackActive,
        getGraphicsMode,
        setGraphicsMode,
        resetProfile
    };

    const RESERVED_DB_KEYS = new Set(['ensureBank', 'setBankLoader', 'getBankLoader', 'templateUtils']);
    let customBankLoader = null;

    global.ArcadeDB = global.ArcadeDB || {};
    if (!global.ArcadeDB.templateUtils) {
        const createSeededRng = function createSeededRng(seed) {
            let s = (Number(seed) >>> 0) || 1;
            return function nextRand() {
                s = (s + 0x6D2B79F5) >>> 0;
                let t = Math.imul(s ^ (s >>> 15), 1 | s);
                t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
                return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
            };
        };
        const pickOne = function pickOne(arr, rng) {
            return arr[Math.floor(rng() * arr.length) % arr.length];
        };
        const shuffleCopy = function shuffleCopy(arr, rng) {
            const copy = arr.slice();
            for (let i = copy.length - 1; i > 0; i--) {
                const j = Math.floor(rng() * (i + 1));
                const tmp = copy[i];
                copy[i] = copy[j];
                copy[j] = tmp;
            }
            return copy;
        };
        const expandTemplates = function expandTemplates(templates, grade, count = 10, seed = 101, gradeSalt = 97) {
            const g = Number(grade);
            const matching = (Array.isArray(templates) ? templates : []).filter((t) => t && t.grade === g);
            if (matching.length === 0) return [];
            const rng = createSeededRng(seed + g * gradeSalt);
            const out = [];
            const seen = new Set();
            let guard = 0;
            while (out.length < count && guard < count * 12) {
                const tpl = matching[guard % matching.length];
                const item = tpl.expand(rng);
                guard++;
                if (item && !seen.has(item.prompt)) {
                    seen.add(item.prompt);
                    out.push(item);
                }
            }
            return out;
        };
        global.ArcadeDB.templateUtils = Object.freeze({
            createSeededRng,
            pickOne,
            shuffleCopy,
            expandTemplates
        });
    }
    if (typeof global.ArcadeDB.setBankLoader !== 'function') {
        global.ArcadeDB.setBankLoader = function setBankLoader(fn) {
            if (fn === null || fn === undefined) {
                customBankLoader = null;
                return null;
            }
            if (typeof fn !== 'function') {
                throw new TypeError('ArcadeDB.setBankLoader: loader must be a function or null');
            }
            customBankLoader = fn;
            return customBankLoader;
        };
    }
    if (typeof global.ArcadeDB.getBankLoader !== 'function') {
        global.ArcadeDB.getBankLoader = function getBankLoader() {
            return customBankLoader;
        };
    }
    if (typeof global.ArcadeDB.ensureBank !== 'function') {
        global.ArcadeDB.ensureBank = function ensureBank(bankName, options = {}) {
            const name = typeof bankName === 'string' ? bankName.trim() : '';
            if (!name || RESERVED_DB_KEYS.has(name)) {
                return Promise.reject(new Error(`ArcadeDB.ensureBank: invalid bank name "${bankName}"`));
            }
            const db = global.ArcadeDB || {};
            const forceReload = Boolean(options && options.force);
            if (!forceReload && Object.prototype.hasOwnProperty.call(db, name) && db[name] !== undefined && db[name] !== null) {
                return Promise.resolve(db[name]);
            }
            if (typeof customBankLoader !== 'function') {
                return Promise.reject(new Error(`ArcadeDB.ensureBank: curriculum bank "${name}" is not loaded and no remote bank loader is configured`));
            }
            return Promise.resolve()
                .then(() => customBankLoader(name, options))
                .then((loaded) => {
                    if (loaded === undefined || loaded === null) {
                        throw new Error(`ArcadeDB.ensureBank: bank loader returned empty result for "${name}"`);
                    }
                    db[name] = loaded;
                    return loaded;
                });
        };
    }
})(typeof window !== 'undefined' ? window : globalThis);

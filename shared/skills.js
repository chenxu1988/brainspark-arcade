(function (global) {
    'use strict';

    function freezeSkill(entry) {
        return Object.freeze({
            id: entry.id,
            label: entry.label,
            subject: entry.subject,
            games: Object.freeze(entry.games.slice()),
            standards: Object.freeze(Array.isArray(entry.standards) ? entry.standards.slice() : [])
        });
    }

    const SKILLS = Object.freeze([
        // Math (11)
        freezeSkill({ id: 'math_add_sub', label: 'Addition & Subtraction', subject: 'Math', games: ['astro_math', 'spark_dash'], standards: ['3.NBT.2', '4.NBT.4'] }),
        freezeSkill({ id: 'math_multiplication', label: 'Multiplication', subject: 'Math', games: ['astro_math', 'math_tanks', 'spark_dash'], standards: ['3.OA.1', '3.OA.4', '3.OA.5', '3.OA.7', '4.OA.1', '4.OA.4', '4.NBT.5', '5.NBT.5'] }),
        freezeSkill({ id: 'math_division', label: 'Division', subject: 'Math', games: ['astro_math', 'spark_dash'], standards: ['3.OA.2', '4.NBT.6', '5.NBT.6'] }),
        freezeSkill({ id: 'math_order_of_ops', label: 'Order of Operations', subject: 'Math', games: ['astro_math', 'math_tanks', 'spark_dash'], standards: ['5.OA.1', '5.OA.2'] }),
        freezeSkill({ id: 'math_fractions', label: 'Fractions', subject: 'Math', games: ['fraction_dash', 'spark_dash'], standards: ['3.NF.1', '3.NF.2', '3.NF.3', '4.NF.1', '4.NF.2', '5.NF.1', '5.NF.2', '5.NF.3'] }),
        freezeSkill({ id: 'math_place_value', label: 'Place Value & Decimals', subject: 'Math', games: ['star_market', 'math_tanks', 'spark_dash'], standards: ['3.NBT.1', '4.NBT.1', '4.NBT.2', '4.NBT.3', '4.NF.6', '4.NF.7', '5.NBT.1', '5.NBT.2', '5.NBT.3', '5.NBT.4', '5.NBT.7'] }),
        freezeSkill({ id: 'math_word_problems', label: 'Word Problems', subject: 'Math', games: ['star_market'], standards: ['3.OA.3', '3.OA.8', '4.OA.3'] }),
        freezeSkill({ id: 'math_time_money', label: 'Time & Money', subject: 'Math', games: ['life_math'], standards: ['3.MD.1', '4.MD.2'] }),
        freezeSkill({ id: 'math_area_perimeter', label: 'Area & Perimeter', subject: 'Math', games: ['life_math', 'math_tanks', 'spark_dash'], standards: ['3.MD.5', '3.MD.7', '3.MD.8', '4.MD.3', '5.MD.3', '5.MD.5'] }),
        freezeSkill({ id: 'math_logic_patterns', label: 'Logic & Patterns', subject: 'Math', games: ['logic_patterns', 'math_tanks', 'spark_dash'], standards: ['3.OA.9', '4.OA.5', '5.OA.3', '5.G.1'] }),
        freezeSkill({ id: 'math_geometry', label: 'Geometry & Angles', subject: 'Math', games: ['math_tanks', 'spark_dash'], standards: ['3.G.1', '4.G.1', '4.G.2', '4.G.3', '4.MD.5', '5.G.3', '5.G.4'] }),

        // ELA (4)
        freezeSkill({ id: 'ela_reading', label: 'Reading Comprehension', subject: 'ELA', games: ['story_detective'], standards: ['RL.3.1', 'RL.3.2', 'RI.3.1', 'RI.3.2', 'SL.3.2', 'RL.4.1', 'RL.4.2', 'RI.4.1', 'RI.4.2', 'SL.4.2', 'RL.5.1', 'RL.5.2', 'RI.5.1', 'RI.5.2', 'SL.5.2'] }),
        freezeSkill({ id: 'ela_vocabulary', label: 'Vocabulary & Context', subject: 'ELA', games: ['word_quest', 'spark_dash'], standards: ['L.3.4', 'L.3.5', 'L.4.4', 'L.4.5', 'L.5.4', 'L.5.5'] }),
        freezeSkill({ id: 'ela_grammar', label: 'Grammar', subject: 'ELA', games: ['word_quest', 'spark_dash'], standards: ['L.3.1', 'L.4.1', 'L.5.1'] }),
        freezeSkill({ id: 'ela_typing_spelling', label: 'Typing & Spelling Fluency', subject: 'ELA', games: ['plane', 'dino', 'spelling_bee', 'spark_dash'], standards: ['RF.3.3', 'W.3.6', 'L.3.2', 'RF.4.3', 'W.4.6', 'L.4.2', 'RF.5.3', 'W.5.6', 'L.5.2'] }),

        // CA NGSS Science (3)
        freezeSkill({ id: 'science_earth_space', label: 'Earth & Space', subject: 'Science', games: ['science_explorer', 'fossil_miner', 'spark_dash'], standards: ['3-ESS2-1', '3-ESS3-1', '4-ESS1-1', '4-ESS2-1', '4-ESS2-2', '4-ESS3-1', '4-ESS3-2', '5-ESS1-1', '5-ESS1-2', '5-ESS2-1', '5-ESS2-2', '5-ESS3-1'] }),
        freezeSkill({ id: 'science_life', label: 'Life Science', subject: 'Science', games: ['science_explorer', 'fossil_miner', 'spark_dash'], standards: ['3-LS1-1', '3-LS2-1', '3-LS3-1', '3-LS4-1', '4-LS1-1', '5-LS1-1', '5-LS2-1'] }),
        freezeSkill({ id: 'science_physical', label: 'Physical Science', subject: 'Science', games: ['science_explorer', 'fossil_miner', 'spark_dash'], standards: ['3-PS2-1', '3-PS2-3', '3-PS2-4', '4-PS3-1', '4-PS3-2', '4-PS3-3', '4-PS3-4', '4-PS4-1', '4-PS4-2', '4-PS4-3', '5-PS1-1', '5-PS1-2', '5-PS1-3', '5-PS1-4', '5-PS2-1', '3-5-ETS1-1', '3-5-ETS1-2', '3-5-ETS1-3'] }),

        // Social Studies (2)
        freezeSkill({ id: 'social_history_civics', label: 'History & Civics', subject: 'Social Studies', games: ['castle_siege', 'spark_dash'], standards: ['HSS.3.2', 'HSS.3.3', 'HSS.3.4', 'HSS.3.5', 'HSS.4.2', 'HSS.4.3', 'HSS.4.4', 'HSS.4.5', 'HSS.5.1', 'HSS.5.2', 'HSS.5.3', 'HSS.5.4', 'HSS.5.5', 'HSS.5.6', 'HSS.5.7', 'HSS.5.8'] }),
        freezeSkill({ id: 'social_geography', label: 'Geography & US States', subject: 'Social Studies', games: ['us_states', 'castle_siege', 'spark_dash'], standards: ['HSS.3.1', 'HSS.4.1', 'HSS.5.9'] })
    ]);

    const SKILL_BY_ID = new Map();
    const SKILL_BY_STANDARD = new Map();
    for (let i = 0; i < SKILLS.length; i++) {
        const s = SKILLS[i];
        SKILL_BY_ID.set(s.id, s);
        for (let j = 0; j < s.standards.length; j++) {
            const code = String(s.standards[j] || '').trim().toUpperCase();
            if (code && !SKILL_BY_STANDARD.has(code)) {
                SKILL_BY_STANDARD.set(code, s.id);
            }
        }
    }

    function normalizeStandardCode(code) {
        const upper = String(code || '').trim().toUpperCase();
        if (!upper) return '';
        const clusterMatch = upper.match(/^([345]\.(?:OA|NBT|NF|MD|G))\.[A-D]\.(\d+)$/);
        return clusterMatch ? `${clusterMatch[1]}.${clusterMatch[2]}` : upper;
    }

    function getSkill(id) {
        if (!id || typeof id !== 'string') return null;
        return SKILL_BY_ID.get(id.trim()) || null;
    }

    function getSkillsBySubject(subject) {
        const target = String(subject || '').trim().toLowerCase();
        if (!target) return [];
        return SKILLS.filter((s) => s.subject.toLowerCase() === target);
    }

    function getSkillForStandard(code) {
        const target = normalizeStandardCode(code);
        if (!target) return null;
        return SKILL_BY_STANDARD.get(target) || null;
    }

    global.ArcadeSkills = Object.freeze({
        SKILLS,
        getSkill,
        getSkillsBySubject,
        getSkillForStandard
    });
})(typeof window !== 'undefined' ? window : globalThis);

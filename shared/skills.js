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
        // Math (10)
        freezeSkill({ id: 'math_add_sub', label: 'Addition & Subtraction', subject: 'Math', games: ['astro_math'], standards: [] }),
        freezeSkill({ id: 'math_multiplication', label: 'Multiplication', subject: 'Math', games: ['astro_math'], standards: [] }),
        freezeSkill({ id: 'math_division', label: 'Division', subject: 'Math', games: ['astro_math'], standards: [] }),
        freezeSkill({ id: 'math_order_of_ops', label: 'Order of Operations', subject: 'Math', games: ['astro_math'], standards: [] }),
        freezeSkill({ id: 'math_fractions', label: 'Fractions', subject: 'Math', games: ['fraction_dash'], standards: [] }),
        freezeSkill({ id: 'math_place_value', label: 'Place Value & Decimals', subject: 'Math', games: ['star_market'], standards: [] }),
        freezeSkill({ id: 'math_word_problems', label: 'Word Problems', subject: 'Math', games: ['star_market'], standards: [] }),
        freezeSkill({ id: 'math_time_money', label: 'Time & Money', subject: 'Math', games: ['life_math'], standards: [] }),
        freezeSkill({ id: 'math_area_perimeter', label: 'Area & Perimeter', subject: 'Math', games: ['life_math'], standards: [] }),
        freezeSkill({ id: 'math_logic_patterns', label: 'Logic & Patterns', subject: 'Math', games: ['logic_patterns'], standards: [] }),

        // ELA (4)
        freezeSkill({ id: 'ela_reading', label: 'Reading Comprehension', subject: 'ELA', games: ['story_detective'], standards: [] }),
        freezeSkill({ id: 'ela_vocabulary', label: 'Vocabulary & Context', subject: 'ELA', games: ['word_quest'], standards: [] }),
        freezeSkill({ id: 'ela_grammar', label: 'Grammar', subject: 'ELA', games: ['word_quest'], standards: [] }),
        freezeSkill({ id: 'ela_typing_spelling', label: 'Typing & Spelling Fluency', subject: 'ELA', games: ['plane', 'dino'], standards: [] }),

        // CA NGSS Science (3)
        freezeSkill({ id: 'science_earth_space', label: 'Earth & Space', subject: 'Science', games: ['science_explorer'], standards: [] }),
        freezeSkill({ id: 'science_life', label: 'Life Science', subject: 'Science', games: ['science_explorer'], standards: [] }),
        freezeSkill({ id: 'science_physical', label: 'Physical Science', subject: 'Science', games: ['science_explorer'], standards: [] }),

        // Social Studies (2)
        freezeSkill({ id: 'social_history_civics', label: 'History & Civics', subject: 'Social Studies', games: ['castle_siege'], standards: [] }),
        freezeSkill({ id: 'social_geography', label: 'Geography & US States', subject: 'Social Studies', games: ['us_states', 'castle_siege'], standards: [] })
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
        const target = String(code || '').trim().toUpperCase();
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

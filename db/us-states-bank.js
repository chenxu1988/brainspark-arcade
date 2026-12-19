(function (global) {
    'use strict';

    global.ArcadeDB = global.ArcadeDB || {};

    const SOURCE_ID = 'public-domain-us-federal';
    const STANDARDS = { 3: 'HSS.3.1', 4: 'HSS.4.1', 5: 'HSS.5.9' };

    const REGIONS = [
        { id: 'west', name: 'West', tint: '#bfe3d5', order: 1, stampSprite: '../../assets/us-states-stamp-west.png' },
        { id: 'southwest', name: 'Southwest', tint: '#f5cda7', order: 2, stampSprite: '../../assets/us-states-stamp-southwest.png' },
        { id: 'midwest', name: 'Midwest', tint: '#f6e6a8', order: 3, stampSprite: '../../assets/us-states-stamp-midwest.png' },
        { id: 'southeast', name: 'Southeast', tint: '#f7c5c8', order: 4, stampSprite: '../../assets/us-states-stamp-southeast.png' },
        { id: 'northeast', name: 'Northeast', tint: '#c8d7f7', order: 5, stampSprite: '../../assets/us-states-stamp-northeast.png' }
    ];

    const EAST_COAST_CLUSTER = [
        'RI', 'DE', 'CT', 'NJ', 'MD', 'MA', 'VT', 'NH',
        'ME', 'NY', 'PA', 'VA', 'NC', 'SC', 'GA', 'FL'
    ];

    // Grade 3 (CA HSS 3.1): 20 anchor states (4 per region)
    const GRADE3_ANCHORS = [
        'CA', 'WA', 'AK', 'HI',
        'TX', 'AZ', 'NM', 'OK',
        'IL', 'MI', 'OH', 'MN',
        'FL', 'GA', 'VA', 'LA',
        'NY', 'PA', 'MA', 'ME'
    ];

    // Grade 4 (CA HSS 4.1): 15 major regional capitals (3 per region)
    const GRADE4_CAPITALS = [
        'CA', 'WA', 'HI',
        'TX', 'AZ', 'NM',
        'IL', 'OH', 'MN',
        'FL', 'GA', 'VA',
        'NY', 'MA', 'PA'
    ];

    const RAW_STATES = [
        // West (11)
        { id: 'AK', name: 'Alaska', capital: 'Juneau', region: 'west', neighbors: [], ttsState: null, ttsCapital: 'JOO-noh' },
        { id: 'CA', name: 'California', capital: 'Sacramento', region: 'west', neighbors: ['OR', 'NV', 'AZ'], ttsState: null, ttsCapital: null },
        { id: 'CO', name: 'Colorado', capital: 'Denver', region: 'west', neighbors: ['WY', 'NE', 'KS', 'OK', 'NM', 'AZ', 'UT'], ttsState: null, ttsCapital: null },
        { id: 'HI', name: 'Hawaii', capital: 'Honolulu', region: 'west', neighbors: [], ttsState: null, ttsCapital: null },
        { id: 'ID', name: 'Idaho', capital: 'Boise', region: 'west', neighbors: ['WA', 'OR', 'NV', 'UT', 'WY', 'MT'], ttsState: null, ttsCapital: 'BOY-zee' },
        { id: 'MT', name: 'Montana', capital: 'Helena', region: 'west', neighbors: ['ID', 'WY', 'SD', 'ND'], ttsState: null, ttsCapital: 'HEL-uh-nuh' },
        { id: 'NV', name: 'Nevada', capital: 'Carson City', region: 'west', neighbors: ['OR', 'ID', 'UT', 'AZ', 'CA'], ttsState: 'Nuh-VAD-uh', ttsCapital: null },
        { id: 'OR', name: 'Oregon', capital: 'Salem', region: 'west', neighbors: ['WA', 'ID', 'NV', 'CA'], ttsState: 'OR-uh-gun', ttsCapital: null },
        { id: 'UT', name: 'Utah', capital: 'Salt Lake City', region: 'west', neighbors: ['ID', 'WY', 'CO', 'NM', 'AZ', 'NV'], ttsState: null, ttsCapital: null },
        { id: 'WA', name: 'Washington', capital: 'Olympia', region: 'west', neighbors: ['ID', 'OR'], ttsState: null, ttsCapital: null },
        { id: 'WY', name: 'Wyoming', capital: 'Cheyenne', region: 'west', neighbors: ['MT', 'SD', 'NE', 'CO', 'UT', 'ID'], ttsState: null, ttsCapital: 'shy-AN' },

        // Southwest (4)
        { id: 'AZ', name: 'Arizona', capital: 'Phoenix', region: 'southwest', neighbors: ['CA', 'NV', 'UT', 'CO', 'NM'], ttsState: null, ttsCapital: null },
        { id: 'NM', name: 'New Mexico', capital: 'Santa Fe', region: 'southwest', neighbors: ['AZ', 'UT', 'CO', 'OK', 'TX'], ttsState: null, ttsCapital: 'SAN-tuh FAY' },
        { id: 'OK', name: 'Oklahoma', capital: 'Oklahoma City', region: 'southwest', neighbors: ['CO', 'KS', 'MO', 'AR', 'TX', 'NM'], ttsState: null, ttsCapital: null },
        { id: 'TX', name: 'Texas', capital: 'Austin', region: 'southwest', neighbors: ['NM', 'OK', 'AR', 'LA'], ttsState: null, ttsCapital: null },

        // Midwest (12)
        { id: 'IA', name: 'Iowa', capital: 'Des Moines', region: 'midwest', neighbors: ['MN', 'WI', 'IL', 'MO', 'NE', 'SD'], ttsState: null, ttsCapital: 'duh MOYN' },
        { id: 'IL', name: 'Illinois', capital: 'Springfield', region: 'midwest', neighbors: ['WI', 'IN', 'KY', 'MO', 'IA'], ttsState: 'il-uh-NOY', ttsCapital: null },
        { id: 'IN', name: 'Indiana', capital: 'Indianapolis', region: 'midwest', neighbors: ['MI', 'OH', 'KY', 'IL'], ttsState: null, ttsCapital: null },
        { id: 'KS', name: 'Kansas', capital: 'Topeka', region: 'midwest', neighbors: ['NE', 'MO', 'OK', 'CO'], ttsState: null, ttsCapital: null },
        { id: 'MI', name: 'Michigan', capital: 'Lansing', region: 'midwest', neighbors: ['WI', 'IN', 'OH'], ttsState: null, ttsCapital: null },
        { id: 'MN', name: 'Minnesota', capital: 'Saint Paul', region: 'midwest', neighbors: ['ND', 'SD', 'IA', 'WI'], ttsState: null, ttsCapital: null },
        { id: 'MO', name: 'Missouri', capital: 'Jefferson City', region: 'midwest', neighbors: ['IA', 'IL', 'KY', 'TN', 'AR', 'OK', 'KS', 'NE'], ttsState: null, ttsCapital: null },
        { id: 'ND', name: 'North Dakota', capital: 'Bismarck', region: 'midwest', neighbors: ['MT', 'SD', 'MN'], ttsState: null, ttsCapital: null },
        { id: 'NE', name: 'Nebraska', capital: 'Lincoln', region: 'midwest', neighbors: ['SD', 'IA', 'MO', 'KS', 'CO', 'WY'], ttsState: null, ttsCapital: null },
        { id: 'OH', name: 'Ohio', capital: 'Columbus', region: 'midwest', neighbors: ['MI', 'PA', 'WV', 'KY', 'IN'], ttsState: null, ttsCapital: null },
        { id: 'SD', name: 'South Dakota', capital: 'Pierre', region: 'midwest', neighbors: ['ND', 'MN', 'IA', 'NE', 'WY', 'MT'], ttsState: null, ttsCapital: 'Peer' },
        { id: 'WI', name: 'Wisconsin', capital: 'Madison', region: 'midwest', neighbors: ['MN', 'IA', 'IL', 'MI'], ttsState: null, ttsCapital: null },

        // Southeast (12)
        { id: 'AL', name: 'Alabama', capital: 'Montgomery', region: 'southeast', neighbors: ['TN', 'GA', 'FL', 'MS'], ttsState: null, ttsCapital: null },
        { id: 'AR', name: 'Arkansas', capital: 'Little Rock', region: 'southeast', neighbors: ['MO', 'TN', 'MS', 'LA', 'TX', 'OK'], ttsState: 'AR-kun-saw', ttsCapital: null },
        { id: 'FL', name: 'Florida', capital: 'Tallahassee', region: 'southeast', neighbors: ['AL', 'GA'], ttsState: null, ttsCapital: null },
        { id: 'GA', name: 'Georgia', capital: 'Atlanta', region: 'southeast', neighbors: ['TN', 'NC', 'SC', 'FL', 'AL'], ttsState: null, ttsCapital: null },
        { id: 'KY', name: 'Kentucky', capital: 'Frankfort', region: 'southeast', neighbors: ['IL', 'IN', 'OH', 'WV', 'VA', 'TN', 'MO'], ttsState: null, ttsCapital: null },
        { id: 'LA', name: 'Louisiana', capital: 'Baton Rouge', region: 'southeast', neighbors: ['AR', 'MS', 'TX'], ttsState: null, ttsCapital: 'BAT-un ROOZH' },
        { id: 'MS', name: 'Mississippi', capital: 'Jackson', region: 'southeast', neighbors: ['TN', 'AL', 'LA', 'AR'], ttsState: null, ttsCapital: null },
        { id: 'NC', name: 'North Carolina', capital: 'Raleigh', region: 'southeast', neighbors: ['VA', 'SC', 'GA', 'TN'], ttsState: null, ttsCapital: 'RAH-lee' },
        { id: 'SC', name: 'South Carolina', capital: 'Columbia', region: 'southeast', neighbors: ['NC', 'GA'], ttsState: null, ttsCapital: null },
        { id: 'TN', name: 'Tennessee', capital: 'Nashville', region: 'southeast', neighbors: ['KY', 'VA', 'NC', 'GA', 'AL', 'MS', 'AR', 'MO'], ttsState: null, ttsCapital: null },
        { id: 'VA', name: 'Virginia', capital: 'Richmond', region: 'southeast', neighbors: ['MD', 'WV', 'KY', 'TN', 'NC'], ttsState: null, ttsCapital: null },
        { id: 'WV', name: 'West Virginia', capital: 'Charleston', region: 'southeast', neighbors: ['PA', 'MD', 'VA', 'KY', 'OH'], ttsState: null, ttsCapital: null },

        // Northeast (11, incl. DE & MD per elementary convention & East Coast zoom)
        { id: 'CT', name: 'Connecticut', capital: 'Hartford', region: 'northeast', neighbors: ['MA', 'RI', 'NY'], ttsState: null, ttsCapital: null },
        { id: 'DE', name: 'Delaware', capital: 'Dover', region: 'northeast', neighbors: ['PA', 'NJ', 'MD'], ttsState: null, ttsCapital: null },
        { id: 'MA', name: 'Massachusetts', capital: 'Boston', region: 'northeast', neighbors: ['VT', 'NH', 'RI', 'CT', 'NY'], ttsState: null, ttsCapital: null },
        { id: 'MD', name: 'Maryland', capital: 'Annapolis', region: 'northeast', neighbors: ['PA', 'DE', 'VA', 'WV'], ttsState: null, ttsCapital: null },
        { id: 'ME', name: 'Maine', capital: 'Augusta', region: 'northeast', neighbors: ['NH'], ttsState: null, ttsCapital: null },
        { id: 'NH', name: 'New Hampshire', capital: 'Concord', region: 'northeast', neighbors: ['ME', 'MA', 'VT'], ttsState: null, ttsCapital: 'KONG-kurd' },
        { id: 'NJ', name: 'New Jersey', capital: 'Trenton', region: 'northeast', neighbors: ['NY', 'DE', 'PA'], ttsState: null, ttsCapital: null },
        { id: 'NY', name: 'New York', capital: 'Albany', region: 'northeast', neighbors: ['VT', 'MA', 'CT', 'NJ', 'PA'], ttsState: null, ttsCapital: null },
        { id: 'PA', name: 'Pennsylvania', capital: 'Harrisburg', region: 'northeast', neighbors: ['NY', 'NJ', 'DE', 'MD', 'WV', 'OH'], ttsState: null, ttsCapital: null },
        { id: 'RI', name: 'Rhode Island', capital: 'Providence', region: 'northeast', neighbors: ['MA', 'CT'], ttsState: null, ttsCapital: null },
        { id: 'VT', name: 'Vermont', capital: 'Montpelier', region: 'northeast', neighbors: ['NH', 'MA', 'NY'], ttsState: null, ttsCapital: 'mont-PEEL-yer' }
    ];

    const states = RAW_STATES.map((entry) => ({
        ...entry,
        standard: { ...STANDARDS },
        source: SOURCE_ID
    }));

    const stateById = new Map(states.map((s) => [s.id, s]));
    const regionNameById = new Map(REGIONS.map((r) => [r.id, r.name]));

    function createUsRng(seed) {
        let s = (Number(seed) >>> 0) || 1;
        return function nextRand() {
            s = (s + 0x6D2B79F5) >>> 0;
            let t = Math.imul(s ^ (s >>> 15), 1 | s);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    function pickUs(arr, rng) {
        return arr[Math.floor(rng() * arr.length) % arr.length];
    }

    function shuffleUs(arr, rng) {
        const copy = arr.slice();
        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(rng() * (i + 1));
            const tmp = copy[i];
            copy[i] = copy[j];
            copy[j] = tmp;
        }
        return copy;
    }

    const US_STATES_TEMPLATES = [
        {
            id: 'us_g3_anchor_region',
            grade: 3,
            standard: 'HSS.3.1',
            source: SOURCE_ID,
            skillId: 'social_geography',
            slots: { stateIds: GRADE3_ANCHORS.slice() },
            expand(rng) {
                const st = stateById.get(pickUs(this.slots.stateIds, rng));
                const ans = regionNameById.get(st.region);
                const distractors = shuffleUs(REGIONS.map((r) => r.name).filter((n) => n !== ans), rng).slice(0, 3);
                const choices = shuffleUs([ans, ...distractors], rng);
                const explain = `${st.name} (${st.id}) is located in the ${ans} region of the United States.`;
                return {
                    id: `${this.id}:${st.id}`,
                    templateId: this.id,
                    stateId: st.id,
                    grade: this.grade,
                    standard: this.standard,
                    source: this.source,
                    skillId: this.skillId,
                    prompt: `Which U.S. region is ${st.name} located in?`,
                    choices,
                    answer: ans,
                    explain,
                    explanation: explain
                };
            }
        },
        {
            id: 'us_g4_capital_match',
            grade: 4,
            standard: 'HSS.4.1',
            source: SOURCE_ID,
            skillId: 'social_geography',
            slots: { stateIds: GRADE4_CAPITALS.slice() },
            expand(rng) {
                const st = stateById.get(pickUs(this.slots.stateIds, rng));
                const otherCaps = shuffleUs(
                    GRADE4_CAPITALS.filter((id) => id !== st.id).map((id) => stateById.get(id).capital),
                    rng
                ).slice(0, 3);
                const choices = shuffleUs([st.capital, ...otherCaps], rng);
                const explain = `${st.capital} is the state capital of ${st.name}.`;
                return {
                    id: `${this.id}:${st.id}`,
                    templateId: this.id,
                    stateId: st.id,
                    grade: this.grade,
                    standard: this.standard,
                    source: this.source,
                    skillId: this.skillId,
                    prompt: `What is the state capital of ${st.name}?`,
                    choices,
                    answer: st.capital,
                    explain,
                    explanation: explain
                };
            }
        },
        {
            id: 'us_g4_border_neighbor',
            grade: 4,
            standard: 'HSS.4.1',
            source: SOURCE_ID,
            skillId: 'social_geography',
            slots: { stateIds: states.filter((s) => s.neighbors.length > 0).map((s) => s.id) },
            expand(rng) {
                const st = stateById.get(pickUs(this.slots.stateIds, rng));
                const neighborId = pickUs(st.neighbors, rng);
                const neighbor = stateById.get(neighborId);
                const nonNeighbors = shuffleUs(
                    states.filter((s) => s.id !== st.id && !st.neighbors.includes(s.id)).map((s) => s.name),
                    rng
                ).slice(0, 3);
                const choices = shuffleUs([neighbor.name, ...nonNeighbors], rng);
                const explain = `${neighbor.name} shares a land border with ${st.name}.`;
                return {
                    id: `${this.id}:${st.id}_${neighbor.id}`,
                    templateId: this.id,
                    stateId: st.id,
                    grade: this.grade,
                    standard: this.standard,
                    source: this.source,
                    skillId: this.skillId,
                    prompt: `Which state shares a border directly with ${st.name}?`,
                    choices,
                    answer: neighbor.name,
                    explain,
                    explanation: explain
                };
            }
        },
        {
            id: 'us_g5_all_capitals',
            grade: 5,
            standard: 'HSS.5.9',
            source: SOURCE_ID,
            skillId: 'social_geography',
            slots: { stateIds: states.map((s) => s.id) },
            expand(rng) {
                const st = stateById.get(pickUs(this.slots.stateIds, rng));
                const otherCaps = shuffleUs(
                    states.filter((s) => s.id !== st.id).map((s) => s.capital),
                    rng
                ).slice(0, 3);
                const choices = shuffleUs([st.capital, ...otherCaps], rng);
                const explain = `${st.capital} is the capital of ${st.name} (${regionNameById.get(st.region)} region).`;
                return {
                    id: `${this.id}:${st.id}`,
                    templateId: this.id,
                    stateId: st.id,
                    grade: this.grade,
                    standard: this.standard,
                    source: this.source,
                    skillId: this.skillId,
                    prompt: `Which city is the state capital of ${st.name}?`,
                    choices,
                    answer: st.capital,
                    explain,
                    explanation: explain
                };
            }
        }
    ];

    function expandUsStatesTemplates(grade, count = 10, seed = 505) {
        const g = Number(grade);
        const matching = US_STATES_TEMPLATES.filter((t) => t.grade === g);
        if (matching.length === 0) return [];
        const rng = createUsRng(seed + g * 61);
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
    }

    global.ArcadeDB.usStatesBank = {
        meta: {
            source: SOURCE_ID,
            provenance: 'USPS Pub. 28 Appendix B, US Census ANSI/FIPS, USGS GNIS (Public Domain federal facts)',
            mapLicense: 'CC0-1.0',
            mapSource: 'Wikimedia Commons Blank US Map (states only).svg by Heitordp',
            standards: { ...STANDARDS }
        },
        regions: REGIONS,
        eastCoastCluster: EAST_COAST_CLUSTER,
        grade3Anchors: GRADE3_ANCHORS,
        grade4Capitals: GRADE4_CAPITALS,
        states
    };
    global.ArcadeDB.usStatesTemplates = US_STATES_TEMPLATES;
    global.ArcadeDB.expandUsStatesTemplates = expandUsStatesTemplates;
})(typeof window !== 'undefined' ? window : globalThis);

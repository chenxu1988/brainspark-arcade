#!/usr/bin/env node
'use strict';

const { spawnSync } = require('child_process');

const DB_NAME = 'brainspark-arcade-db';
const ALLOWED_TYPES = new Set(['error', 'funnel', 'runtime', 'sync', 'farm', 'bug_report', 'summary', 'ranking']);
const ALL_GAMES = [
    'plane',
    'dino',
    'astro_math',
    'word_quest',
    'fraction_dash',
    'science_explorer',
    'fossil_miner',
    'life_math',
    'castle_siege',
    'logic_patterns',
    'star_market',
    'story_detective',
    'us_states',
    'spelling_bee',
    'math_tanks',
    'arcade-farm'
];

function printHelp() {
    console.log([
        'BrainSpark Arcade — Diagnostic Log CLI (Wrangler D1)',
        '',
        'Usage:',
        '  node scripts/fetch-logs.js [options]',
        '',
        'Options:',
        '  --type <kind>    Filter: error | funnel | runtime | sync | farm | bug_report | summary | ranking',
        '  --game <id>      Filter by game_id (e.g. arcade-farm, math-tanks, hub)',
        '  --since <dur>    Time window: e.g. 24h, 7d, 30d (default: 7d)',
        '  --limit <n>      Max rows to fetch (default: 50, max: 200)',
        '  --json           Print raw JSON rows',
        '  --local          Query local Wrangler D1 instead of --remote',
        '  --prune          Delete diagnostic rows older than 30 days',
        '  --dry-run        Print generated SQL without executing Wrangler',
        '  --help, -h       Show this help'
    ].join('\n'));
}

function parseSinceModifier(raw) {
    const val = String(raw || '7d').trim().toLowerCase();
    const match = val.match(/^(\d{1,3})([hd])$/);
    if (!match) return '-7 days';
    const num = Math.max(1, Number(match[1]));
    return match[2] === 'h' ? `-${num} hours` : `-${num} days`;
}

function escapeSqlLiteral(raw) {
    return String(raw || '').replace(/'/g, "''");
}

function parseArgs(argv) {
    const opts = {
        type: null,
        game: null,
        since: '7d',
        limit: 50,
        json: false,
        local: false,
        prune: false,
        dryRun: false,
        help: false
    };
    for (let i = 0; i < argv.length; i++) {
        const arg = argv[i];
        if (arg === '--help' || arg === '-h') opts.help = true;
        else if (arg === '--json') opts.json = true;
        else if (arg === '--local') opts.local = true;
        else if (arg === '--prune') opts.prune = true;
        else if (arg === '--dry-run') opts.dryRun = true;
        else if (arg === '--type' && argv[i + 1]) opts.type = String(argv[++i]).trim().toLowerCase();
        else if (arg === '--game' && argv[i + 1]) opts.game = String(argv[++i]).trim();
        else if (arg === '--since' && argv[i + 1]) opts.since = String(argv[++i]).trim();
        else if (arg === '--limit' && argv[i + 1]) {
            opts.limit = Math.max(1, Math.min(200, Math.floor(Number(argv[++i]) || 50)));
        }
    }
    return opts;
}

function buildSql(opts) {
    if (opts.prune) {
        return [
            "DELETE FROM diagnostic_events WHERE created_at < datetime('now', '-30 days');",
            "DELETE FROM bug_reports WHERE created_at < datetime('now', '-30 days');"
        ].join(' ');
    }

    const sinceMod = parseSinceModifier(opts.since);
    const clauses = [`created_at >= datetime('now', '${sinceMod}')`];

    if (opts.game) {
        clauses.push(`game_id = '${escapeSqlLiteral(opts.game)}'`);
    }

    if (opts.type === 'bug_report') {
        return `SELECT id, created_at, game_id, session_id, build_id, note, context_json, breadcrumbs_json FROM bug_reports WHERE ${clauses.join(' AND ')} ORDER BY id DESC LIMIT ${opts.limit};`;
    }

    if (opts.type === 'summary') {
        return `SELECT game_id, event_type, event_name, COUNT(*) AS count FROM diagnostic_events WHERE ${clauses.join(' AND ')} GROUP BY game_id, event_type, event_name ORDER BY count DESC LIMIT ${opts.limit};`;
    }

    if (opts.type === 'ranking') {
        clauses.push("event_type = 'funnel'");
        return `SELECT game_id, SUM(CASE WHEN event_name IN ('game_start', 'farm_visit') THEN 1 ELSE 0 END) AS starts, SUM(CASE WHEN event_name = 'game_complete' THEN 1 ELSE 0 END) AS completes, SUM(CASE WHEN event_name = 'game_abandon' THEN 1 ELSE 0 END) AS abandons, COUNT(DISTINCT CASE WHEN event_name IN ('game_start', 'farm_visit') THEN session_id END) AS unique_sessions FROM diagnostic_events WHERE ${clauses.join(' AND ')} GROUP BY game_id;`;
    }

    if (opts.type && ALLOWED_TYPES.has(opts.type)) {
        clauses.push(`event_type = '${escapeSqlLiteral(opts.type)}'`);
    }

    return `SELECT id, created_at, event_type, event_name, game_id, session_id, payload_json FROM diagnostic_events WHERE ${clauses.join(' AND ')} ORDER BY id DESC LIMIT ${opts.limit};`;
}

function runWrangler(sql, isLocal) {
    const isWin = process.platform === 'win32';
    const targetFlag = isLocal ? '--local' : '--remote';
    const res = isWin
        ? spawnSync(
            `npx.cmd --yes wrangler d1 execute ${DB_NAME} ${targetFlag} --json --command "${sql.replace(/"/g, '\\"')}"`,
            { encoding: 'utf8', shell: true }
        )
        : spawnSync(
            'npx',
            ['--yes', 'wrangler', 'd1', 'execute', DB_NAME, targetFlag, '--json', '--command', sql],
            { encoding: 'utf8', shell: false }
        );
    if (res.status !== 0) {
        console.error('Wrangler D1 command failed:');
        console.error(res.stderr || res.stdout);
        process.exit(res.status || 1);
    }
    try {
        const raw = String(res.stdout || '');
        const jsonStart = raw.indexOf('[');
        const parsed = JSON.parse(jsonStart >= 0 ? raw.slice(jsonStart) : raw);
        const first = Array.isArray(parsed) ? parsed[0] : parsed;
        return (first && Array.isArray(first.results)) ? first.results : [];
    } catch (err) {
        console.error('Failed to parse Wrangler JSON output:', err.message);
        console.error(res.stdout);
        process.exit(1);
    }
}

function buildRankingTable(rows) {
    const byGame = new Map();
    for (const r of (rows || [])) {
        if (!r || !r.game_id) continue;
        byGame.set(String(r.game_id), {
            starts: Number(r.starts) || 0,
            completes: Number(r.completes) || 0,
            abandons: Number(r.abandons) || 0,
            uniqueSessions: Number(r.unique_sessions) || 0
        });
    }

    const gameSet = new Set(ALL_GAMES);
    for (const id of byGame.keys()) {
        if (id !== 'hub') gameSet.add(id);
    }

    const entries = Array.from(gameSet).map((gameId) => {
        const stats = byGame.get(gameId) || { starts: 0, completes: 0, abandons: 0, uniqueSessions: 0 };
        const isSanctuary = gameId === 'arcade-farm';
        const completePct = (!isSanctuary && stats.starts > 0)
            ? Math.round((stats.completes / stats.starts) * 100)
            : null;
        const abandonPct = (!isSanctuary && stats.starts > 0)
            ? Math.round((stats.abandons / stats.starts) * 100)
            : null;
        const runsPerSession = stats.uniqueSessions > 0
            ? Number((stats.starts / stats.uniqueSessions).toFixed(2))
            : 0;
        let signal = '—';
        if (stats.starts === 0) signal = '0 plays';
        else if (!isSanctuary && stats.starts >= 5 && abandonPct >= 50) signal = 'high abandon';
        else if (!isSanctuary && stats.starts >= 3 && completePct >= 75 && runsPerSession >= 1.5) signal = 'strong replay';
        return {
            gameId,
            starts: stats.starts,
            completes: stats.completes,
            abandons: stats.abandons,
            uniqueSessions: stats.uniqueSessions,
            completePct,
            abandonPct,
            runsPerSession,
            signal
        };
    });

    entries.sort((a, b) => (
        (b.starts - a.starts) ||
        (b.uniqueSessions - a.uniqueSessions) ||
        a.gameId.localeCompare(b.gameId)
    ));
    return entries;
}

function formatRows(rows, type) {
    if (type === 'ranking') {
        const ranked = buildRankingTable(rows);
        console.log(
            '#'.padEnd(4),
            'GAME'.padEnd(18),
            'STARTS'.padStart(7),
            'SESS'.padStart(6),
            'DONE%'.padStart(7),
            'QUIT%'.padStart(7),
            'RUN/S'.padStart(6),
            '  SIGNAL'
        );
        console.log('-'.repeat(72));
        ranked.forEach((r, idx) => {
            console.log(
                String(idx + 1).padEnd(4),
                r.gameId.padEnd(18),
                String(r.starts).padStart(7),
                String(r.uniqueSessions).padStart(6),
                (r.completePct === null ? 'n/a' : `${r.completePct}%`).padStart(7),
                (r.abandonPct === null ? 'n/a' : `${r.abandonPct}%`).padStart(7),
                r.runsPerSession.toFixed(1).padStart(6),
                `  ${r.signal}`
            );
        });
        return;
    }
    if (!rows.length) {
        console.log('No matching diagnostic rows.');
        return;
    }
    if (type === 'summary') {
        console.log('GAME'.padEnd(20), 'TYPE'.padEnd(10), 'EVENT'.padEnd(24), 'COUNT');
        console.log('-'.repeat(64));
        for (const r of rows) {
            console.log(
                String(r.game_id || '').padEnd(20),
                String(r.event_type || '').padEnd(10),
                String(r.event_name || '').padEnd(24),
                String(r.count ?? 0)
            );
        }
        return;
    }
    if (type === 'bug_report') {
        for (const r of rows) {
            console.log(`#${r.id} [${r.created_at}] game=${r.game_id} session=${String(r.session_id || '').slice(0, 8)}`);
            if (r.note) console.log(`  Note: ${r.note}`);
            console.log(`  Context: ${String(r.context_json || '').slice(0, 220)}`);
        }
        return;
    }
    for (const r of rows) {
        console.log(`#${r.id} [${r.created_at}] ${r.event_type}/${r.event_name} game=${r.game_id} session=${String(r.session_id || '').slice(0, 8)}`);
        console.log(`  ${String(r.payload_json || '').slice(0, 240)}`);
    }
}

function main() {
    const opts = parseArgs(process.argv.slice(2));
    if (opts.help) {
        printHelp();
        return;
    }
    if (opts.type && !ALLOWED_TYPES.has(opts.type)) {
        console.error(`Unknown --type "${opts.type}". Allowed: ${Array.from(ALLOWED_TYPES).join(', ')}`);
        process.exit(1);
    }
    const sql = buildSql(opts);
    if (opts.dryRun) {
        console.log(sql);
        return;
    }
    const rows = runWrangler(sql, opts.local);
    if (opts.prune) {
        console.log('Pruned diagnostic rows older than 30 days.');
        return;
    }
    if (opts.json) {
        console.log(JSON.stringify(opts.type === 'ranking' ? buildRankingTable(rows) : rows, null, 2));
        return;
    }
    formatRows(rows, opts.type);
}

if (require.main === module) {
    main();
}

module.exports = { parseArgs, buildSql, parseSinceModifier, buildRankingTable, ALL_GAMES };

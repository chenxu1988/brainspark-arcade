#!/usr/bin/env node
'use strict';

const { spawnSync } = require('child_process');

const DB_NAME = 'brainspark-arcade-db';
const ALLOWED_TYPES = new Set(['error', 'funnel', 'runtime', 'sync', 'farm', 'bug_report', 'summary']);

function printHelp() {
    console.log([
        'BrainSpark Arcade — Diagnostic Log CLI (Wrangler D1)',
        '',
        'Usage:',
        '  node scripts/fetch-logs.js [options]',
        '',
        'Options:',
        '  --type <kind>    Filter: error | funnel | runtime | sync | farm | bug_report | summary',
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

    if (opts.type && ALLOWED_TYPES.has(opts.type)) {
        clauses.push(`event_type = '${escapeSqlLiteral(opts.type)}'`);
    }

    return `SELECT id, created_at, event_type, event_name, game_id, session_id, payload_json FROM diagnostic_events WHERE ${clauses.join(' AND ')} ORDER BY id DESC LIMIT ${opts.limit};`;
}

function runWrangler(sql, isLocal) {
    const bin = process.platform === 'win32' ? 'npx.cmd' : 'npx';
    const args = ['wrangler', 'd1', 'execute', DB_NAME, isLocal ? '--local' : '--remote', '--json', '--command', sql];
    const res = spawnSync(bin, args, { encoding: 'utf8', shell: process.platform === 'win32' });
    if (res.status !== 0) {
        console.error('Wrangler D1 command failed:');
        console.error(res.stderr || res.stdout);
        process.exit(res.status || 1);
    }
    try {
        const parsed = JSON.parse(res.stdout);
        const first = Array.isArray(parsed) ? parsed[0] : parsed;
        return (first && Array.isArray(first.results)) ? first.results : [];
    } catch (err) {
        console.error('Failed to parse Wrangler JSON output:', err.message);
        console.error(res.stdout);
        process.exit(1);
    }
}

function formatRows(rows, type) {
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
        console.log(JSON.stringify(rows, null, 2));
        return;
    }
    formatRows(rows, opts.type);
}

if (require.main === module) {
    main();
}

module.exports = { parseArgs, buildSql, parseSinceModifier };

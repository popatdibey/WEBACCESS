import fs from 'fs';
import path from 'path';
import { Pool } from 'pg';
import { env } from './env.js';
import { logger } from '../utils/logger.js';

const DATA_DIR = path.resolve(process.cwd(), '.data');

function getStorePath() {
  if (process.env.WEBACCESS_DATA_FILE) {
    return path.resolve(process.env.WEBACCESS_DATA_FILE);
  }
  if (process.env.NODE_ENV === 'test' || process.env.JEST_WORKER_ID) {
    const worker = process.env.JEST_WORKER_ID || '1';
    return path.join(DATA_DIR, `webaccess.test.${worker}.json`);
  }
  return path.join(DATA_DIR, 'webaccess.json');
}

let pgPool = null;
let pgAvailable = null;

function createSeedStore() {
  const now = new Date().toISOString();
  return {
    database: 'webaccess',
    scans: [
      {
        id: '11111111-1111-4111-8111-111111111111',
        url: 'https://example.org',
        status: 'completed',
        progress: 100,
        score: 84.5,
        error_message: null,
        started_at: now,
        finished_at: now,
      },
    ],
    pages: [
      {
        id: '22222222-2222-4222-8222-222222222222',
        scan_id: '11111111-1111-4111-8111-111111111111',
        page_url: 'https://example.org/',
        title: 'Example Domain',
        crawled_at: now,
      },
    ],
    violations: [
      {
        id: '33333333-3333-4333-8333-333333333333',
        page_id: '22222222-2222-4222-8222-222222222222',
        rule_id: 'color-contrast',
        wcag_criterion: '1.4.3',
        severity: 'serious',
        selector: 'a.more-info',
        html_snippet: '<a class="more-info" style="color: #8b949e; background: #ffffff">More information...</a>',
        explanation:
          'Foreground color #8b949e on #ffffff has a contrast ratio of 2.94:1, below the WCAG 2.2 AA threshold of 4.5:1.',
        affected_users: 'Users with low vision or color vision deficiency',
        blocked_function: 'Reading primary reference link',
        impact_level: 'HIGH',
      },
    ],
    fixes: [
      {
        id: '44444444-4444-4444-8444-444444444444',
        violation_id: '33333333-3333-4333-8333-333333333333',
        fix_type: 'rule',
        original_code: '<a class="more-info" style="color: #8b949e; background: #ffffff">More information...</a>',
        fixed_code: '<a class="more-info" style="color: #59636e; background: #ffffff">More information...</a>',
        verification_result: 'FIXED',
        confidence: 0.94,
        status: 'auto_recommended',
      },
    ],
    reviews: [],
  };
}

export function readLocalStore() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const storePath = getStorePath();
  if (!fs.existsSync(storePath)) {
    const initial = createSeedStore();
    fs.writeFileSync(storePath, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  const raw = fs.readFileSync(storePath, 'utf8');
  return JSON.parse(raw);
}

export function writeLocalStore(data) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(getStorePath(), JSON.stringify(data, null, 2), 'utf8');
}

export function getPgPool() {
  if (!env.pg.host) {
    return null;
  }
  if (!pgPool) {
    pgPool = new Pool({
      host: env.pg.host,
      port: env.pg.port,
      database: env.pg.database,
      user: env.pg.user,
      password: env.pg.password,
      max: 10,
      connectionTimeoutMillis: 2500,
    });
    pgPool.on('error', (err) => {
      logger.warn('PostgreSQL pool idle error:', err.message);
    });
  }
  return pgPool;
}

export async function isPostgresConnected() {
  if (!env.pg.host) {
    pgAvailable = false;
    return false;
  }
  if (pgAvailable !== null) {
    return pgAvailable;
  }
  try {
    const pool = getPgPool();
    await pool.query('SELECT 1');
    pgAvailable = true;
    return true;
  } catch {
    pgAvailable = false;
    return false;
  }
}

export async function getDbStatus() {
  const pgConnected = await isPostgresConnected();
  const store = readLocalStore();
  return {
    database: 'webaccess',
    mode: pgConnected ? 'postgresql' : 'local-relational-store',
    postgresConfigured: Boolean(env.pg.host),
    postgresConnected: pgConnected,
    tables: ['scans', 'pages', 'violations', 'fixes', 'reviews'],
    counts: {
      scans: store.scans.length,
      pages: store.pages.length,
      violations: store.violations.length,
      fixes: store.fixes.length,
      reviews: store.reviews.length,
    },
  };
}

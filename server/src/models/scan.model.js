import { getPgPool, isPostgresConnected, readLocalStore, writeLocalStore } from '../config/db.js';
import { generateId } from '../utils/helpers.js';

export const ScanModel = {
  async create({ url }) {
    const id = generateId();
    const now = new Date().toISOString();
    const scan = {
      id,
      url,
      status: 'queued',
      progress: 0,
      score: 0,
      error_message: null,
      started_at: now,
      finished_at: null,
    };

    if (await isPostgresConnected()) {
      const pool = getPgPool();
      const { rows } = await pool.query(
        `INSERT INTO scans (id, url, status, progress, score, started_at)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
        [scan.id, scan.url, scan.status, scan.progress, scan.score, scan.started_at],
      );
      return rows[0];
    }

    const store = readLocalStore();
    store.scans.unshift(scan);
    writeLocalStore(store);
    return scan;
  },

  async findById(id) {
    if (await isPostgresConnected()) {
      const pool = getPgPool();
      const { rows } = await pool.query('SELECT * FROM scans WHERE id = $1', [id]);
      return rows[0] || null;
    }
    const store = readLocalStore();
    return store.scans.find((s) => s.id === id) || null;
  },

  async list(limit = 20) {
    if (await isPostgresConnected()) {
      const pool = getPgPool();
      const { rows } = await pool.query(
        'SELECT * FROM scans ORDER BY started_at DESC LIMIT $1',
        [limit],
      );
      return rows;
    }
    const store = readLocalStore();
    return store.scans.slice(0, limit);
  },

  async update(id, patch) {
    if (await isPostgresConnected()) {
      const fields = Object.keys(patch);
      if (fields.length === 0) return this.findById(id);
      const sets = fields.map((f, idx) => `${f} = $${idx + 2}`).join(', ');
      const values = [id, ...fields.map((f) => patch[f])];
      const pool = getPgPool();
      const { rows } = await pool.query(
        `UPDATE scans SET ${sets} WHERE id = $1 RETURNING *`,
        values,
      );
      return rows[0] || null;
    }
    const store = readLocalStore();
    const idx = store.scans.findIndex((s) => s.id === id);
    if (idx === -1) return null;
    store.scans[idx] = { ...store.scans[idx], ...patch };
    writeLocalStore(store);
    return store.scans[idx];
  },
};

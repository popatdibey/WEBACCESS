import { getPgPool, isPostgresConnected, readLocalStore, writeLocalStore } from '../config/db.js';
import { generateId } from '../utils/helpers.js';

export const PageModel = {
  async create({ scan_id, page_url, title = '' }) {
    const page = {
      id: generateId(),
      scan_id,
      page_url,
      title,
      crawled_at: new Date().toISOString(),
    };

    if (await isPostgresConnected()) {
      const pool = getPgPool();
      const { rows } = await pool.query(
        `INSERT INTO pages (id, scan_id, page_url, title) VALUES ($1, $2, $3, $4) RETURNING *`,
        [page.id, page.scan_id, page.page_url, page.title],
      );
      return rows[0];
    }

    const store = readLocalStore();
    store.pages.push(page);
    writeLocalStore(store);
    return page;
  },

  async findByScanId(scanId) {
    if (await isPostgresConnected()) {
      const pool = getPgPool();
      const { rows } = await pool.query('SELECT * FROM pages WHERE scan_id = $1', [scanId]);
      return rows;
    }
    const store = readLocalStore();
    return store.pages.filter((p) => p.scan_id === scanId);
  },

  async findById(id) {
    if (await isPostgresConnected()) {
      const pool = getPgPool();
      const { rows } = await pool.query('SELECT * FROM pages WHERE id = $1', [id]);
      return rows[0] || null;
    }
    const store = readLocalStore();
    return store.pages.find((p) => p.id === id) || null;
  },
};

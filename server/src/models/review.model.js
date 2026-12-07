import { getPgPool, isPostgresConnected, readLocalStore, writeLocalStore } from '../config/db.js';
import { generateId } from '../utils/helpers.js';

export const ReviewModel = {
  async create({ fix_id, decision, edited_code = null, note = '' }) {
    const review = {
      id: generateId(),
      fix_id,
      decision,
      edited_code,
      note,
      reviewed_at: new Date().toISOString(),
    };

    if (await isPostgresConnected()) {
      const pool = getPgPool();
      const { rows } = await pool.query(
        `INSERT INTO reviews (id, fix_id, decision, edited_code, note)
         VALUES ($1, $2, $3, $4, $5) RETURNING *`,
        [review.id, review.fix_id, review.decision, review.edited_code, review.note],
      );
      return rows[0];
    }

    const store = readLocalStore();
    store.reviews.push(review);
    writeLocalStore(store);
    return review;
  },

  async listRecent(limit = 30) {
    if (await isPostgresConnected()) {
      const pool = getPgPool();
      const { rows } = await pool.query(
        'SELECT * FROM reviews ORDER BY reviewed_at DESC LIMIT $1',
        [limit],
      );
      return rows;
    }
    const store = readLocalStore();
    return [...store.reviews]
      .sort((a, b) => new Date(b.reviewed_at) - new Date(a.reviewed_at))
      .slice(0, limit);
  },

  async findByFixId(fixId) {
    if (await isPostgresConnected()) {
      const pool = getPgPool();
      const { rows } = await pool.query(
        'SELECT * FROM reviews WHERE fix_id = $1 ORDER BY reviewed_at DESC',
        [fixId],
      );
      return rows;
    }
    const store = readLocalStore();
    return store.reviews
      .filter((r) => r.fix_id === fixId)
      .sort((a, b) => new Date(b.reviewed_at) - new Date(a.reviewed_at));
  },
};

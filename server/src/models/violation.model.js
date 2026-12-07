import { getPgPool, isPostgresConnected, readLocalStore, writeLocalStore } from '../config/db.js';
import { generateId } from '../utils/helpers.js';

export const ViolationModel = {
  async create(payload) {
    const violation = {
      id: generateId(),
      page_id: payload.page_id,
      rule_id: payload.rule_id,
      wcag_criterion: payload.wcag_criterion || '4.1.2',
      severity: payload.severity || 'moderate',
      selector: payload.selector || '',
      html_snippet: payload.html_snippet || '',
      explanation: payload.explanation || '',
      affected_users: payload.affected_users || '',
      blocked_function: payload.blocked_function || '',
      impact_level: payload.impact_level || 'MODERATE',
    };

    if (await isPostgresConnected()) {
      const pool = getPgPool();
      const { rows } = await pool.query(
        `INSERT INTO violations (
          id, page_id, rule_id, wcag_criterion, severity, selector, html_snippet,
          explanation, affected_users, blocked_function, impact_level
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
        [
          violation.id,
          violation.page_id,
          violation.rule_id,
          violation.wcag_criterion,
          violation.severity,
          violation.selector,
          violation.html_snippet,
          violation.explanation,
          violation.affected_users,
          violation.blocked_function,
          violation.impact_level,
        ],
      );
      return rows[0];
    }

    const store = readLocalStore();
    store.violations.push(violation);
    writeLocalStore(store);
    return violation;
  },

  async findByScanId(scanId) {
    if (await isPostgresConnected()) {
      const pool = getPgPool();
      const { rows } = await pool.query(
        `SELECT v.*, p.page_url, p.title AS page_title
         FROM violations v
         INNER JOIN pages p ON p.id = v.page_id
         WHERE p.scan_id = $1`,
        [scanId],
      );
      return rows;
    }

    const store = readLocalStore();
    const pagesById = new Map(
      store.pages.filter((p) => p.scan_id === scanId).map((p) => [p.id, p]),
    );
    return store.violations
      .filter((v) => pagesById.has(v.page_id))
      .map((v) => ({
        ...v,
        page_url: pagesById.get(v.page_id).page_url,
        page_title: pagesById.get(v.page_id).title,
      }));
  },

  async findByPageId(pageId) {
    if (await isPostgresConnected()) {
      const pool = getPgPool();
      const { rows } = await pool.query('SELECT * FROM violations WHERE page_id = $1', [pageId]);
      return rows;
    }
    const store = readLocalStore();
    return store.violations.filter((v) => v.page_id === pageId);
  },

  async findById(id) {
    if (await isPostgresConnected()) {
      const pool = getPgPool();
      const { rows } = await pool.query('SELECT * FROM violations WHERE id = $1', [id]);
      return rows[0] || null;
    }
    const store = readLocalStore();
    return store.violations.find((v) => v.id === id) || null;
  },
};

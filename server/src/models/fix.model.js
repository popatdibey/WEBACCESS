import { getPgPool, isPostgresConnected, readLocalStore, writeLocalStore } from '../config/db.js';
import { generateId } from '../utils/helpers.js';
import { THRESHOLDS } from '../config/thresholds.js';

export const FixModel = {
  async create(payload) {
    const fix = {
      id: generateId(),
      violation_id: payload.violation_id,
      fix_type: payload.fix_type || 'rule',
      original_code: payload.original_code || '',
      fixed_code: payload.fixed_code || '',
      verification_result: payload.verification_result || 'PENDING',
      recommended: Boolean(payload.recommended),
      confidence: Number(payload.confidence ?? 0),
      status: payload.status || 'pending',
      diff: payload.diff || '',
      patch: payload.patch || null,
      explanation: payload.explanation || '',
      confidence_factors: payload.confidence_factors || null,
    };

    if (await isPostgresConnected()) {
      const pool = getPgPool();
      const { rows } = await pool.query(
        `INSERT INTO fixes (
          id, violation_id, fix_type, original_code, fixed_code,
          verification_result, confidence, status
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
        [
          fix.id,
          fix.violation_id,
          fix.fix_type,
          fix.original_code,
          fix.fixed_code,
          fix.verification_result,
          fix.confidence,
          fix.status,
        ],
      );
      return { ...rows[0], diff: fix.diff, patch: fix.patch, explanation: fix.explanation };
    }

    const store = readLocalStore();
    store.fixes.push(fix);
    writeLocalStore(store);
    return fix;
  },

  async findByViolationIds(violationIds = []) {
    if (!violationIds.length) return [];
    if (await isPostgresConnected()) {
      const pool = getPgPool();
      const { rows } = await pool.query(
        'SELECT * FROM fixes WHERE violation_id = ANY($1::uuid[])',
        [violationIds],
      );
      return rows;
    }
    const idSet = new Set(violationIds);
    const store = readLocalStore();
    return store.fixes.filter((f) => idSet.has(f.violation_id));
  },

  async findById(id) {
    if (await isPostgresConnected()) {
      const pool = getPgPool();
      const { rows } = await pool.query('SELECT * FROM fixes WHERE id = $1', [id]);
      return rows[0] || null;
    }
    const store = readLocalStore();
    return store.fixes.find((f) => f.id === id) || null;
  },

  async findReviewQueue() {
    if (await isPostgresConnected()) {
      const pool = getPgPool();
      const { rows } = await pool.query(
        `SELECT f.*, v.rule_id, v.wcag_criterion, v.severity, v.selector,
                v.html_snippet, v.explanation AS violation_explanation,
                v.affected_users, v.blocked_function, v.impact_level,
                p.id AS page_id, p.scan_id, p.page_url
         FROM fixes f
         INNER JOIN violations v ON v.id = f.violation_id
         INNER JOIN pages p ON p.id = v.page_id
         WHERE (f.confidence < $1 OR f.status = 'needs_review')
           AND f.status NOT IN ('accepted', 'edited', 'rejected')
         ORDER BY f.confidence ASC`,
        [THRESHOLDS.HUMAN_REVIEW_MIN],
      );
      return rows.map((row) => ({
        ...row,
        fix_explanation: row.explanation || '',
        explanation: row.violation_explanation || row.explanation || '',
      }));
    }

    const store = readLocalStore();
    const violationsById = new Map(store.violations.map((v) => [v.id, v]));
    const pagesById = new Map(store.pages.map((p) => [p.id, p]));
    const decidedStatuses = new Set(['accepted', 'edited', 'rejected']);

    return store.fixes
      .filter(
        (f) =>
          !decidedStatuses.has(f.status) &&
          (Number(f.confidence) < THRESHOLDS.HUMAN_REVIEW_MIN || f.status === 'needs_review'),
      )
      .sort((a, b) => Number(a.confidence) - Number(b.confidence))
      .map((f) => {
        const v = violationsById.get(f.violation_id) || {};
        const p = pagesById.get(v.page_id) || {};
        return {
          ...f,
          fix_explanation: f.explanation || '',
          violation_explanation: v.explanation || '',
          rule_id: v.rule_id,
          wcag_criterion: v.wcag_criterion,
          severity: v.severity,
          selector: v.selector,
          html_snippet: v.html_snippet || '',
          explanation: v.explanation || f.explanation || '',
          affected_users: v.affected_users,
          blocked_function: v.blocked_function,
          impact_level: v.impact_level || 'MODERATE',
          page_id: v.page_id || null,
          scan_id: p.scan_id || null,
          page_url: p.page_url || '',
        };
      });
  },

  async findReviewStats() {
    if (await isPostgresConnected()) {
      const pool = getPgPool();
      const { rows } = await pool.query(
        `SELECT status, COUNT(*)::int AS count FROM fixes GROUP BY status`,
      );
      const byStatus = {};
      for (const r of rows) byStatus[r.status] = r.count;
      return byStatus;
    }

    const store = readLocalStore();
    const byStatus = {};
    for (const f of store.fixes) {
      byStatus[f.status] = (byStatus[f.status] || 0) + 1;
    }
    return byStatus;
  },

  async update(id, patch) {
    const normalizedPatch = {
      ...patch,
      ...(patch.verification_result !== undefined
        ? { recommended: patch.verification_result === 'FIXED' }
        : {}),
    };

    if (await isPostgresConnected()) {
      const allowedPgCols = new Set([
        'fix_type',
        'original_code',
        'fixed_code',
        'verification_result',
        'confidence',
        'status',
      ]);
      const fields = Object.keys(normalizedPatch).filter((k) => allowedPgCols.has(k));
      if (fields.length === 0) return this.findById(id);
      const sets = fields.map((f, idx) => `${f} = $${idx + 2}`).join(', ');
      const values = [id, ...fields.map((f) => normalizedPatch[f])];
      const pool = getPgPool();
      const { rows } = await pool.query(
        `UPDATE fixes SET ${sets} WHERE id = $1 RETURNING *`,
        values,
      );
      return rows[0] ? { ...rows[0], recommended: rows[0].verification_result === 'FIXED' } : null;
    }
    const store = readLocalStore();
    const idx = store.fixes.findIndex((f) => f.id === id);
    if (idx === -1) return null;
    store.fixes[idx] = { ...store.fixes[idx], ...normalizedPatch };
    writeLocalStore(store);
    return store.fixes[idx];
  },
};

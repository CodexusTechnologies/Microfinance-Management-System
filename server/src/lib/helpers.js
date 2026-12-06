const { db } = require('../db');
const config = require('../config');

function today() {
  return config.businessDate || new Date().toISOString().slice(0, 10);
}

function audit(req, action, entity, entityId, details) {
  db.prepare('INSERT INTO audit_log (user_id, action, entity, entity_id, details, ip) VALUES (?, ?, ?, ?, ?, ?)').run(
    req.user ? req.user.id : null,
    action,
    entity,
    entityId || null,
    details ? JSON.stringify(details) : null,
    req.ip || null
  );
}

/** Generate a sequential, human friendly number such as CL000123 or LN2026000045. */
function nextNumber(table, column, prefix, width = 6) {
  const row = db.prepare(`SELECT ${column} AS v FROM ${table} WHERE ${column} LIKE ? ORDER BY id DESC LIMIT 1`).get(prefix + '%');
  const last = row ? Number(String(row.v).slice(prefix.length)) || 0 : 0;
  return prefix + String(last + 1).padStart(width, '0');
}

/**
 * Branch level data scoping. Head office roles (ADMIN, AUDITOR) see every
 * branch. Everyone else only sees the branch they are assigned to.
 */
function branchScope(req, column = 'branch_id') {
  if (!req.user || ['ADMIN', 'AUDITOR'].includes(req.user.role) || !req.user.branch_id) {
    const b = req.query.branch_id ? Number(req.query.branch_id) : null;
    return b ? { sql: ` AND ${column} = ?`, params: [b] } : { sql: '', params: [] };
  }
  return { sql: ` AND ${column} = ?`, params: [req.user.branch_id] };
}

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const wrap = (fn) => (req, res, next) => {
  try {
    const out = fn(req, res, next);
    if (out && typeof out.catch === 'function') out.catch(next);
  } catch (e) {
    next(e);
  }
};

module.exports = { today, audit, nextNumber, branchScope, HttpError, wrap };

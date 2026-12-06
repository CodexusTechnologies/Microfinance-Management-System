const router = require('express').Router();
const { db } = require('../db');
const { allow } = require('../middleware/auth');
const { audit, wrap, nextNumber, branchScope, HttpError, today } = require('../lib/helpers');
const { daysBetween } = require('../lib/loanMath');

router.get('/', (req, res) => {
  const s = branchScope(req, 'x.branch_id');
  const rows = db.prepare(`
    SELECT x.*, c.first_name, c.last_name, c.client_no, b.name AS branch_name, u.full_name AS assignee
    FROM complaints x LEFT JOIN clients c ON c.id = x.client_id LEFT JOIN branches b ON b.id = x.branch_id LEFT JOIN users u ON u.id = x.assigned_to
    WHERE 1=1 ${s.sql} ORDER BY CASE x.status WHEN 'OPEN' THEN 0 WHEN 'ESCALATED' THEN 1 WHEN 'INVESTIGATING' THEN 2 ELSE 3 END, x.id DESC`).all(...s.params);
  const t = today();
  res.json(rows.map((r) => ({ ...r, age_days: daysBetween(r.received_on, r.resolved_on || t) })));
});

router.post('/', wrap((req, res) => {
  const b = req.body;
  if (!b.category || !b.description) throw new HttpError(400, 'Category and description are required');
  let branchId = b.branch_id || null;
  if (b.client_id) branchId = db.prepare('SELECT branch_id FROM clients WHERE id = ?').get(b.client_id)?.branch_id || branchId;
  const ref = nextNumber('complaints', 'ref_no', 'CMP' + today().slice(0, 4), 5);
  const priority = b.priority || (['HARASSMENT', 'RECOVERY_CONDUCT'].includes(b.category) ? 'HIGH' : 'MEDIUM');
  const info = db.prepare('INSERT INTO complaints (ref_no, client_id, branch_id, category, channel, description, priority, received_on, assigned_to, created_by) VALUES (?,?,?,?,?,?,?,?,?,?)')
    .run(ref, b.client_id || null, branchId, b.category, b.channel || 'WALK_IN', b.description, priority, b.received_on || today(), b.assigned_to || null, req.user.id);
  audit(req, 'CREATE', 'complaint', info.lastInsertRowid, { ref_no: ref, category: b.category });
  res.status(201).json({ id: info.lastInsertRowid, ref_no: ref });
}));

router.put('/:id', allow('MANAGER', 'AUDITOR'), wrap((req, res) => {
  const b = req.body;
  const resolved = b.status === 'RESOLVED' ? today() : null;
  db.prepare('UPDATE complaints SET status = ?, resolution = ?, assigned_to = ?, resolved_on = COALESCE(?, resolved_on) WHERE id = ?')
    .run(b.status, b.resolution || null, b.assigned_to || null, resolved, req.params.id);
  audit(req, 'UPDATE', 'complaint', Number(req.params.id), b);
  res.json({ ok: true });
}));

module.exports = router;

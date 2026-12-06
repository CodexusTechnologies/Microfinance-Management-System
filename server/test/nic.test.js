const test = require('node:test');
const assert = require('node:assert');
const { parseNIC } = require('../src/lib/nic');

test('old format male NIC', () => {
  const r = parseNIC('853400937V');
  assert.strictEqual(r.valid, true);
  assert.strictEqual(r.gender, 'M');
  assert.strictEqual(r.dob, '1985-12-05');
});

test('old format female NIC (day offset by 500)', () => {
  const r = parseNIC('905151234v');
  assert.strictEqual(r.gender, 'F');
  assert.strictEqual(r.dob, '1990-01-15');
});

test('new 12 digit NIC', () => {
  const r = parseNIC('199856001234');
  assert.strictEqual(r.valid, true);
  assert.strictEqual(r.gender, 'F');
  assert.strictEqual(r.dob, '1998-03-01');
  assert.strictEqual(r.format, 'NEW');
});

test('invalid NIC is rejected', () => {
  assert.strictEqual(parseNIC('12345').valid, false);
  assert.strictEqual(parseNIC('199899901234').valid, false);
});

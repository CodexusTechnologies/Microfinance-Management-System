const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const config = require('./config');

fs.mkdirSync(path.dirname(config.dbFile), { recursive: true });
const db = new Database(config.dbFile);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

const schema = `
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS branches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  district TEXT NOT NULL,
  province TEXT NOT NULL,
  address TEXT,
  phone TEXT,
  opened_on TEXT,
  active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  role TEXT NOT NULL CHECK (role IN ('ADMIN','MANAGER','OFFICER','CASHIER','AUDITOR')),
  branch_id INTEGER REFERENCES branches(id),
  password_hash TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'en',
  active INTEGER NOT NULL DEFAULT 1,
  last_login TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS centers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  branch_id INTEGER NOT NULL REFERENCES branches(id),
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  village TEXT,
  gn_division TEXT,
  meeting_day TEXT,
  meeting_time TEXT,
  officer_id INTEGER REFERENCES users(id),
  active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS groups_ (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  center_id INTEGER NOT NULL REFERENCES centers(id),
  name TEXT NOT NULL,
  leader_client_id INTEGER,
  formed_on TEXT
);

CREATE TABLE IF NOT EXISTS clients (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  client_no TEXT UNIQUE NOT NULL,
  branch_id INTEGER NOT NULL REFERENCES branches(id),
  center_id INTEGER REFERENCES centers(id),
  group_id INTEGER REFERENCES groups_(id),
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  name_with_initials TEXT,
  nic TEXT UNIQUE NOT NULL,
  dob TEXT,
  gender TEXT CHECK (gender IN ('F','M')),
  marital_status TEXT,
  phone TEXT,
  address TEXT,
  district TEXT,
  ds_division TEXT,
  gn_division TEXT,
  preferred_language TEXT NOT NULL DEFAULT 'si',
  occupation TEXT,
  business_type TEXT,
  monthly_income REAL NOT NULL DEFAULT 0,
  monthly_expenses REAL NOT NULL DEFAULT 0,
  household_size INTEGER,
  dependents INTEGER,
  samurdhi_beneficiary INTEGER NOT NULL DEFAULT 0,
  external_debt_monthly REAL NOT NULL DEFAULT 0,
  crib_active_facilities INTEGER NOT NULL DEFAULT 0,
  crib_checked_on TEXT,
  kyc_status TEXT NOT NULL DEFAULT 'PENDING' CHECK (kyc_status IN ('PENDING','VERIFIED','REJECTED')),
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','INACTIVE','BLACKLISTED')),
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS loan_products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  methodology TEXT NOT NULL DEFAULT 'GROUP' CHECK (methodology IN ('GROUP','INDIVIDUAL')),
  interest_method TEXT NOT NULL CHECK (interest_method IN ('FLAT','REDUCING')),
  annual_rate REAL NOT NULL,
  frequency TEXT NOT NULL CHECK (frequency IN ('WEEKLY','BIWEEKLY','MONTHLY')),
  min_amount REAL NOT NULL,
  max_amount REAL NOT NULL,
  min_term INTEGER NOT NULL,
  max_term INTEGER NOT NULL,
  processing_fee_pct REAL NOT NULL DEFAULT 0,
  insurance_fee_pct REAL NOT NULL DEFAULT 0,
  late_fee REAL NOT NULL DEFAULT 0,
  grace_days INTEGER NOT NULL DEFAULT 3,
  compulsory_savings REAL NOT NULL DEFAULT 0,
  requires_guarantor INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS loans (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  loan_no TEXT UNIQUE NOT NULL,
  client_id INTEGER NOT NULL REFERENCES clients(id),
  product_id INTEGER NOT NULL REFERENCES loan_products(id),
  branch_id INTEGER NOT NULL REFERENCES branches(id),
  officer_id INTEGER REFERENCES users(id),
  purpose TEXT,
  amount REAL NOT NULL,
  term INTEGER NOT NULL,
  annual_rate REAL NOT NULL,
  interest_method TEXT NOT NULL,
  frequency TEXT NOT NULL,
  processing_fee REAL NOT NULL DEFAULT 0,
  insurance_fee REAL NOT NULL DEFAULT 0,
  installment_amount REAL NOT NULL DEFAULT 0,
  total_interest REAL NOT NULL DEFAULT 0,
  effective_annual_rate REAL NOT NULL DEFAULT 0,
  guarantor_name TEXT,
  guarantor_nic TEXT,
  appraisal_json TEXT,
  risk_score INTEGER,
  status TEXT NOT NULL DEFAULT 'SUBMITTED' CHECK (status IN ('SUBMITTED','APPROVED','REJECTED','ACTIVE','CLOSED','WRITTEN_OFF')),
  applied_on TEXT NOT NULL,
  approved_on TEXT,
  approved_by INTEGER REFERENCES users(id),
  rejection_reason TEXT,
  disbursed_on TEXT,
  disbursed_by INTEGER REFERENCES users(id),
  first_due_on TEXT,
  maturity_on TEXT,
  closed_on TEXT,
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS installments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  loan_id INTEGER NOT NULL REFERENCES loans(id) ON DELETE CASCADE,
  seq INTEGER NOT NULL,
  due_date TEXT NOT NULL,
  principal_due REAL NOT NULL,
  interest_due REAL NOT NULL,
  penalty_due REAL NOT NULL DEFAULT 0,
  principal_paid REAL NOT NULL DEFAULT 0,
  interest_paid REAL NOT NULL DEFAULT 0,
  penalty_paid REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'DUE' CHECK (status IN ('DUE','PARTIAL','PAID')),
  paid_on TEXT,
  UNIQUE (loan_id, seq)
);

CREATE TABLE IF NOT EXISTS repayments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  receipt_no TEXT UNIQUE NOT NULL,
  loan_id INTEGER NOT NULL REFERENCES loans(id),
  amount REAL NOT NULL,
  principal REAL NOT NULL DEFAULT 0,
  interest REAL NOT NULL DEFAULT 0,
  penalty REAL NOT NULL DEFAULT 0,
  channel TEXT NOT NULL DEFAULT 'CASH' CHECK (channel IN ('CASH','BANK','MOBILE','CENTER')),
  reference TEXT,
  paid_on TEXT NOT NULL,
  collected_by INTEGER REFERENCES users(id),
  reversed INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS savings_accounts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  account_no TEXT UNIQUE NOT NULL,
  client_id INTEGER NOT NULL REFERENCES clients(id),
  type TEXT NOT NULL DEFAULT 'COMPULSORY' CHECK (type IN ('COMPULSORY','VOLUNTARY','FIXED')),
  annual_rate REAL NOT NULL DEFAULT 0,
  balance REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  opened_on TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS savings_transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  account_id INTEGER NOT NULL REFERENCES savings_accounts(id),
  type TEXT NOT NULL CHECK (type IN ('DEPOSIT','WITHDRAWAL','INTEREST')),
  amount REAL NOT NULL,
  balance_after REAL NOT NULL,
  txn_date TEXT NOT NULL,
  reference TEXT,
  user_id INTEGER REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS complaints (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ref_no TEXT UNIQUE NOT NULL,
  client_id INTEGER REFERENCES clients(id),
  branch_id INTEGER REFERENCES branches(id),
  category TEXT NOT NULL CHECK (category IN ('HARASSMENT','DISCLOSURE','RECOVERY_CONDUCT','OVERCHARGING','SERVICE','DATA_PRIVACY','OTHER')),
  channel TEXT NOT NULL DEFAULT 'WALK_IN',
  description TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'MEDIUM' CHECK (priority IN ('LOW','MEDIUM','HIGH')),
  status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN','INVESTIGATING','RESOLVED','ESCALATED')),
  resolution TEXT,
  received_on TEXT NOT NULL,
  resolved_on TEXT,
  assigned_to INTEGER REFERENCES users(id),
  created_by INTEGER REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  client_id INTEGER REFERENCES clients(id),
  channel TEXT NOT NULL DEFAULT 'SMS',
  language TEXT NOT NULL DEFAULT 'si',
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'QUEUED',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER REFERENCES users(id),
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  entity_id INTEGER,
  details TEXT,
  ip TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS ix_clients_branch ON clients(branch_id);
CREATE INDEX IF NOT EXISTS ix_loans_client ON loans(client_id);
CREATE INDEX IF NOT EXISTS ix_loans_status ON loans(status);
CREATE INDEX IF NOT EXISTS ix_inst_loan ON installments(loan_id);
CREATE INDEX IF NOT EXISTS ix_inst_due ON installments(due_date, status);
CREATE INDEX IF NOT EXISTS ix_rep_loan ON repayments(loan_id);
`;

db.exec(schema);

const DEFAULT_SETTINGS = {
  org_name: 'Codexus Microfinance Demo Ltd',
  regulator: 'Microfinance and Credit Regulatory Authority of Sri Lanka',
  licence_no: 'MCRA/MF/2026/0001',
  currency: 'LKR',
  max_effective_rate: '35',
  max_debt_service_ratio: '40',
  max_concurrent_lenders: '3',
  max_active_loans_per_client: '1',
  provision_1_30: '1',
  provision_31_90: '25',
  provision_91_180: '50',
  provision_180_plus: '100',
  operating_expense_ratio: '10',
  sms_enabled: '1',
  sms_provider: 'Dialog eSMS',
};

const insertSetting = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) insertSetting.run(k, v);

function getSettings() {
  const rows = db.prepare('SELECT key, value FROM settings').all();
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

function getSetting(key) {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
  return row ? row.value : DEFAULT_SETTINGS[key];
}

module.exports = { db, getSettings, getSetting };

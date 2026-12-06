/**
 * Demo data generator. Creates a realistic Sri Lankan microfinance institution
 * with branches across several provinces, field centers, groups, borrowers,
 * twelve months of lending history, repayments, savings and complaints.
 * Run with: npm run seed  (add --reset to wipe the database first)
 */
const fs = require('fs');
const config = require('./config');

if (process.argv.includes('--reset')) {
  for (const f of [config.dbFile, config.dbFile + '-wal', config.dbFile + '-shm']) if (fs.existsSync(f)) fs.unlinkSync(f);
}

const bcrypt = require('bcryptjs');
const { db } = require('./db');
const svc = require('./lib/loanService');
const { addDays, round2 } = require('./lib/loanMath');
const { today, nextNumber } = require('./lib/helpers');

if (db.prepare('SELECT COUNT(*) c FROM users').get().c > 0) {
  console.log('Database already has data. Run "npm run seed -- --reset" to rebuild it.');
  process.exit(0);
}

let s = 20261206;
const rnd = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
const pick = (a) => a[Math.floor(rnd() * a.length)];
const between = (a, b) => a + Math.floor(rnd() * (b - a + 1));

const BRANCHES = [
  { code: 'BR001', name: 'Kurunegala', district: 'Kurunegala', province: 'North Western', phone: '0372223344' },
  { code: 'BR002', name: 'Anuradhapura', district: 'Anuradhapura', province: 'North Central', phone: '0252224455' },
  { code: 'BR003', name: 'Batticaloa', district: 'Batticaloa', province: 'Eastern', phone: '0652225566' },
  { code: 'BR004', name: 'Jaffna', district: 'Jaffna', province: 'Northern', phone: '0212226677' },
  { code: 'BR005', name: 'Matara', district: 'Matara', province: 'Southern', phone: '0412227788' },
  { code: 'BR006', name: 'Badulla', district: 'Badulla', province: 'Uva', phone: '0552228899' },
];

const VILLAGES = {
  Kurunegala: ['Wariyapola', 'Polgahawela', 'Kuliyapitiya', 'Mawathagama', 'Ibbagamuwa'],
  Anuradhapura: ['Kekirawa', 'Mihintale', 'Thambuttegama', 'Eppawala', 'Galenbindunuwewa'],
  Batticaloa: ['Eravur', 'Kattankudy', 'Valaichchenai', 'Kaluwanchikudy', 'Chenkalady'],
  Jaffna: ['Chavakachcheri', 'Point Pedro', 'Nallur', 'Kopay', 'Karainagar'],
  Matara: ['Akuressa', 'Weligama', 'Dikwella', 'Deniyaya', 'Hakmana'],
  Badulla: ['Bandarawela', 'Hali Ela', 'Passara', 'Welimada', 'Mahiyanganaya'],
};

const SINHALA_F = ['Kumari', 'Nilmini', 'Chandrika', 'Dilani', 'Sandya', 'Anoma', 'Ramani', 'Iresha', 'Thilini', 'Shyamali', 'Kanthi', 'Malani', 'Priyanka', 'Sewwandi', 'Nadeesha', 'Lakmini'];
const SINHALA_M = ['Sunil', 'Nimal', 'Ruwan', 'Chaminda', 'Pradeep', 'Ajith', 'Kasun', 'Saman', 'Lalith', 'Mahesh'];
const SINHALA_L = ['Perera', 'Bandara', 'Herath', 'Wijesinghe', 'Rathnayake', 'Dissanayake', 'Jayasinghe', 'Gunawardena', 'Senanayake', 'Ekanayake', 'Wickramasinghe', 'Karunaratne'];
const TAMIL_F = ['Kalaivani', 'Thevaki', 'Saraswathy', 'Vasanthi', 'Mangaleswari', 'Tharshini', 'Kokila', 'Nirmala', 'Puvaneswari', 'Sumathi'];
const TAMIL_M = ['Sivakumar', 'Rajan', 'Murugan', 'Kumaran', 'Selvarajah', 'Thavarajah'];
const TAMIL_L = ['Sivanesan', 'Kandiah', 'Rasiah', 'Thurairajah', 'Nadarajah', 'Ponnambalam', 'Sinnathamby', 'Arumugam'];
const MUSLIM_F = ['Fathima', 'Rinoza', 'Safna', 'Nusra', 'Hasna', 'Shifana'];
const MUSLIM_L = ['Mohamed', 'Ismail', 'Rizwan', 'Faleel', 'Careem', 'Hanifa'];

const BUSINESS = ['Small grocery', 'Tailoring', 'Dairy cattle', 'Paddy cultivation', 'Vegetable farming', 'Poultry', 'Fish vending', 'Food catering', 'Handloom weaving', 'Coir products', 'Tea smallholding', 'Beauty salon', 'Three wheeler hire', 'Bakery', 'Mat weaving'];
const PURPOSES = { 'Small grocery': 'Stock purchase', Tailoring: 'Buy a new sewing machine', 'Dairy cattle': 'Purchase a milking cow', 'Paddy cultivation': 'Maha season cultivation costs', 'Vegetable farming': 'Seeds, fertilizer and drip irrigation', Poultry: 'Expand layer poultry unit', 'Fish vending': 'Cool box and daily stock', 'Food catering': 'Kitchen equipment', 'Handloom weaving': 'Yarn and loom repairs', 'Coir products': 'Raw coir fibre stock', 'Tea smallholding': 'Fertilizer and replanting', 'Beauty salon': 'Salon chair and products', 'Three wheeler hire': 'Vehicle repairs', Bakery: 'Oven upgrade', 'Mat weaving': 'Reed and dye purchase' };

function makeNic(gender, birthYear) {
  let day = between(1, 365);
  if (gender === 'F') day += 500;
  if (rnd() < 0.5 && birthYear < 2000) {
    return `${String(birthYear).slice(2)}${String(day).padStart(3, '0')}${String(between(1000, 9999))}${pick(['V', 'V', 'V', 'X'])}`;
  }
  return `${birthYear}${String(day).padStart(3, '0')}${String(between(10000, 99999))}`;
}

const T = today();
console.log('Seeding Codexus MMS demo data as at', T);

const seed = db.transaction(() => {
  const branchIds = BRANCHES.map((b) => db.prepare('INSERT INTO branches (code, name, district, province, address, phone, opened_on) VALUES (?,?,?,?,?,?,?)')
    .run(b.code, b.name, b.district, b.province, `No. ${between(10, 250)}, Main Street, ${b.name}`, b.phone, addDays(T, -between(900, 2500))).lastInsertRowid);

  const hash = (p) => bcrypt.hashSync(p, 8);
  const addUser = (username, full_name, role, branch_id, pw) => db.prepare('INSERT INTO users (username, full_name, email, phone, role, branch_id, password_hash) VALUES (?,?,?,?,?,?,?)')
    .run(username, full_name, `${username.replace(/\./g, '_')}@codexusmfi.lk`, '07' + between(10000000, 89999999), role, branch_id, hash(pw)).lastInsertRowid;

  const admin = addUser('admin', 'Dinesh Fernando', 'ADMIN', null, 'Admin@123');
  addUser('auditor', 'Shirani Abeysekara', 'AUDITOR', null, 'Auditor@123');
  const staff = {};
  const officerNames = [['Ruwan Kumara', 'Nadeeka Silva'], ['Asanka Rajapaksha', 'Hiruni Weerasinghe'], ['Yoganathan Prabu', 'Fathima Rifka'], ['Sivakumar Kajan', 'Tharsika Mahendran'], ['Isuru Liyanage', 'Dulani Gamage'], ['Chathura Ratnayake', 'Kavindi Senevirathna']];
  const managerNames = ['Priyantha Jayawardena', 'Kumudu Seneviratne', 'Mohamed Nizam', 'Ananthan Sriskandarajah', 'Thushari Wickramaarachchi', 'Bandula Karunathilake'];
  BRANCHES.forEach((b, i) => {
    const key = b.name.toLowerCase();
    staff[i] = {
      manager: addUser(`manager.${key}`, managerNames[i], 'MANAGER', branchIds[i], 'Manager@123'),
      cashier: addUser(`cashier.${key}`, `${pick(SINHALA_F)} ${pick(SINHALA_L)}`, 'CASHIER', branchIds[i], 'Cashier@123'),
      officers: officerNames[i].map((n, k) => addUser(`officer${k + 1}.${key}`, n, 'OFFICER', branchIds[i], 'Officer@123')),
    };
  });

  const products = [
    ['DGL', 'Diriya Group Loan', 'Weekly group loan for women micro entrepreneurs with joint liability within a five member group.', 'GROUP', 'FLAT', 12.5, 'WEEKLY', 20000, 150000, 26, 52, 1, 0.5, 100, 3, 100, 0],
    ['KSL', 'Kantha Shakthi Loan', 'Reducing balance weekly loan for women who graduate from the first group cycle.', 'GROUP', 'REDUCING', 24, 'WEEKLY', 50000, 300000, 26, 78, 1, 0.5, 150, 3, 150, 0],
    ['IBL', 'Isuru Business Loan', 'Individual monthly loan for growing micro and small enterprises, guarantor required.', 'INDIVIDUAL', 'REDUCING', 24, 'MONTHLY', 100000, 1000000, 12, 36, 1, 0.5, 500, 5, 0, 1],
    ['GSL', 'Govi Saviya Agriculture Loan', 'Monthly loan for paddy, vegetable and dairy farmers aligned to Yala and Maha seasons.', 'INDIVIDUAL', 'REDUCING', 22, 'MONTHLY', 50000, 500000, 6, 24, 1, 0.5, 300, 7, 0, 1],
    ['SEL', 'Sahana Emergency Loan', 'Fast fortnightly loan for health, education and household emergencies.', 'GROUP', 'FLAT', 12, 'BIWEEKLY', 10000, 50000, 12, 26, 1, 0, 50, 3, 0, 0],
  ];
  const productIds = products.map((p) => db.prepare(`INSERT INTO loan_products (code, name, description, methodology, interest_method, annual_rate, frequency, min_amount, max_amount, min_term, max_term,
    processing_fee_pct, insurance_fee_pct, late_fee, grace_days, compulsory_savings, requires_guarantor) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(...p).lastInsertRowid);

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const clients = [];
  BRANCHES.forEach((b, bi) => {
    const villages = VILLAGES[b.name];
    for (let ci = 0; ci < 3; ci++) {
      const village = villages[ci];
      const officer = staff[bi].officers[ci % 2];
      const centerCode = nextNumber('centers', 'code', 'CT', 4);
      const centerId = db.prepare('INSERT INTO centers (branch_id, code, name, village, gn_division, meeting_day, meeting_time, officer_id) VALUES (?,?,?,?,?,?,?,?)')
        .run(branchIds[bi], centerCode, `${village} Center`, village, `${village} ${between(100, 600)}`, pick(days), pick(['08:30', '09:00', '15:30', '16:00']), officer).lastInsertRowid;
      const groupNames = ['Sisila', 'Pubudu', 'Udaya', 'Saviya'];
      for (let gi = 0; gi < 2; gi++) {
        const groupId = db.prepare('INSERT INTO groups_ (center_id, name, formed_on) VALUES (?,?,?)').run(centerId, `${groupNames[(ci + gi) % 4]} Group ${gi + 1}`, addDays(T, -between(300, 700))).lastInsertRowid;
        for (let m = 0; m < 5; m++) {
          const tamil = ['Batticaloa', 'Jaffna'].includes(b.name);
          const muslim = b.name === 'Batticaloa' && rnd() < 0.35;
          const gender = rnd() < 0.86 ? 'F' : 'M';
          const first = muslim ? pick(MUSLIM_F) : tamil ? (gender === 'F' ? pick(TAMIL_F) : pick(TAMIL_M)) : gender === 'F' ? pick(SINHALA_F) : pick(SINHALA_M);
          const last = muslim ? pick(MUSLIM_L) : tamil ? pick(TAMIL_L) : pick(SINHALA_L);
          const g = muslim ? 'F' : gender;
          const by = between(1965, 2001);
          let nic = makeNic(g, by);
          while (db.prepare('SELECT 1 FROM clients WHERE nic=?').get(nic)) nic = makeNic(g, by);
          const parsed = require('./lib/nic').parseNIC(nic);
          const business = pick(BUSINESS);
          const income = between(45, 160) * 1000;
          const clientNo = nextNumber('clients', 'client_no', 'CL', 6);
          const id = db.prepare(`INSERT INTO clients (client_no, branch_id, center_id, group_id, first_name, last_name, name_with_initials, nic, dob, gender, marital_status, phone, address, district,
            ds_division, gn_division, preferred_language, occupation, business_type, monthly_income, monthly_expenses, household_size, dependents, samurdhi_beneficiary, external_debt_monthly,
            crib_active_facilities, crib_checked_on, kyc_status, created_by, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
            clientNo, branchIds[bi], centerId, groupId, first, last, `${first[0]}. ${last}`, nic, parsed.dob, g, pick(['Married', 'Married', 'Married', 'Widowed', 'Single']),
            '07' + pick(['0', '1', '2', '4', '5', '6', '7', '8']) + between(1000000, 9999999), `${between(1, 400)}, ${village} Road, ${village}`, b.district, village, `${village} ${between(100, 600)}`,
            tamil || muslim ? 'ta' : 'si', business, business, income, Math.round(income * (0.45 + rnd() * 0.25)), between(3, 6), between(1, 4), rnd() < 0.3 ? 1 : 0,
            rnd() < 0.6 ? between(0, 12) * 1000 : 0, between(0, 2), addDays(T, -between(20, 400)), rnd() < 0.94 ? 'VERIFIED' : 'PENDING', officer, addDays(T, -between(380, 700)) + ' 09:00:00'
          ).lastInsertRowid;
          clients.push({ id, bi, officer, business, center: centerId });
          if (m === 0) db.prepare('UPDATE groups_ SET leader_client_id=? WHERE id=?').run(id, groupId);
        }
      }
    }
  });

  // Loan history
  const product = (id) => db.prepare('SELECT * FROM loan_products WHERE id=?').get(id);
  let loanCount = 0;
  for (const c of clients) {
    const client = db.prepare('SELECT * FROM clients WHERE id=?').get(c.id);
    const roll = rnd();
    let pid;
    if (c.business.match(/Paddy|Vegetable|Dairy|Tea/)) pid = roll < 0.6 ? productIds[3] : productIds[0];
    else if (roll < 0.45) pid = productIds[0];
    else if (roll < 0.7) pid = productIds[1];
    else if (roll < 0.85) pid = productIds[2];
    else pid = productIds[4];
    const p = product(pid);
    const amount = Math.round((p.min_amount + rnd() * (p.max_amount - p.min_amount) * 0.6) / 5000) * 5000;
    const term = p.frequency === 'MONTHLY' ? pick([6, 12, 12, 18, 24].filter((t) => t >= p.min_term && t <= p.max_term)) : p.frequency === 'WEEKLY' ? pick([26, 39, 52].filter((t) => t >= p.min_term && t <= p.max_term)) : pick([12, 18, 26]);
    const user = { id: c.officer, role: 'OFFICER' };
    // relax affordability for demo history: create directly through the service
    let out;
    try {
      out = svc.createApplication({ client, product: p, amount, term, purpose: PURPOSES[c.business], guarantor_name: p.requires_guarantor ? `${pick(SINHALA_M)} ${pick(SINHALA_L)}` : null, guarantor_nic: p.requires_guarantor ? makeNic('M', between(1965, 1990)) : null, user });
    } catch (e) {
      continue;
    }
    loanCount += 1;
    const ageDays = between(-5, 330);
    const applied = addDays(T, -ageDays - 7);
    db.prepare('UPDATE loans SET applied_on=?, created_at=? WHERE id=?').run(applied, applied + ' 10:00:00', out.id);

    const fate = rnd();
    const mgr = { id: staff[c.bi].manager, role: 'MANAGER' };
    if (ageDays < 0) continue; // fresh applications stay in the pipeline
    if (fate < 0.04) { svc.approve(db.prepare('SELECT * FROM loans WHERE id=?').get(out.id), mgr, 'REJECT', 'Debt service ratio above policy after CRIB review'); continue; }
    svc.approve(db.prepare('SELECT * FROM loans WHERE id=?').get(out.id), mgr, 'APPROVE');
    db.prepare('UPDATE loans SET approved_on=? WHERE id=?').run(addDays(applied, 2), out.id);
    if (ageDays < 3) continue; // approved, awaiting disbursement
    const disbDate = addDays(T, -ageDays);
    svc.disburse(db.prepare('SELECT * FROM loans WHERE id=?').get(out.id), { id: staff[c.bi].cashier, role: 'CASHIER' }, disbDate);

    // Simulate repayment behaviour
    const behaviour = rnd();
    const profile = behaviour < 0.8 ? 'GOOD' : behaviour < 0.92 ? 'LATE' : 'DEFAULT';
    const stopAt = between(2, 12);
    const loan = db.prepare('SELECT * FROM loans WHERE id=?').get(out.id);
    const insts = db.prepare('SELECT * FROM installments WHERE loan_id=? ORDER BY seq').all(loan.id);
    let carry = 0;
    for (const ins of insts) {
      if (ins.due_date >= T) break;
      if (profile === 'DEFAULT' && ins.seq > stopAt) break;
      let pay = round2(ins.principal_due + ins.interest_due);
      if (profile === 'LATE' && rnd() < 0.3) { carry += pay; continue; }
      pay = round2(pay + carry);
      carry = 0;
      const outstanding = db.prepare("SELECT SUM(principal_due+interest_due+penalty_due-principal_paid-interest_paid-penalty_paid) v FROM installments WHERE loan_id=?").get(loan.id).v;
      pay = Math.min(pay, round2(outstanding));
      if (pay <= 0) break;
      const date = addDays(ins.due_date, profile === 'GOOD' ? between(0, 1) : between(0, 9));
      const current = db.prepare('SELECT * FROM loans WHERE id=?').get(loan.id);
      if (current.status !== 'ACTIVE') break;
      svc.repay(current, pay, { channel: pick(['CENTER', 'CENTER', 'CENTER', 'CASH', 'BANK', 'MOBILE']), date: date > T ? T : date, userId: c.officer });
    }
  }

  // Savings activity on compulsory accounts
  const accounts = db.prepare('SELECT * FROM savings_accounts').all();
  for (const a of accounts) {
    let bal = 0;
    const n = between(6, 30);
    for (let k = 0; k < n; k++) {
      const amt = pick([100, 150, 200, 250, 500]);
      bal = round2(bal + amt);
      db.prepare("INSERT INTO savings_transactions (account_id, type, amount, balance_after, txn_date, reference, user_id) VALUES (?, 'DEPOSIT', ?, ?, ?, 'Center meeting deposit', ?)").run(a.id, amt, bal, addDays(a.opened_on, k * 7), admin);
    }
    db.prepare('UPDATE savings_accounts SET balance=? WHERE id=?').run(bal, a.id);
  }

  // Complaints register
  const cats = [['HARASSMENT', 'Client reports that a recovery agent visited her home after 7 pm and spoke loudly in front of neighbours.'], ['DISCLOSURE', 'Client says the total interest amount was not explained in Sinhala before signing.'], ['OVERCHARGING', 'Client disputes a late fee charged while she paid on the meeting day.'], ['SERVICE', 'Receipt was not issued at the center meeting.'], ['RECOVERY_CONDUCT', 'Group members were pressured to pay a defaulted member installment.'], ['DATA_PRIVACY', 'Client received an SMS meant for another borrower.'], ['SERVICE', 'Disbursement was delayed by two weeks after approval.']];
  cats.forEach(([cat, desc], i) => {
    const c = pick(clients);
    const recv = addDays(T, -between(1, 60));
    const resolved = i % 3 === 0 ? null : addDays(recv, between(2, 10));
    db.prepare('INSERT INTO complaints (ref_no, client_id, branch_id, category, channel, description, priority, status, resolution, received_on, resolved_on, assigned_to, created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)').run(
      nextNumber('complaints', 'ref_no', 'CMP' + T.slice(0, 4), 5), c.id, branchIds[c.bi], cat, pick(['WALK_IN', 'HOTLINE', 'CENTER_MEETING', 'LETTER']), desc,
      ['HARASSMENT', 'RECOVERY_CONDUCT'].includes(cat) ? 'HIGH' : 'MEDIUM', resolved && resolved <= T ? 'RESOLVED' : i % 2 ? 'INVESTIGATING' : 'OPEN',
      resolved && resolved <= T ? 'Investigated with the branch manager, staff counselled and client informed of the outcome.' : null, recv, resolved && resolved <= T ? resolved : null, staff[c.bi].manager, admin
    );
  });
  return loanCount;
});

const n = seed();
const eod = svc.runEndOfDay();
console.log(`Done. ${n} loan applications generated, ${eod.lateFeesApplied} late fees applied.`);
console.log('Sign in with admin / Admin@123');

/**
 * Sri Lanka National Identity Card (NIC) parser.
 * Old format: 9 digits followed by V or X, for example 856451234V
 * New format: 12 digits, for example 198564501234
 * The day of year field is offset by 500 for women.
 */

function isLeap(y) {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

function parseNIC(input) {
  if (!input) return { valid: false, error: 'NIC is required' };
  const nic = String(input).trim().toUpperCase();
  let year;
  let days;
  if (/^\d{9}[VX]$/.test(nic)) {
    year = 1900 + Number(nic.slice(0, 2));
    days = Number(nic.slice(2, 5));
  } else if (/^\d{12}$/.test(nic)) {
    year = Number(nic.slice(0, 4));
    days = Number(nic.slice(4, 7));
  } else {
    return { valid: false, error: 'NIC must be 9 digits with V or X, or 12 digits' };
  }

  let gender = 'M';
  if (days > 500) {
    gender = 'F';
    days -= 500;
  }
  if (days < 1 || days > 366) return { valid: false, error: 'NIC contains an invalid day of year' };

  // Sri Lankan NIC numbering treats every year as having 29 February (day 60).
  const monthDays = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  let m = 0;
  let d = days;
  while (m < 12 && d > monthDays[m]) {
    d -= monthDays[m];
    m += 1;
  }
  if (m === 1 && d === 29 && !isLeap(year)) {
    m = 2;
    d = 1;
  }
  const dob = `${year}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const format = nic.length === 10 ? 'OLD' : 'NEW';
  return { valid: true, nic, format, dob, gender, year };
}

function ageOn(dob, onDate) {
  const a = new Date(dob);
  const b = new Date(onDate);
  let age = b.getUTCFullYear() - a.getUTCFullYear();
  if (b.getUTCMonth() < a.getUTCMonth() || (b.getUTCMonth() === a.getUTCMonth() && b.getUTCDate() < a.getUTCDate())) age -= 1;
  return age;
}

module.exports = { parseNIC, ageOn };

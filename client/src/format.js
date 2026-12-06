export const money = (n, d = 2) =>
  'Rs. ' + Number(n || 0).toLocaleString('en-LK', { minimumFractionDigits: d, maximumFractionDigits: d });

export const compact = (n) => {
  const v = Number(n || 0);
  if (Math.abs(v) >= 1e9) return 'Rs. ' + (v / 1e9).toFixed(2) + 'bn';
  if (Math.abs(v) >= 1e6) return 'Rs. ' + (v / 1e6).toFixed(2) + 'mn';
  if (Math.abs(v) >= 1e3) return 'Rs. ' + (v / 1e3).toFixed(1) + 'k';
  return 'Rs. ' + v.toFixed(0);
};

export const pct = (n) => Number(n || 0).toFixed(2) + '%';
export const num = (n) => Number(n || 0).toLocaleString('en-LK');
export const date = (s) => (s ? new Date(s.length === 10 ? s + 'T00:00:00' : s).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '');
export const datetime = (s) => (s ? new Date(s.replace(' ', 'T')).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '');
export const monthLabel = (m) => new Date(m + '-01T00:00:00').toLocaleDateString('en-GB', { month: 'short', year: '2-digit' });

export const BUCKET_LABEL = { CURRENT: 'Current', '1_30': '1 to 30 days', '31_60': '31 to 60 days', '61_90': '61 to 90 days', '91_180': '91 to 180 days', '180_PLUS': 'Over 180 days' };
export const FREQ = { WEEKLY: 'Weekly', BIWEEKLY: 'Fortnightly', MONTHLY: 'Monthly' };
export const ROLE = { ADMIN: 'Administrator', MANAGER: 'Branch Manager', OFFICER: 'Credit Officer', CASHIER: 'Cashier', AUDITOR: 'Auditor' };

export const DISTRICTS = ['Ampara', 'Anuradhapura', 'Badulla', 'Batticaloa', 'Colombo', 'Galle', 'Gampaha', 'Hambantota', 'Jaffna', 'Kalutara', 'Kandy', 'Kegalle', 'Kilinochchi', 'Kurunegala', 'Mannar', 'Matale', 'Matara', 'Monaragala', 'Mullaitivu', 'Nuwara Eliya', 'Polonnaruwa', 'Puttalam', 'Ratnapura', 'Trincomalee', 'Vavuniya'];
export const PROVINCES = ['Central', 'Eastern', 'North Central', 'North Western', 'Northern', 'Sabaragamuwa', 'Southern', 'Uva', 'Western'];

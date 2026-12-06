const path = require('path');

module.exports = {
  port: Number(process.env.PORT || 4000),
  jwtSecret: process.env.JWT_SECRET || 'change_this_secret_in_production',
  jwtExpiry: process.env.JWT_EXPIRY || '12h',
  dbFile: process.env.DB_FILE || path.join(__dirname, '..', 'data', 'mms.db'),
  clientDist: process.env.CLIENT_DIST || path.join(__dirname, '..', '..', 'client', 'dist'),
  // Business day override, useful for demos and testing (YYYY-MM-DD)
  businessDate: process.env.BUSINESS_DATE || null,
};

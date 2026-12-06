const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const config = require('./config');
const { db } = require('./db');
const { authenticate } = require('./middleware/auth');

const app = express();
app.set('trust proxy', 1);
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors());
app.use(express.json({ limit: '1mb' }));
if (process.env.NODE_ENV !== 'test') app.use(morgan('tiny'));

app.get('/api/health', (req, res) => {
  const ok = db.prepare('SELECT 1 AS ok').get().ok === 1;
  res.json({ status: ok ? 'ok' : 'degraded', service: 'Codexus MMS', version: require('../package.json').version });
});

app.use('/api/auth', require('./routes/auth'));
app.use('/api', authenticate);
app.use('/api/admin', require('./routes/admin'));
app.use('/api/clients', require('./routes/clients'));
app.use('/api/products', require('./routes/products'));
app.use('/api/loans', require('./routes/loans'));
app.use('/api/savings', require('./routes/savings'));
app.use('/api/complaints', require('./routes/complaints'));
app.use('/api/reports', require('./routes/reports'));

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

// Serve the built web app in production
if (fs.existsSync(config.clientDist)) {
  app.use(express.static(config.clientDist));
  app.get('*', (req, res) => res.sendFile(path.join(config.clientDist, 'index.html')));
}

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const status = err.status || (String(err.message).includes('UNIQUE') ? 409 : 500);
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 ? 'Unexpected server error' : err.message });
});

if (require.main === module) {
  app.listen(config.port, () => console.log(`Codexus MMS API listening on http://localhost:${config.port}`));
}

module.exports = app;

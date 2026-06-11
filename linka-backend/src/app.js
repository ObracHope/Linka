const express = require('express');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const v1Routes = require('./routes/v1');
const webhookRoutes = require('./routes/webhooks');
const errorHandler = require('./middleware/errorHandler');
const { ensureUploadDir } = require('./services/storageService');

ensureUploadDir();

const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN || '*', credentials: true }));
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

app.use(
  rateLimit({
    windowMs: 60 * 1000,
    max: 100,
    message: { success: false, message: 'Too many requests' },
  })
);

app.get('/health', (_req, res) => {
  res.json({ success: true, message: 'LINKA API is healthy' });
});

app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

app.use('/api/v1', v1Routes);
app.use('/webhooks', webhookRoutes);

app.use((_req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

app.use(errorHandler);

module.exports = app;

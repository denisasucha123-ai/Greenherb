const path = require('path');
require('express-async-errors');
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const swaggerUi = require('swagger-ui-express');
const YAML = require('yamljs');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const herbRoutes = require('./routes/herbs');
const planRoutes = require('./routes/plans');
const batchRoutes = require('./routes/batches');
const taskRoutes = require('./routes/tasks');
const measurementRoutes = require('./routes/measurements');
const alertRoutes = require('./routes/alerts');
const reportRoutes = require('./routes/reports');
const auditRoutes = require('./routes/audit');

const app = express();
const port = process.env.PORT || 3000;
const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/greenherb';

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

const openApiPath = path.join(__dirname, '..', 'openapi.yaml');
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(YAML.load(openApiPath)));

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/herbs', herbRoutes);
app.use('/api/plans', planRoutes);
app.use('/api/batches', batchRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/measurements', measurementRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/audit-logs', auditRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'GREENHERB API' });
});

app.use((err, req, res, next) => {
  console.error(err);
  const status = err.name === 'ValidationError' || err.name === 'CastError' || err.message?.includes('require') ? 400 : err.status || 500;
  res.status(status).json({ message: err.message || 'Unexpected server error' });
});

mongoose
  .connect(mongoUri)
  .then(() => {
    app.listen(port, () => {
      console.log(`GREENHERB running at http://localhost:${port}`);
    });
  })
  .catch((error) => {
    console.error('MongoDB connection failed:', error.message);
    process.exit(1);
  });

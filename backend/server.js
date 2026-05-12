const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const dotenv = require('dotenv');
const fs = require('fs');
const path = require('path');
const pool = require('./config/database');

const authRoutes = require('./routes/auth');
const medicosRoutes = require('./routes/medicos');
const citasRoutes = require('./routes/citas');
const especialidadesRoutes = require('./routes/especialidades');
const adminRoutes = require('./routes/admin');
const medicoRoutes = require('./routes/medico');

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || 'http://127.0.0.1:5500',
    credentials: false
  })
);
app.use(bodyParser.json());
app.use(express.urlencoded({ extended: true }));

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    return res.json({ status: 'ok', service: 'clinica-citas-backend' });
  } catch (error) {
    return res.status(500).json({ status: 'error', db: 'unreachable', error: error.message });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/medicos', medicosRoutes);
app.use('/api/citas', citasRoutes);
app.use('/api/especialidades', especialidadesRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/medico', medicoRoutes);

app.use((req, res) => {
  return res.status(404).json({ message: `Ruta no encontrada: ${req.originalUrl}` });
});

app.use((err, _req, res, _next) => {
  const logPath = path.join(__dirname, 'logs', 'errors.log');
  const payload = `[${new Date().toISOString()}] ${err.stack || err.message}\n`;
  fs.appendFile(logPath, payload, () => {});
  return res.status(500).json({ message: 'Error interno del servidor.' });
});

app.listen(PORT, () => {
  console.log(`Backend activo en http://localhost:${PORT}`);
});

const express = require('express');
const pool = require('../config/database');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

router.get('/', authMiddleware, async (_req, res) => {
  try {
    const [rows] = await pool.query('SELECT id_especialidad, nombre, descripcion FROM especialidades ORDER BY nombre');
    return res.json({ especialidades: rows });
  } catch (error) {
    return res.status(500).json({ message: 'Error al listar especialidades.', error: error.message });
  }
});

module.exports = router;

const express = require('express');
const pool = require('../config/database');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);

const verificarMedico = async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT rol FROM usuarios WHERE id_usuario = ?', [req.user.id_usuario]);
    if (rows.length === 0 || rows[0].rol !== 'medico') {
      return res.status(403).json({ message: 'Acceso denegado. Solo medicos.' });
    }
    return next();
  } catch (error) {
    return res.status(500).json({ message: 'Error en validacion de medico.', error: error.message });
  }
};

router.use(verificarMedico);

router.get('/mis-citas', async (req, res) => {
  try {
    const [medicoRows] = await pool.query('SELECT id_medico FROM medicos WHERE id_usuario = ?', [req.user.id_usuario]);

    if (medicoRows.length === 0) {
      return res.status(404).json({ message: 'No tienes perfil de medico.' });
    }

    const id_medico = medicoRows[0].id_medico;

    const [rows] = await pool.query(
      `SELECT c.id_cita, c.id_usuario, c.fecha, c.hora, c.estado, c.motivo_consulta, c.notas,
              u.nombre AS paciente_nombre, u.correo AS paciente_correo, u.telefono AS paciente_telefono
       FROM citas c
       INNER JOIN usuarios u ON u.id_usuario = c.id_usuario
       WHERE c.id_medico = ?
       ORDER BY c.fecha DESC, c.hora DESC`,
      [id_medico]
    );

    return res.json({ citas: rows });
  } catch (error) {
    return res.status(500).json({ message: 'Error al obtener mis citas.', error: error.message });
  }
});

router.put('/cita-completada/:id', async (req, res) => {
  try {
    const [medicoRows] = await pool.query('SELECT id_medico FROM medicos WHERE id_usuario = ?', [req.user.id_usuario]);

    if (medicoRows.length === 0) {
      return res.status(404).json({ message: 'No tienes perfil de medico.' });
    }

    const [rows] = await pool.query(
      `UPDATE citas
       SET estado = 'completada', updated_at = CURRENT_TIMESTAMP
       WHERE id_cita = ? AND id_medico = ?`,
      [req.params.id, medicoRows[0].id_medico]
    );

    if (rows.affectedRows === 0) {
      return res.status(404).json({ message: 'Cita no encontrada.' });
    }

    return res.json({ message: 'Cita marcada como completada.' });
  } catch (error) {
    return res.status(500).json({ message: 'Error al actualizar cita.', error: error.message });
  }
});

module.exports = router;

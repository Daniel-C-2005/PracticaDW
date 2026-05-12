const { validationResult } = require('express-validator');
const pool = require('../config/database');

const dayMap = {
  0: 'domingo',
  1: 'lunes',
  2: 'martes',
  3: 'miercoles',
  4: 'jueves',
  5: 'viernes',
  6: 'sabado'
};

const toDateOnly = (date) => new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));

const isDateInAllowedRange = (dateString) => {
  const requested = toDateOnly(new Date(`${dateString}T00:00:00Z`));
  const today = toDateOnly(new Date());
  const max = new Date(today);
  max.setUTCDate(max.getUTCDate() + 30);
  return requested >= today && requested <= max;
};

const isWithinDoctorSchedule = async (conn, id_medico, fecha, hora) => {
  const date = new Date(`${fecha}T00:00:00Z`);
  const dayName = dayMap[date.getUTCDay()];

  if (dayName === 'domingo') {
    return false;
  }

  const [rows] = await conn.query(
    `SELECT hora_inicio, hora_fin
     FROM horarios_medicos
     WHERE id_medico = ? AND dia_semana = ? AND estado = 'activo'`,
    [id_medico, dayName]
  );

  const hourToCompare = String(hora).slice(0, 8);

  return rows.some((r) => {
    const start = String(r.hora_inicio).slice(0, 8);
    const end = String(r.hora_fin).slice(0, 8);
    return hourToCompare >= start && hourToCompare < end;
  });
};

exports.getMisCitas = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT c.id_cita, c.fecha, c.hora, c.estado, c.motivo_consulta, c.notas,
              m.id_medico, m.nombre AS medico_nombre, m.especialidad
       FROM citas c
       INNER JOIN medicos m ON m.id_medico = c.id_medico
       WHERE c.id_usuario = ?
       ORDER BY c.fecha DESC, c.hora DESC`,
      [req.user.id_usuario]
    );

    return res.json({ citas: rows });
  } catch (error) {
    return res.status(500).json({ message: 'Error al obtener citas.', error: error.message });
  }
};

exports.getCitaById = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT c.id_cita, c.id_usuario, c.id_medico, c.fecha, c.hora, c.estado, c.motivo_consulta, c.notas,
              m.nombre AS medico_nombre, m.especialidad
       FROM citas c
       INNER JOIN medicos m ON m.id_medico = c.id_medico
       WHERE c.id_cita = ? AND c.id_usuario = ?`,
      [req.params.id, req.user.id_usuario]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Cita no encontrada.' });
    }

    return res.json({ cita: rows[0] });
  } catch (error) {
    return res.status(500).json({ message: 'Error al obtener cita.', error: error.message });
  }
};

exports.crearCita = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { id_medico, fecha, hora, motivo_consulta, notas } = req.body;

  if (!isDateInAllowedRange(fecha)) {
    return res.status(400).json({ message: 'La fecha debe estar entre hoy y los proximos 30 dias.' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [medicoRows] = await conn.query(
      'SELECT id_medico, estado FROM medicos WHERE id_medico = ? FOR UPDATE',
      [id_medico]
    );

    if (medicoRows.length === 0 || medicoRows[0].estado !== 'activo') {
      await conn.rollback();
      return res.status(400).json({ message: 'Medico no disponible para citas.' });
    }

    const isScheduleValid = await isWithinDoctorSchedule(conn, id_medico, fecha, hora);
    if (!isScheduleValid) {
      await conn.rollback();
      return res.status(400).json({ message: 'La hora seleccionada esta fuera del horario del medico.' });
    }

    const [duplicatePatient] = await conn.query(
      `SELECT id_cita
       FROM citas
       WHERE id_usuario = ? AND fecha = ? AND hora = ? AND estado IN ('pendiente', 'confirmada')
       FOR UPDATE`,
      [req.user.id_usuario, fecha, hora]
    );

    if (duplicatePatient.length > 0) {
      await conn.rollback();
      return res.status(409).json({ message: 'Ya tienes una cita reservada en esa fecha y hora.' });
    }

    const [occupiedSlot] = await conn.query(
      `SELECT id_cita
       FROM citas
       WHERE id_medico = ? AND fecha = ? AND hora = ? AND estado IN ('pendiente', 'confirmada')
       FOR UPDATE`,
      [id_medico, fecha, hora]
    );

    if (occupiedSlot.length > 0) {
      await conn.rollback();
      return res.status(409).json({ message: 'La hora seleccionada ya esta ocupada.' });
    }

    const [insertResult] = await conn.query(
      `INSERT INTO citas (id_usuario, id_medico, fecha, hora, estado, motivo_consulta, notas)
       VALUES (?, ?, ?, ?, 'confirmada', ?, ?)`,
      [req.user.id_usuario, id_medico, fecha, hora, motivo_consulta || null, notas || null]
    );

    await conn.commit();

    const [createdRows] = await conn.query(
      `SELECT c.id_cita, c.fecha, c.hora, c.estado, c.motivo_consulta, c.notas,
              m.nombre AS medico_nombre, m.especialidad
       FROM citas c
       INNER JOIN medicos m ON m.id_medico = c.id_medico
       WHERE c.id_cita = ?`,
      [insertResult.insertId]
    );

    return res.status(201).json({ message: 'Cita confirmada.', cita: createdRows[0] });
  } catch (error) {
    await conn.rollback();
    return res.status(500).json({ message: 'Error al crear la cita.', error: error.message });
  } finally {
    conn.release();
  }
};

exports.actualizarCita = async (req, res) => {
  const { estado, motivo_consulta, notas } = req.body;

  try {
    const [rows] = await pool.query(
      `UPDATE citas
       SET estado = COALESCE(?, estado),
           motivo_consulta = COALESCE(?, motivo_consulta),
           notas = COALESCE(?, notas),
           updated_at = CURRENT_TIMESTAMP
       WHERE id_cita = ? AND id_usuario = ?`,
      [estado || null, motivo_consulta || null, notas || null, req.params.id, req.user.id_usuario]
    );

    if (rows.affectedRows === 0) {
      return res.status(404).json({ message: 'Cita no encontrada o sin cambios.' });
    }

    return res.json({ message: 'Cita actualizada correctamente.' });
  } catch (error) {
    return res.status(500).json({ message: 'Error al actualizar cita.', error: error.message });
  }
};

exports.cancelarCita = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `UPDATE citas
       SET estado = 'cancelada', updated_at = CURRENT_TIMESTAMP
       WHERE id_cita = ? AND id_usuario = ? AND estado IN ('pendiente', 'confirmada')`,
      [req.params.id, req.user.id_usuario]
    );

    if (rows.affectedRows === 0) {
      return res.status(404).json({ message: 'Cita no encontrada o no cancelable.' });
    }

    return res.json({ message: 'Cita cancelada correctamente.' });
  } catch (error) {
    return res.status(500).json({ message: 'Error al cancelar cita.', error: error.message });
  }
};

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

const generateSlots = (startTime, endTime, intervalMinutes) => {
  const slots = [];

  const [startHour, startMinute] = startTime.split(':').map(Number);
  const [endHour, endMinute] = endTime.split(':').map(Number);

  let current = startHour * 60 + startMinute;
  const end = endHour * 60 + endMinute;

  while (current + intervalMinutes <= end) {
    const hour = String(Math.floor(current / 60)).padStart(2, '0');
    const minute = String(current % 60).padStart(2, '0');
    slots.push(`${hour}:${minute}:00`);
    current += intervalMinutes;
  }

  return slots;
};

exports.getMedicos = async (_req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id_medico, nombre, especialidad, telefono, correo, descripcion, estado
       FROM medicos
       WHERE estado = 'activo'
       ORDER BY nombre ASC`
    );

    return res.json({ medicos: rows });
  } catch (error) {
    return res.status(500).json({ message: 'Error al listar medicos.', error: error.message });
  }
};

exports.getMedicoById = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id_medico, nombre, especialidad, telefono, correo, descripcion, estado
       FROM medicos WHERE id_medico = ?`,
      [req.params.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Medico no encontrado.' });
    }

    return res.json({ medico: rows[0] });
  } catch (error) {
    return res.status(500).json({ message: 'Error al obtener medico.', error: error.message });
  }
};

exports.getHorariosByMedico = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id_horario, id_medico, dia_semana, hora_inicio, hora_fin, intervalo_minutos, estado
       FROM horarios_medicos
       WHERE id_medico = ? AND estado = 'activo'
       ORDER BY FIELD(dia_semana, 'lunes','martes','miercoles','jueves','viernes','sabado','domingo')`,
      [req.params.id]
    );

    return res.json({ horarios: rows });
  } catch (error) {
    return res.status(500).json({ message: 'Error al obtener horarios.', error: error.message });
  }
};

exports.getDisponibilidadByFecha = async (req, res) => {
  const { id } = req.params;
  const { fecha } = req.query;

  if (!fecha) {
    return res.status(400).json({ message: 'La fecha es requerida en formato YYYY-MM-DD.' });
  }

  if (!isDateInAllowedRange(fecha)) {
    return res.status(400).json({ message: 'La fecha debe estar entre hoy y los proximos 30 dias.' });
  }

  const date = new Date(`${fecha}T00:00:00Z`);
  const dayName = dayMap[date.getUTCDay()];

  if (dayName === 'domingo') {
    return res.json({ fecha, horas_disponibles: [] });
  }

  try {
    const [medicoRows] = await pool.query(
      'SELECT id_medico, estado FROM medicos WHERE id_medico = ?',
      [id]
    );

    if (medicoRows.length === 0 || medicoRows[0].estado !== 'activo') {
      return res.status(404).json({ message: 'Medico no disponible.' });
    }

    const [horarioRows] = await pool.query(
      `SELECT hora_inicio, hora_fin, intervalo_minutos
       FROM horarios_medicos
       WHERE id_medico = ? AND dia_semana = ? AND estado = 'activo'`,
      [id, dayName]
    );

    if (horarioRows.length === 0) {
      return res.json({ fecha, horas_disponibles: [] });
    }

    const allSlots = horarioRows.flatMap((h) => {
      const start = String(h.hora_inicio).slice(0, 5);
      const end = String(h.hora_fin).slice(0, 5);
      return generateSlots(start, end, Number(h.intervalo_minutos));
    });

    const [bookedRows] = await pool.query(
      `SELECT hora
       FROM citas
       WHERE id_medico = ? AND fecha = ? AND estado IN ('pendiente', 'confirmada')`,
      [id, fecha]
    );

    const bookedSet = new Set(bookedRows.map((r) => String(r.hora).slice(0, 8)));
    const available = allSlots.filter((slot) => !bookedSet.has(slot));

    return res.json({ fecha, horas_disponibles: available });
  } catch (error) {
    return res.status(500).json({ message: 'Error al calcular disponibilidad.', error: error.message });
  }
};

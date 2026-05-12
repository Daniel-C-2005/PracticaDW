const express = require('express');
const pool = require('../config/database');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);

const verificarAdmin = async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT rol FROM usuarios WHERE id_usuario = ?', [req.user.id_usuario]);
    if (rows.length === 0 || rows[0].rol !== 'admin') {
      return res.status(403).json({ message: 'Acceso denegado. Solo administradores.' });
    }
    return next();
  } catch (error) {
    return res.status(500).json({ message: 'Error en validacion de admin.', error: error.message });
  }
};

router.use(verificarAdmin);

router.get('/citas', async (_req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT c.id_cita, c.id_usuario, c.id_medico, c.fecha, c.hora, c.estado, c.motivo_consulta,
              u.nombre AS paciente_nombre, u.correo AS paciente_correo,
              m.nombre AS medico_nombre, m.especialidad
       FROM citas c
       INNER JOIN usuarios u ON u.id_usuario = c.id_usuario
       INNER JOIN medicos m ON m.id_medico = c.id_medico
       ORDER BY c.fecha DESC, c.hora DESC`
    );
    return res.json({ citas: rows });
  } catch (error) {
    return res.status(500).json({ message: 'Error al listar todas las citas.', error: error.message });
  }
});

router.get('/usuarios', async (_req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id_usuario, nombre, correo, rol, telefono, created_at FROM usuarios ORDER BY nombre'
    );
    return res.json({ usuarios: rows });
  } catch (error) {
    return res.status(500).json({ message: 'Error al listar usuarios.', error: error.message });
  }
});

router.get('/medicos', async (_req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT m.id_medico, m.nombre, m.especialidad, m.telefono, m.correo, m.estado,
              u.correo AS usuario_correo, COUNT(c.id_cita) AS total_citas
       FROM medicos m
       LEFT JOIN usuarios u ON u.id_usuario = m.id_usuario
       LEFT JOIN citas c ON c.id_medico = m.id_medico
       GROUP BY m.id_medico
       ORDER BY m.nombre`
    );
    return res.json({ medicos: rows });
  } catch (error) {
    return res.status(500).json({ message: 'Error al listar medicos.', error: error.message });
  }
});

router.get('/estadisticas', async (_req, res) => {
  try {
    const [citasTotal] = await pool.query('SELECT COUNT(*) as total FROM citas');
    const [citasConfirmadas] = await pool.query('SELECT COUNT(*) as total FROM citas WHERE estado = "confirmada"');
    const [usuariosTotal] = await pool.query('SELECT COUNT(*) as total FROM usuarios');
    const [medicosTotal] = await pool.query('SELECT COUNT(*) as total FROM medicos WHERE estado = "activo"');
    const [citasPorEstado] = await pool.query(
      `SELECT estado, COUNT(*) AS total
       FROM citas
       GROUP BY estado`
    );

    return res.json({
      estadisticas: {
        citas_totales: citasTotal[0].total,
        citas_confirmadas: citasConfirmadas[0].total,
        usuarios_totales: usuariosTotal[0].total,
        medicos_activos: medicosTotal[0].total,
        citas_por_estado: citasPorEstado
      }
    });
  } catch (error) {
    return res.status(500).json({ message: 'Error al obtener estadisticas.', error: error.message });
  }
});

router.get('/estadisticas/medicos', async (_req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT m.id_medico, m.nombre, m.especialidad, m.estado,
              COUNT(c.id_cita) AS total_citas,
              SUM(CASE WHEN c.estado = 'confirmada' THEN 1 ELSE 0 END) AS confirmadas,
              SUM(CASE WHEN c.estado = 'pendiente' THEN 1 ELSE 0 END) AS pendientes,
              SUM(CASE WHEN c.estado = 'completada' THEN 1 ELSE 0 END) AS completadas,
              SUM(CASE WHEN c.estado = 'cancelada' THEN 1 ELSE 0 END) AS canceladas
       FROM medicos m
       LEFT JOIN citas c ON c.id_medico = m.id_medico
       GROUP BY m.id_medico
       ORDER BY total_citas DESC, m.nombre ASC`
    );

    return res.json({ estadisticas_medicos: rows });
  } catch (error) {
    return res.status(500).json({ message: 'Error al obtener estadisticas por medico.', error: error.message });
  }
});

router.get('/estadisticas/tiempo', async (req, res) => {
  try {
    const periodo = (req.query.periodo || 'dia').toLowerCase();

    const groupingMap = {
      dia: {
        labelSql: 'DATE_FORMAT(fecha, "%Y-%m-%d")',
        orderSql: 'periodo ASC',
        limitSql: 'LIMIT 31'
      },
      semana: {
        labelSql: 'YEARWEEK(fecha, 1)',
        orderSql: 'periodo DESC',
        limitSql: 'LIMIT 12'
      },
      mes: {
        labelSql: 'DATE_FORMAT(fecha, "%Y-%m")',
        orderSql: 'periodo DESC',
        limitSql: 'LIMIT 12'
      }
    };

    const config = groupingMap[periodo] || groupingMap.dia;

    const [rows] = await pool.query(
      `SELECT ${config.labelSql} AS periodo, COUNT(*) AS total
       FROM citas
       GROUP BY periodo
       ORDER BY ${config.orderSql}
       ${config.limitSql}`
    );

    return res.json({ periodo: periodo in groupingMap ? periodo : 'dia', estadisticas_tiempo: rows });
  } catch (error) {
    return res.status(500).json({ message: 'Error al obtener estadisticas por tiempo.', error: error.message });
  }
});

router.get('/perfil', async (_req, res) => {
  try {
    const [citasTotal] = await pool.query('SELECT COUNT(*) as total FROM citas');
    const [usuariosTotal] = await pool.query('SELECT COUNT(*) as total FROM usuarios');
    const [medicosTotal] = await pool.query('SELECT COUNT(*) as total FROM medicos');
    const [citasHoy] = await pool.query('SELECT COUNT(*) as total FROM citas WHERE fecha = CURDATE()');
    const [citasSemana] = await pool.query(
      'SELECT COUNT(*) as total FROM citas WHERE fecha BETWEEN DATE_SUB(CURDATE(), INTERVAL 6 DAY) AND CURDATE()'
    );
    const [citasMes] = await pool.query(
      'SELECT COUNT(*) as total FROM citas WHERE fecha BETWEEN DATE_FORMAT(CURDATE(), "%Y-%m-01") AND LAST_DAY(CURDATE())'
    );

    return res.json({
      perfil_admin: {
        citas_totales: citasTotal[0].total,
        usuarios_totales: usuariosTotal[0].total,
        medicos_totales: medicosTotal[0].total,
        citas_hoy: citasHoy[0].total,
        citas_semana: citasSemana[0].total,
        citas_mes: citasMes[0].total
      }
    });
  } catch (error) {
    return res.status(500).json({ message: 'Error al obtener perfil admin.', error: error.message });
  }
});

module.exports = router;

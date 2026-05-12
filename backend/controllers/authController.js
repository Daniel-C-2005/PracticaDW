const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const pool = require('../config/database');

const signToken = (user) => {
  return jwt.sign(
    {
      id_usuario: user.id_usuario,
      correo: user.correo,
      rol: user.rol
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
  );
};

exports.register = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { nombre, correo, contrasena, telefono, rol, especialidad, descripcion } = req.body;
  const normalizedRole = rol === 'medico' ? 'medico' : 'paciente';

  try {
    const [exists] = await pool.query('SELECT id_usuario FROM usuarios WHERE correo = ?', [correo]);
    if (exists.length > 0) {
      return res.status(409).json({ message: 'El correo ya se encuentra registrado.' });
    }

    const hash = await bcrypt.hash(contrasena, 10);
    const connection = await pool.getConnection();

    try {
      await connection.beginTransaction();

      const [result] = await connection.query(
        `INSERT INTO usuarios (nombre, correo, contrasena, rol, telefono)
         VALUES (?, ?, ?, ?, ?)`,
        [nombre, correo, hash, normalizedRole, telefono || null]
      );

      if (normalizedRole === 'medico') {
        if (!especialidad) {
          await connection.rollback();
          return res.status(400).json({ message: 'La especialidad es obligatoria para registrar un medico.' });
        }

        await connection.query(
          `INSERT INTO medicos (id_usuario, nombre, especialidad, telefono, correo, descripcion, estado)
           VALUES (?, ?, ?, ?, ?, ?, 'activo')`,
          [result.insertId, nombre, especialidad, telefono || null, correo, descripcion || null]
        );
      }

      await connection.commit();

      const user = {
        id_usuario: result.insertId,
        nombre,
        correo,
        rol: normalizedRole
      };

      const token = signToken(user);
      return res.status(201).json({ message: 'Usuario registrado correctamente.', token, user });
    } catch (transactionError) {
      await connection.rollback();
      throw transactionError;
    } finally {
      connection.release();
    }
  } catch (error) {
    return res.status(500).json({ message: 'Error al registrar usuario.', error: error.message });
  }
};

exports.login = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { correo, contrasena } = req.body;

  try {
    const [rows] = await pool.query(
      'SELECT id_usuario, nombre, correo, contrasena, rol FROM usuarios WHERE correo = ?',
      [correo]
    );

    if (rows.length === 0) {
      return res.status(401).json({ message: 'Credenciales invalidas.' });
    }

    const user = rows[0];
    const isValidPassword = await bcrypt.compare(contrasena, user.contrasena);

    if (!isValidPassword) {
      return res.status(401).json({ message: 'Credenciales invalidas.' });
    }

    const token = signToken(user);

    return res.json({
      message: 'Inicio de sesion exitoso.',
      token,
      user: {
        id_usuario: user.id_usuario,
        nombre: user.nombre,
        correo: user.correo,
        rol: user.rol
      }
    });
  } catch (error) {
    return res.status(500).json({ message: 'Error en login.', error: error.message });
  }
};

exports.logout = async (_req, res) => {
  return res.json({ message: 'Sesion cerrada correctamente.' });
};

exports.me = async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id_usuario, nombre, correo, rol, telefono, created_at FROM usuarios WHERE id_usuario = ?',
      [req.user.id_usuario]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Usuario no encontrado.' });
    }

    return res.json({ user: rows[0] });
  } catch (error) {
    return res.status(500).json({ message: 'Error al obtener perfil.', error: error.message });
  }
};

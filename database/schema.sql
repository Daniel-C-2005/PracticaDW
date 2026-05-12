CREATE DATABASE IF NOT EXISTS clinica_citas CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE clinica_citas;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS citas;
DROP TABLE IF EXISTS horarios_medicos;
DROP TABLE IF EXISTS medicos;
DROP TABLE IF EXISTS especialidades;
DROP TABLE IF EXISTS usuarios;
SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE usuarios (
  id_usuario INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  correo VARCHAR(100) NOT NULL UNIQUE,
  contrasena VARCHAR(255) NOT NULL,
  rol ENUM('paciente', 'medico', 'admin') NOT NULL DEFAULT 'paciente',
  telefono VARCHAR(15),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE especialidades (
  id_especialidad INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL UNIQUE,
  descripcion TEXT
) ENGINE=InnoDB;

CREATE TABLE medicos (
  id_medico INT AUTO_INCREMENT PRIMARY KEY,
  id_usuario INT NOT NULL,
  nombre VARCHAR(100) NOT NULL,
  especialidad VARCHAR(50) NOT NULL,
  telefono VARCHAR(15),
  correo VARCHAR(100),
  descripcion TEXT,
  estado ENUM('activo', 'inactivo') NOT NULL DEFAULT 'activo',
  CONSTRAINT fk_medicos_usuario FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE horarios_medicos (
  id_horario INT AUTO_INCREMENT PRIMARY KEY,
  id_medico INT NOT NULL,
  dia_semana ENUM('lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo') NOT NULL,
  hora_inicio TIME NOT NULL,
  hora_fin TIME NOT NULL,
  intervalo_minutos INT NOT NULL DEFAULT 30,
  estado ENUM('activo', 'inactivo') NOT NULL DEFAULT 'activo',
  CONSTRAINT fk_horarios_medico FOREIGN KEY (id_medico) REFERENCES medicos(id_medico)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE citas (
  id_cita INT AUTO_INCREMENT PRIMARY KEY,
  id_usuario INT NOT NULL,
  id_medico INT NOT NULL,
  fecha DATE NOT NULL,
  hora TIME NOT NULL,
  estado ENUM('pendiente', 'confirmada', 'completada', 'cancelada') NOT NULL DEFAULT 'pendiente',
  motivo_consulta VARCHAR(255),
  notas TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_citas_usuario FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_citas_medico FOREIGN KEY (id_medico) REFERENCES medicos(id_medico)
    ON DELETE CASCADE ON UPDATE CASCADE,
  UNIQUE KEY uq_medico_fecha_hora (id_medico, fecha, hora),
  KEY idx_citas_usuario_fecha (id_usuario, fecha)
) ENGINE=InnoDB;

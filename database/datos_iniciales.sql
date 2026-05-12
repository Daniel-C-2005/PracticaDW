USE clinica_citas;

INSERT INTO especialidades (nombre, descripcion) VALUES
('Cardiologia', 'Prevencion, diagnostico y tratamiento de enfermedades del corazon.'),
('Dermatologia', 'Atencion de piel, cabello y unas.'),
('Oftalmologia', 'Diagnostico y tratamiento de enfermedades oculares.'),
('Medicina General', 'Atencion primaria integral.');

-- Password for all users in this seed: contrasena123
INSERT INTO usuarios (id_usuario, nombre, correo, contrasena, rol, telefono) VALUES
(1, 'Paciente Uno', 'paciente1@mail.com', '$2b$10$Vce4T7mYim7hVc/FNanOSePZNBMKmflTl/fa06JcbWMnl.uhsPWou', 'paciente', '5551110001'),
(2, 'Paciente Dos', 'paciente2@mail.com', '$2b$10$Vce4T7mYim7hVc/FNanOSePZNBMKmflTl/fa06JcbWMnl.uhsPWou', 'paciente', '5551110002'),
(3, 'Dr. Garcia Lopez', 'dr_garcia@mail.com', '$2b$10$Vce4T7mYim7hVc/FNanOSePZNBMKmflTl/fa06JcbWMnl.uhsPWou', 'medico', '5551110003'),
(4, 'Dra. Martinez Silva', 'dr_martinez@mail.com', '$2b$10$Vce4T7mYim7hVc/FNanOSePZNBMKmflTl/fa06JcbWMnl.uhsPWou', 'medico', '5551110004'),
(5, 'Dr. Rodriguez Perez', 'dr_rodriguez@mail.com', '$2b$10$Vce4T7mYim7hVc/FNanOSePZNBMKmflTl/fa06JcbWMnl.uhsPWou', 'medico', '5551110005'),
(6, 'Admin Sistema', 'admin@mail.com', '$2b$10$Vce4T7mYim7hVc/FNanOSePZNBMKmflTl/fa06JcbWMnl.uhsPWou', 'admin', '5551110099');

INSERT INTO medicos (id_medico, id_usuario, nombre, especialidad, telefono, correo, descripcion, estado) VALUES
(1, 3, 'Dr. Garcia Lopez', 'Cardiologia', '5551110003', 'dr_garcia@mail.com', 'Especialista en cardiologia clinica y preventiva.', 'activo'),
(2, 4, 'Dra. Martinez Silva', 'Dermatologia', '5551110004', 'dr_martinez@mail.com', 'Atencion integral dermatologica.', 'activo'),
(3, 5, 'Dr. Rodriguez Perez', 'Oftalmologia', '5551110005', 'dr_rodriguez@mail.com', 'Especialista en salud visual y diagnostico temprano.', 'activo');

-- Lunes a viernes 09:00-17:00
INSERT INTO horarios_medicos (id_medico, dia_semana, hora_inicio, hora_fin, intervalo_minutos, estado) VALUES
(1, 'lunes', '09:00:00', '17:00:00', 30, 'activo'),
(1, 'martes', '09:00:00', '17:00:00', 30, 'activo'),
(1, 'miercoles', '09:00:00', '17:00:00', 30, 'activo'),
(1, 'jueves', '09:00:00', '17:00:00', 30, 'activo'),
(1, 'viernes', '09:00:00', '17:00:00', 30, 'activo'),
(1, 'sabado', '10:00:00', '14:00:00', 30, 'activo'),
(2, 'lunes', '09:00:00', '17:00:00', 30, 'activo'),
(2, 'martes', '09:00:00', '17:00:00', 30, 'activo'),
(2, 'miercoles', '09:00:00', '17:00:00', 30, 'activo'),
(2, 'jueves', '09:00:00', '17:00:00', 30, 'activo'),
(2, 'viernes', '09:00:00', '17:00:00', 30, 'activo'),
(2, 'sabado', '10:00:00', '14:00:00', 30, 'activo'),
(3, 'lunes', '09:00:00', '17:00:00', 30, 'activo'),
(3, 'martes', '09:00:00', '17:00:00', 30, 'activo'),
(3, 'miercoles', '09:00:00', '17:00:00', 30, 'activo'),
(3, 'jueves', '09:00:00', '17:00:00', 30, 'activo'),
(3, 'viernes', '09:00:00', '17:00:00', 30, 'activo'),
(3, 'sabado', '10:00:00', '14:00:00', 30, 'activo');

INSERT INTO citas (id_usuario, id_medico, fecha, hora, estado, motivo_consulta, notas) VALUES
(1, 1, '2026-05-15', '10:00:00', 'confirmada', 'Revision general', 'Cita de control anual.'),
(2, 1, '2026-05-15', '10:30:00', 'confirmada', 'Molestias toracicas leves', 'Solicita evaluacion cardiologica.'),
(1, 2, '2026-05-20', '11:00:00', 'pendiente', 'Consulta dermatologica', 'Revision de lesion cutanea.');

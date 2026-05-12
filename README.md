# Sistema Web de Reservacion de Citas Medicas

Proyecto local full stack con:
- Backend Node.js + Express + MySQL
- Frontend HTML5 + Tailwind + JavaScript vanilla
- Base de datos MySQL (XAMPP)

## 1) Preparar base de datos (XAMPP)

1. Inicia Apache y MySQL en XAMPP.
2. Abre phpMyAdmin.
3. Ejecuta:
   - `database/schema.sql`
   - `database/datos_iniciales.sql`

Base de datos objetivo: `clinica_citas`.

## 2) Configurar backend

Directorio: `backend/`

Variables en `.env`:
- `PORT=3000`
- `DB_HOST=localhost`
- `DB_PORT=3306`
- `DB_USER=root`
- `DB_PASSWORD=`
- `DB_NAME=clinica_citas`
- `JWT_SECRET=dev_secret_change_me_123456`
- `JWT_EXPIRES_IN=8h`
- `CORS_ORIGIN=http://127.0.0.1:5500`

Instalacion (si no esta instalada):
- `npm.cmd install`

Arranque en desarrollo:
- `npm run dev`

## 3) Configurar frontend

Directorio: `frontend/`

1. Abre `frontend/index.html` con Live Server (puerto 5500).
2. El frontend usa `http://localhost:3000/api` como API base.

## 4) Usuario de prueba

Password para usuarios seed: `contrasena123`

- `paciente1@mail.com`
- `paciente2@mail.com`
- `dr_garcia@mail.com`
- `dr_martinez@mail.com`
- `dr_rodriguez@mail.com`

## 5) Endpoints principales

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/auth/me`
- `GET /api/medicos`
- `GET /api/medicos/:id`
- `GET /api/medicos/:id/horarios`
- `GET /api/medicos/:id/disponibilidad?fecha=YYYY-MM-DD`
- `GET /api/citas`
- `GET /api/citas/:id`
- `POST /api/citas/crear`
- `PUT /api/citas/:id`
- `DELETE /api/citas/:id/cancelar`
- `GET /api/especialidades`

## 6) Restricciones implementadas

- Solo usuarios autenticados pueden reservar.
- Fecha minima: hoy.
- Fecha maxima: hoy + 30 dias.
- No permite domingos.
- No permite hora ocupada por medico.
- No permite doble reservacion del paciente en misma fecha y hora.
- Verifica que la hora exista dentro del horario del medico.
- Transaccion SQL al crear cita.

## 7) Pantallas

- `frontend/index.html` (login + registro)
- `frontend/pages/dashboard.html`
- `frontend/pages/reservar-cita.html`
- `frontend/pages/mis-citas.html`
- `frontend/pages/perfil.html`

# 📋 Guía Completa del Proyecto: Sistema de Reservación de Citas Médicas

## 📌 Descripción General

**Sistema Web de Reservación de Citas Médicas** es una aplicación full-stack que permite a pacientes reservar citas con médicos especializados de forma segura y eficiente.

### Stack Tecnológico
- **Backend**: Node.js + Express + MySQL
- **Frontend**: HTML5 + Tailwind CSS + JavaScript Vanilla
- **Base de datos**: MySQL (XAMPP)
- **Autenticación**: JWT (JSON Web Tokens)
- **Seguridad**: Bcrypt para contraseñas

---

## 🏗️ Arquitectura del Proyecto

```
proyecto-citas/
├── backend/                    # API REST Node.js
│   ├── controllers/           # Lógica de negocio
│   ├── routes/                # Endpoints de la API
│   ├── middleware/            # Autenticación JWT
│   ├── config/                # Configuración BD
│   └── server.js              # Punto de entrada
├── frontend/                  # Aplicación web
│   ├── js/                    # Lógica JavaScript
│   ├── css/                   # Estilos personalizados
│   ├── pages/                 # Páginas secundarias
│   └── index.html             # Página de login
└── database/                  # Scripts SQL
```

---

## 🗄️ Base de Datos

### Tablas Principales

#### 1. **USUARIOS**
Almacena cuentas de pacientes, médicos y administradores.

```sql
CREATE TABLE usuarios (
  id_usuario INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  correo VARCHAR(100) NOT NULL UNIQUE,
  contrasena VARCHAR(255) NOT NULL,       -- Hash bcrypt
  rol ENUM('paciente', 'medico', 'admin'),
  telefono VARCHAR(15),
  created_at TIMESTAMP
)
```

**Roles disponibles**:
- `paciente`: Puede reservar citas
- `medico`: Puede gestionar su calendario
- `admin`: Acceso total al sistema

---

#### 2. **ESPECIALIDADES**
Categorías médicas (Cardiología, Dermatología, etc.).

```sql
CREATE TABLE especialidades (
  id_especialidad INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL UNIQUE,
  descripcion TEXT
)
```

---

#### 3. **MEDICOS**
Información detallada de cada médico registrado.

```sql
CREATE TABLE medicos (
  id_medico INT AUTO_INCREMENT PRIMARY KEY,
  id_usuario INT NOT NULL,               -- Referencia a usuarios
  nombre VARCHAR(100) NOT NULL,
  especialidad VARCHAR(50) NOT NULL,
  telefono VARCHAR(15),
  correo VARCHAR(100),
  descripcion TEXT,
  estado ENUM('activo', 'inactivo'),
  FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario)
)
```

---

#### 4. **HORARIOS_MEDICOS**
Define los horarios de atención de cada médico.

```sql
CREATE TABLE horarios_medicos (
  id_horario INT AUTO_INCREMENT PRIMARY KEY,
  id_medico INT NOT NULL,
  dia_semana ENUM('lunes', 'martes', ..., 'domingo'),
  hora_inicio TIME NOT NULL,
  hora_fin TIME NOT NULL,
  intervalo_minutos INT DEFAULT 30,      -- Duración de cada cita
  estado ENUM('activo', 'inactivo'),
  FOREIGN KEY (id_medico) REFERENCES medicos(id_medico)
)
```

**Ejemplo**: Dr. García atiende lunes a viernes de 09:00 a 17:00, en intervalos de 30 minutos.

---

#### 5. **CITAS**
Registro de todas las reservaciones realizadas.

```sql
CREATE TABLE citas (
  id_cita INT AUTO_INCREMENT PRIMARY KEY,
  id_usuario INT NOT NULL,               -- Paciente
  id_medico INT NOT NULL,                -- Médico
  fecha DATE NOT NULL,
  hora TIME NOT NULL,
  estado ENUM('pendiente', 'confirmada', 'completada', 'cancelada'),
  motivo_consulta VARCHAR(255),
  notas TEXT,
  created_at TIMESTAMP,
  UNIQUE KEY (id_medico, fecha, hora)    -- No permite dobles reservas
)
```

---

## 🔐 Autenticación y Autorización

### Flujo de Autenticación

1. **Registro**
   - Usuario proporciona: nombre, correo, contraseña, rol
   - Contraseña se encripta con **bcrypt** (10 salts)
   - Se genera JWT válido por **8 horas**

2. **Login**
   - Verifica credenciales contra la BD
   - Compara contraseña con hash bcrypt
   - Retorna JWT + datos del usuario

3. **Validación de Peticiones**
   - Token se envía en header: `Authorization: Bearer <token>`
   - Middleware valida JWT antes de cada ruta protegida
   - Token expirado retorna error 401

### JWT Token Payload
```json
{
  "id_usuario": 1,
  "correo": "paciente@mail.com",
  "rol": "paciente",
  "iat": 1234567890,
  "exp": 1234605690
}
```

---

## 🔌 API REST - Endpoints Principales

### Autenticación
```
POST   /api/auth/register      → Crear nueva cuenta
POST   /api/auth/login         → Iniciar sesión
POST   /api/auth/logout        → Cerrar sesión
GET    /api/auth/me            → Obtener datos del usuario actual
```

### Médicos
```
GET    /api/medicos            → Listar todos los médicos
GET    /api/medicos/:id        → Detalle de un médico
GET    /api/medicos/:id/horarios         → Horarios del médico
GET    /api/medicos/:id/disponibilidad?fecha=YYYY-MM-DD  → Horas libres
```

### Citas (requiere autenticación)
```
GET    /api/citas              → Mis citas (paciente) o citas del médico
GET    /api/citas/:id          → Detalle de una cita
POST   /api/citas/crear        → Crear nueva cita
PUT    /api/citas/:id          → Actualizar cita
DELETE /api/citas/:id/cancelar → Cancelar cita
```

### Admin (requiere rol admin)
```
GET    /api/admin/citas        → Todas las citas del sistema
GET    /api/admin/usuarios     → Todos los usuarios
GET    /api/admin/medicos      → Todos los médicos
GET    /api/admin/estadisticas → Métricas del sistema
```

---

## 🎨 Frontend - Flujo de Usuario

### Página de Inicio (`index.html`)
- **Login**: Acceso para usuarios existentes
- **Registro**: Crear cuenta como paciente o médico
- Validación en cliente (email, contraseña)

### Dashboard del Paciente (`pages/dashboard.html`)
- Resumen de próximas citas
- Acceso rápido a funciones principales
- Perfil de usuario

### Reservar Cita (`pages/reservar-cita.html`)
1. Seleccionar médico y especialidad
2. Elegir fecha (hoy a 30 días adelante, no domingos)
3. Ver calendario interactivo con disponibilidad
4. Seleccionar hora disponible
5. Agregar motivo de consulta
6. Confirmar reserva

### Mis Citas (`pages/mis-citas.html`)
- Listar todas las citas del paciente
- Filtrar por estado (pendiente, confirmada, completada, cancelada)
- Opción para cancelar citas
- Ver detalles de cada cita

### Perfil (`pages/perfil.html`)
- Ver datos personales
- Editar información
- Cambiar contraseña

### Dashboard del Médico (`pages/medico-dashboard.html`)
- Ver citas asignadas del día
- Marcar citas como completadas
- Gestionar disponibilidad

### Panel de Administración (`pages/admin-dashboard.html`)
- Ver todas las citas del sistema
- Gestionar usuarios
- Estadísticas de uso
- Ver historial de transacciones

---

## 📊 Validaciones Implementadas

### Al Reservar una Cita

✅ **Usuario debe estar autenticado**

✅ **Fecha debe cumplir:**
- Mínima: hoy
- Máxima: hoy + 30 días
- No incluir domingos
- Formato YYYY-MM-DD

✅ **Hora debe:**
- Estar dentro del horario del médico
- No estar ocupada (médico no tiene otra cita)
- Coincidir con intervalos definidos (ej: 09:00, 09:30, 10:00)

✅ **Paciente no puede:**
- Tener dos citas en la misma fecha y hora
- Reservar con un médico inactivo

✅ **Transacción SQL:**
- Se valida todo antes de insertar
- Si hay error, se revierte la operación completa
- Garantiza consistencia de datos

---

## 🚀 Instalación y Configuración

### 1. Base de Datos (XAMPP)
```bash
# Inicia Apache y MySQL en XAMPP
# Abre phpMyAdmin (http://localhost/phpmyadmin)

# Importa los scripts:
# 1. database/schema.sql (estructura)
# 2. database/datos_iniciales.sql (datos de prueba)

# Base de datos creada: clinica_citas
```

### 2. Backend
```bash
cd backend

# Crear archivo .env con:
PORT=3000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=clinica_citas
JWT_SECRET=dev_secret_change_me_123456
JWT_EXPIRES_IN=8h
CORS_ORIGIN=http://127.0.0.1:5500

# Instalar dependencias
npm install

# Ejecutar servidor en desarrollo
npm run dev
```

### 3. Frontend
```bash
# Abre frontend/index.html con Live Server (puerto 5500)
# O accede a http://127.0.0.1:5500

# El frontend automáticamente conecta a:
# http://localhost:3000/api
```

---

## 👤 Usuarios de Prueba

**Contraseña**: `contrasena123`

### Pacientes
- `paciente1@mail.com`
- `paciente2@mail.com`

### Médicos
- `dr_garcia@mail.com` (Cardiología)
- `dr_martinez@mail.com` (Dermatología)
- `dr_rodriguez@mail.com` (Neurología)

### Admin
- (Se crea en `datos_iniciales.sql` si existe)

---

## 📁 Estructura de Carpetas - Detalle

### Backend: Controllers
```
controllers/
├── authController.js     # register(), login(), logout()
├── citasController.js    # Crear, listar, cancelar citas
├── medicosController.js  # Listar médicos, horarios
└── reservasController.js # Lógica de reservación
```

### Backend: Routes
```
routes/
├── auth.js       # POST /login, /register, /logout, GET /me
├── medicos.js    # GET /medicos, GET /medicos/:id
├── citas.js      # CRUD de citas
├── especialidades.js  # GET de especialidades
└── admin.js      # Rutas administrativas
```

### Frontend: JavaScript
```
js/
├── main.js        # Punto de entrada, renderización principal
├── api.js         # Funciones de llamadas a API
├── utils.js       # Helpers (autenticación, formateo de datos)
├── calendario.js  # Generación de calendario interactivo
└── validaciones.js # Validación de inputs en cliente
```

### Frontend: CSS
```
css/
└── styles.css    # Estilos personalizados (override de Tailwind)
```

---

## 🔄 Flujo de Datos - Ejemplo: Reservar Cita

```
1. Usuario llena formulario en "reservar-cita.html"
   ↓
2. JavaScript valida datos localmente (validaciones.js)
   ↓
3. Llama a apiCrearCita() (api.js)
   ↓
4. Envía POST /api/citas/crear con JWT
   ↓
5. Backend valida token (auth.js middleware)
   ↓
6. citasController.js verifica reglas de negocio
   ↓
7. Si todo OK, inserta en BD con transacción
   ↓
8. Retorna confirmación al frontend
   ↓
9. main.js actualiza UI y redirige a mis-citas.html
```

---

## ⚙️ Configuración Importante

### Variables de Entorno (.env)

| Variable | Valor | Propósito |
|----------|-------|----------|
| `PORT` | 3000 | Puerto del servidor backend |
| `DB_HOST` | localhost | Host de MySQL |
| `DB_USER` | root | Usuario MySQL |
| `DB_PASSWORD` | (vacío) | Contraseña MySQL |
| `JWT_SECRET` | dev_secret... | Clave para firmar tokens |
| `JWT_EXPIRES_IN` | 8h | Duración del token |
| `CORS_ORIGIN` | http://127.0.0.1:5500 | Origen permitido |

### Configuración de CORS

El backend permite peticiones SOLO desde `http://127.0.0.1:5500`.
Para cambiar, edita `.env` o `backend/server.js`.

---

## 🛡️ Seguridad

✅ **Contraseñas**: Encriptadas con bcrypt (10 salts)
✅ **API**: Protegida con JWT
✅ **CORS**: Restringido a frontend
✅ **SQL Injection**: Protegido con prepared statements
✅ **Validación**: En cliente y servidor

⚠️ **Notas para Producción**:
- Cambiar `JWT_SECRET` a valor fuerte
- Usar HTTPS en lugar de HTTP
- Agregar rate limiting
- Implementar logging de seguridad
- Usar variables de entorno seguros

---

## 🐛 Troubleshooting

### "Error de conexión a la base de datos"
```bash
✓ Verifica que MySQL esté ejecutándose en XAMPP
✓ Verifica que la BD "clinica_citas" exista
✓ Comprueba credenciales en .env
```

### "CORS error: No 'Access-Control-Allow-Origin'"
```bash
✓ Verifica que frontend esté en http://127.0.0.1:5500
✓ Reinicia el servidor backend después de cambiar .env
```

### "Token inválido o expirado"
```bash
✓ Limpia localStorage y vuelve a login
✓ Verifica que JWT_SECRET sea idéntico en .env
```

### "Cita no aparece en el calendario"
```bash
✓ Verifica que el médico tenga horarios definidos
✓ Comprueba que el horario esté en estado 'activo'
✓ Verifica que la fecha esté dentro del rango permitido
```

---

## 📈 Funcionalidades Clave

### ✨ Características Implementadas
- ✅ Registro e login con JWT
- ✅ Calendario interactivo con disponibilidad en tiempo real
- ✅ Validación de fechas y horarios
- ✅ Transacciones SQL (ACID)
- ✅ Panel administrativo
- ✅ Historial de citas
- ✅ Cancelación de citas
- ✅ Roles de usuario (paciente, médico, admin)
- ✅ Diseño responsivo (Tailwind CSS)

### 🔮 Posibles Mejoras Futuras
- Notificaciones por email
- Recordatorios automáticos
- Calificación de médicos
- Búsqueda avanzada
- Integración con calendario externo
- Pagos en línea
- Videollamadas para consultas

---

## 📚 Tecnologías Utilizadas

| Tecnología | Versión | Uso |
|----------|---------|-----|
| Node.js | 16+ | Runtime |
| Express | 4.x | Framework web |
| MySQL | 5.7+ | Base de datos |
| JWT | - | Autenticación |
| Bcrypt | 5.x | Encriptación |
| Tailwind CSS | 3.x | Estilos |
| Fetch API | ES6 | Llamadas HTTP |

---

## 🤝 Contribución y Mantenimiento

### Antes de hacer cambios:
1. Crea rama: `git checkout -b feature/nombre-feature`
2. Actualiza esta guía si cambias funcionalidad
3. Prueba bien en desarrollo
4. Revisa el código

### Cambios frecuentes:
- **Agregar endpoint**: Edita `backend/routes/*.js`
- **Cambiar validaciones**: Edita `backend/controllers/*.js`
- **Modificar BD**: Edita `database/schema.sql`
- **Agregar página**: Crea en `frontend/pages/`

---

## 📞 Contacto y Soporte

Para preguntas o issues:
- 📧 Revisa el README.md principal
- 🐛 Verifica la sección Troubleshooting
- 📖 Consulta la documentación de Express/MySQL

---

**Última actualización**: Mayo 2026
**Versión del proyecto**: 1.0.0

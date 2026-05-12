import {
  apiLogin,
  apiRegister,
  apiGetMedicos,
  apiGetHorariosMedico,
  apiGetDisponibilidad,
  apiCrearCita,
  apiGetMisCitas,
  apiCancelarCita,
  apiMe,
  apiLogout,
  apiGetMisCitasMedico,
  apiMarcarCitaCompletada,
  apiGetAllCitas,
  apiGetAllUsuarios,
  apiGetAllMedicos,
  apiGetEstadisticas,
  apiGetEstadisticasMedicos,
  apiGetEstadisticasTiempo,
  apiGetPerfilAdmin
} from './api.js';
import {
  clearAuthSession,
  formatDateEs,
  formatTime,
  getUser,
  requireAuth,
  requireRole,
  setAuthSession,
  showAlert
} from './utils.js';
import { isDateWithin30Days, isEmailValid, isPasswordValid, isRequiredFilled } from './validaciones.js';
import { generarCalendario } from './calendario.js';

const page = document.body.dataset.page || 'home';

const renderUserHeader = async () => {
  const userNameNode = document.getElementById('userName');
  if (!userNameNode) return;

  const current = getUser();
  if (current?.nombre) {
    userNameNode.textContent = current.nombre;
  }

  try {
    const { user } = await apiMe();
    userNameNode.textContent = user.nombre;
    localStorage.setItem('user', JSON.stringify(user));
  } catch (_error) {
    clearAuthSession();
    window.location.href = '../index.html';
  }
};

const setupLogout = () => {
  const btn = document.getElementById('btnLogout');
  if (!btn) return;

  btn.addEventListener('click', async () => {
    try {
      await apiLogout();
    } catch (_error) {
      // Ignore logout failures and clear client session anyway.
    } finally {
      clearAuthSession();
      window.location.href = '../index.html';
    }
  });
};

const initHome = () => {
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');
  const loginAlert = document.getElementById('loginAlert');
  const registerAlert = document.getElementById('registerAlert');
  const regRol = document.getElementById('regRol');
  const medicoExtraFields = document.getElementById('medicoExtraFields');

  regRol?.addEventListener('change', () => {
    const isMedico = regRol.value === 'medico';
    medicoExtraFields.classList.toggle('hidden', !isMedico);
  });

  loginForm?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const correo = document.getElementById('loginCorreo').value.trim();
    const contrasena = document.getElementById('loginContrasena').value.trim();

    if (!isRequiredFilled(correo, contrasena)) {
      showAlert(loginAlert, 'Completa todos los campos de login.');
      return;
    }

    if (!isEmailValid(correo)) {
      showAlert(loginAlert, 'Ingresa un correo valido.');
      return;
    }

    try {
      const data = await apiLogin({ correo, contrasena });
      setAuthSession(data.token, data.user);
      if (data.user.rol === 'admin') {
        window.location.href = './pages/admin-perfil.html';
      } else if (data.user.rol === 'medico') {
        window.location.href = './pages/medico-dashboard.html';
      } else {
        window.location.href = './pages/dashboard.html';
      }
    } catch (error) {
      showAlert(loginAlert, error.message);
    }
  });

  registerForm?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const nombre = document.getElementById('regNombre').value.trim();
    const correo = document.getElementById('regCorreo').value.trim();
    const contrasena = document.getElementById('regContrasena').value.trim();
    const telefono = document.getElementById('regTelefono').value.trim();
    const rol = document.getElementById('regRol').value;
    const especialidad = document.getElementById('regEspecialidad').value.trim();
    const descripcion = document.getElementById('regDescripcion').value.trim();

    if (!isRequiredFilled(nombre, correo, contrasena)) {
      showAlert(registerAlert, 'Nombre, correo y contrasena son obligatorios.');
      return;
    }

    if (!isEmailValid(correo)) {
      showAlert(registerAlert, 'Correo invalido.');
      return;
    }

    if (!isPasswordValid(contrasena)) {
      showAlert(registerAlert, 'La contrasena debe tener minimo 8 caracteres.');
      return;
    }

    if (rol === 'medico' && !isRequiredFilled(especialidad)) {
      showAlert(registerAlert, 'La especialidad es obligatoria para registrar un medico.');
      return;
    }

    try {
      const data = await apiRegister({ nombre, correo, contrasena, telefono, rol, especialidad, descripcion });
      setAuthSession(data.token, data.user);
      showAlert(registerAlert, 'Registro exitoso. Redirigiendo...', 'success');
      setTimeout(() => {
        if (data.user.rol === 'admin') {
          window.location.href = './pages/admin-perfil.html';
        } else if (data.user.rol === 'medico') {
          window.location.href = './pages/medico-dashboard.html';
        } else {
          window.location.href = './pages/dashboard.html';
        }
      }, 900);
    } catch (error) {
      showAlert(registerAlert, error.message);
    }
  });
};

const initDashboard = async () => {
  requireAuth();
  setupLogout();
  await renderUserHeader();

  const medicosContainer = document.getElementById('medicosContainer');
  const dashboardAlert = document.getElementById('dashboardAlert');

  try {
    const data = await apiGetMedicos();
    medicosContainer.innerHTML = data.medicos
      .map(
        (m, i) => `
          <article class="glass-card rounded-2xl p-5 fade-in" style="animation-delay:${i * 80}ms;">
            <div class="flex items-start justify-between gap-3">
              <div>
                <h3 class="text-xl font-black text-slate-800">${m.nombre}</h3>
                <p class="text-sm font-semibold text-cyan-700">${m.especialidad}</p>
              </div>
              <span class="text-xs px-2 py-1 rounded-full bg-emerald-100 text-emerald-700">${m.estado}</span>
            </div>
            <p class="mt-3 text-sm text-slate-600">${m.descripcion || 'Sin descripcion disponible.'}</p>
            <div class="mt-4 text-xs text-slate-500">Contacto: ${m.telefono || 'N/A'} | ${m.correo || 'N/A'}</div>
            <a href="./reservar-cita.html?medico=${m.id_medico}" class="mt-4 inline-block px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700">Reservar cita</a>
          </article>
        `
      )
      .join('');
  } catch (error) {
    showAlert(dashboardAlert, error.message);
  }
};

const initReservar = async () => {
  requireAuth();
  setupLogout();
  await renderUserHeader();

  const params = new URLSearchParams(window.location.search);
  const selectedMedico = Number(params.get('medico') || 0);

  const medicoSelect = document.getElementById('idMedico');
  const horariosInfo = document.getElementById('horariosInfo');
  const calendarContainer = document.getElementById('calendarContainer');
  const hoursContainer = document.getElementById('hoursContainer');
  const horaInput = document.getElementById('horaSeleccionada');
  const fechaInput = document.getElementById('fechaSeleccionada');
  const alertBox = document.getElementById('reservaAlert');
  const form = document.getElementById('reservaForm');

  let selectedDate = '';
  let selectedHour = '';

  const loadHorarios = async (medicoId) => {
    if (!medicoId) {
      horariosInfo.innerHTML = '<p class="text-sm text-slate-500">Selecciona un medico para ver horarios.</p>';
      return;
    }

    try {
      const { horarios } = await apiGetHorariosMedico(medicoId);
      horariosInfo.innerHTML = horarios
        .map(
          (h) =>
            `<li class="text-sm text-slate-700">${h.dia_semana}: ${String(h.hora_inicio).slice(0, 5)} - ${String(h.hora_fin).slice(0, 5)} (${h.intervalo_minutos} min)</li>`
        )
        .join('');
      if (!horariosInfo.innerHTML) {
        horariosInfo.innerHTML = '<p class="text-sm text-slate-500">Sin horarios activos.</p>';
      }
    } catch (error) {
      showAlert(alertBox, error.message);
    }
  };

  const renderHoras = (hours) => {
    selectedHour = '';
    horaInput.value = '';

    if (!hours.length) {
      hoursContainer.innerHTML = '<p class="text-sm text-slate-500">No hay horas disponibles para esta fecha.</p>';
      return;
    }

    hoursContainer.innerHTML = hours
      .map((h) => `<button type="button" class="time-chip" data-hour="${h}">${String(h).slice(0, 5)}</button>`)
      .join('');

    [...hoursContainer.querySelectorAll('.time-chip')].forEach((btn) => {
      btn.addEventListener('click', () => {
        [...hoursContainer.querySelectorAll('.time-chip')].forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        selectedHour = btn.dataset.hour;
        horaInput.value = selectedHour;
      });
    });
  };

  const loadDisponibilidad = async (medicoId, date) => {
    try {
      const { horas_disponibles } = await apiGetDisponibilidad(medicoId, date);
      renderHoras(horas_disponibles || []);
    } catch (error) {
      showAlert(alertBox, error.message);
    }
  };

  try {
    const { medicos } = await apiGetMedicos();
    medicoSelect.innerHTML = '<option value="">Selecciona un medico</option>';
    medicos.forEach((m) => {
      const option = document.createElement('option');
      option.value = m.id_medico;
      option.textContent = `${m.nombre} - ${m.especialidad}`;
      medicoSelect.appendChild(option);
    });

    if (selectedMedico) {
      medicoSelect.value = String(selectedMedico);
      await loadHorarios(selectedMedico);
    }
  } catch (error) {
    showAlert(alertBox, error.message);
  }

  const drawCalendar = () => {
    generarCalendario({
      container: calendarContainer,
      isEnabledDate: () => Boolean(medicoSelect.value),
      onDateClick: async (isoDate) => {
        selectedDate = isoDate;
        selectedHour = '';
        fechaInput.value = isoDate;
        horaInput.value = '';

        if (!isDateWithin30Days(isoDate)) {
          showAlert(alertBox, 'La fecha debe estar entre hoy y 30 dias.');
          return;
        }

        await loadDisponibilidad(Number(medicoSelect.value), isoDate);
      }
    });
  };

  drawCalendar();

  medicoSelect.addEventListener('change', async () => {
    selectedDate = '';
    selectedHour = '';
    fechaInput.value = '';
    horaInput.value = '';
    hoursContainer.innerHTML = '<p class="text-sm text-slate-500">Selecciona una fecha para ver horas disponibles.</p>';

    await loadHorarios(Number(medicoSelect.value));
    drawCalendar();
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const id_medico = Number(medicoSelect.value);
    const motivo_consulta = document.getElementById('motivoConsulta').value.trim();
    const notas = document.getElementById('notas').value.trim();

    if (!id_medico || !selectedDate || !selectedHour) {
      showAlert(alertBox, 'Debes seleccionar medico, fecha y hora.');
      return;
    }

    if (!isDateWithin30Days(selectedDate)) {
      showAlert(alertBox, 'Fecha fuera de rango permitido (30 dias).');
      return;
    }

    try {
      const payload = {
        id_medico,
        fecha: selectedDate,
        hora: selectedHour,
        motivo_consulta,
        notas
      };

      const data = await apiCrearCita(payload);
      showAlert(
        alertBox,
        `Cita confirmada para ${formatDateEs(data.cita.fecha)} a las ${formatTime(data.cita.hora)} con ${data.cita.medico_nombre}.`,
        'success'
      );

      setTimeout(() => {
        window.location.href = './mis-citas.html';
      }, 1300);
    } catch (error) {
      showAlert(alertBox, error.message);
    }
  });
};

const initMisCitas = async () => {
  requireAuth();
  setupLogout();
  await renderUserHeader();

  const tableBody = document.getElementById('misCitasBody');
  const alertBox = document.getElementById('misCitasAlert');

  const loadCitas = async () => {
    try {
      const { citas } = await apiGetMisCitas();
      if (!citas.length) {
        tableBody.innerHTML = '<tr><td colspan="7" class="p-4 text-center text-slate-500">Aun no tienes citas registradas.</td></tr>';
        return;
      }

      tableBody.innerHTML = citas
        .map(
          (c) => `
            <tr class="border-b">
              <td class="p-3">${c.id_cita}</td>
              <td class="p-3">${formatDateEs(c.fecha)}</td>
              <td class="p-3">${formatTime(c.hora)}</td>
              <td class="p-3">${c.medico_nombre}</td>
              <td class="p-3">${c.especialidad}</td>
              <td class="p-3"><span class="px-2 py-1 rounded-full bg-slate-100 text-slate-700 text-xs">${c.estado}</span></td>
              <td class="p-3">
                <button data-id="${c.id_cita}" class="cancelBtn px-3 py-1 bg-red-600 text-white rounded disabled:opacity-40" ${
                  c.estado === 'cancelada' || c.estado === 'completada' ? 'disabled' : ''
                }>Cancelar</button>
              </td>
            </tr>
          `
        )
        .join('');

      [...document.querySelectorAll('.cancelBtn')].forEach((btn) => {
        btn.addEventListener('click', async () => {
          try {
            await apiCancelarCita(btn.dataset.id);
            showAlert(alertBox, 'Cita cancelada correctamente.', 'success');
            await loadCitas();
          } catch (error) {
            showAlert(alertBox, error.message);
          }
        });
      });
    } catch (error) {
      showAlert(alertBox, error.message);
    }
  };

  await loadCitas();
};

const initPerfil = async () => {
  requireAuth();
  setupLogout();
  await renderUserHeader();

  const alertBox = document.getElementById('perfilAlert');
  const perfilBody = document.getElementById('perfilBody');

  try {
    const { user } = await apiMe();
    perfilBody.innerHTML = `
      <div class="grid sm:grid-cols-2 gap-4">
        <div><p class="text-xs uppercase text-slate-500">Nombre</p><p class="font-semibold">${user.nombre}</p></div>
        <div><p class="text-xs uppercase text-slate-500">Correo</p><p class="font-semibold">${user.correo}</p></div>
        <div><p class="text-xs uppercase text-slate-500">Rol</p><p class="font-semibold">${user.rol}</p></div>
        <div><p class="text-xs uppercase text-slate-500">Telefono</p><p class="font-semibold">${user.telefono || 'No registrado'}</p></div>
      </div>
    `;
  } catch (error) {
    showAlert(alertBox, error.message);
  }
};

const initMedicoDashboard = async () => {
  requireAuth();
  requireRole('medico');
  setupLogout();
  await renderUserHeader();

  const tableBody = document.getElementById('misCitasBody');
  const alertBox = document.getElementById('medicoAlert');

  const loadCitas = async () => {
    try {
      const { citas } = await apiGetMisCitasMedico();
      if (!citas.length) {
        tableBody.innerHTML = '<tr><td colspan="8" class="p-4 text-center text-slate-500">Sin citas programadas.</td></tr>';
        return;
      }

      tableBody.innerHTML = citas
        .map(
          (c) => `
            <tr class="border-b">
              <td class="p-3">${c.id_cita}</td>
              <td class="p-3">${formatDateEs(c.fecha)}</td>
              <td class="p-3">${formatTime(c.hora)}</td>
              <td class="p-3">${c.paciente_nombre}</td>
              <td class="p-3">${c.paciente_telefono || 'N/A'}</td>
              <td class="p-3 text-xs">${c.motivo_consulta || '-'}</td>
              <td class="p-3"><span class="px-2 py-1 rounded-full bg-slate-100 text-slate-700 text-xs">${c.estado}</span></td>
              <td class="p-3">
                <button data-id="${c.id_cita}" class="completarBtn px-3 py-1 bg-green-600 text-white rounded disabled:opacity-40 text-xs" ${
                  c.estado !== 'confirmada' ? 'disabled' : ''
                }>Completar</button>
              </td>
            </tr>
          `
        )
        .join('');

      [...document.querySelectorAll('.completarBtn')].forEach((btn) => {
        btn.addEventListener('click', async () => {
          try {
            await apiMarcarCitaCompletada(btn.dataset.id);
            showAlert(alertBox, 'Cita marcada como completada.', 'success');
            await loadCitas();
          } catch (error) {
            showAlert(alertBox, error.message);
          }
        });
      });
    } catch (error) {
      showAlert(alertBox, error.message);
    }
  };

  await loadCitas();
};

const initAdminDashboard = async () => {
  requireAuth();
  requireRole('admin');
  setupLogout();
  await renderUserHeader();

  const alertBox = document.getElementById('adminAlert');
  const summaryBox = document.getElementById('adminSummary');
  const doctorStatsBody = document.getElementById('doctorStatsBody');
  const periodSelect = document.getElementById('periodSelect');
  const periodStatsBody = document.getElementById('periodStatsBody');
  const tabBtns = document.querySelectorAll('.tab-btn');
  const tabs = {
    citas: document.getElementById('tab-citas'),
    usuarios: document.getElementById('tab-usuarios'),
    medicos: document.getElementById('tab-medicos')
  };

  const loadEstadisticas = async () => {
    try {
      const { estadisticas } = await apiGetEstadisticas();
      document.getElementById('statCitas').textContent = estadisticas.citas_totales;
      document.getElementById('statConfirmadas').textContent = estadisticas.citas_confirmadas;
      document.getElementById('statUsuarios').textContent = estadisticas.usuarios_totales;
      document.getElementById('statMedicos').textContent = estadisticas.medicos_activos;
    } catch (error) {
      showAlert(alertBox, error.message);
    }
  };

  const loadDoctorStats = async () => {
    try {
      const { estadisticas_medicos } = await apiGetEstadisticasMedicos();
      if (doctorStatsBody) {
        doctorStatsBody.innerHTML = estadisticas_medicos
          .map(
            (m) => `
              <tr class="border-b">
                <td class="p-3">${m.id_medico}</td>
                <td class="p-3">${m.nombre}</td>
                <td class="p-3 text-xs">${m.especialidad}</td>
                <td class="p-3 font-semibold">${m.total_citas}</td>
                <td class="p-3">${m.confirmadas}</td>
                <td class="p-3">${m.pendientes}</td>
                <td class="p-3">${m.completadas}</td>
                <td class="p-3">${m.canceladas}</td>
              </tr>
            `
          )
          .join('');
      }
    } catch (error) {
      showAlert(alertBox, error.message);
    }
  };

  const loadPeriodStats = async (periodo = 'dia') => {
    try {
      const { estadisticas_tiempo } = await apiGetEstadisticasTiempo(periodo);
      if (periodStatsBody) {
        periodStatsBody.innerHTML = estadisticas_tiempo
          .map(
            (item) => `
              <tr class="border-b">
                <td class="p-3">${item.periodo}</td>
                <td class="p-3 font-semibold">${item.total}</td>
              </tr>
            `
          )
          .join('');
      }
    } catch (error) {
      showAlert(alertBox, error.message);
    }
  };

  const loadAdminSummary = async () => {
    try {
      const { perfil_admin } = await apiGetPerfilAdmin();
      if (summaryBox) {
        summaryBox.innerHTML = `
          <div class="grid md:grid-cols-3 gap-4">
            <div class="glass-card rounded-2xl p-4 text-center"><p class="text-sm text-slate-500">Citas hoy</p><p class="text-3xl font-black text-blue-600">${perfil_admin.citas_hoy}</p></div>
            <div class="glass-card rounded-2xl p-4 text-center"><p class="text-sm text-slate-500">Citas semana</p><p class="text-3xl font-black text-green-600">${perfil_admin.citas_semana}</p></div>
            <div class="glass-card rounded-2xl p-4 text-center"><p class="text-sm text-slate-500">Citas mes</p><p class="text-3xl font-black text-purple-600">${perfil_admin.citas_mes}</p></div>
          </div>
        `;
      }
    } catch (error) {
      showAlert(alertBox, error.message);
    }
  };

  const loadAllCitas = async () => {
    try {
      const { citas } = await apiGetAllCitas();
      const tbody = document.getElementById('citasBody');

      if (!citas.length) {
        tbody.innerHTML = '<tr><td colspan="7" class="p-4 text-center text-slate-500">Sin citas.</td></tr>';
        return;
      }

      tbody.innerHTML = citas
        .map(
          (c) => `
            <tr class="border-b">
              <td class="p-3">${c.id_cita}</td>
              <td class="p-3">${formatDateEs(c.fecha)}</td>
              <td class="p-3">${formatTime(c.hora)}</td>
              <td class="p-3 text-xs">${c.paciente_nombre}</td>
              <td class="p-3 text-xs">${c.medico_nombre}</td>
              <td class="p-3 text-xs">${c.especialidad}</td>
              <td class="p-3"><span class="px-2 py-1 rounded-full text-xs ${
                c.estado === 'confirmada'
                  ? 'bg-green-100 text-green-700'
                  : c.estado === 'cancelada'
                    ? 'bg-red-100 text-red-700'
                    : c.estado === 'completada'
                      ? 'bg-blue-100 text-blue-700'
                      : 'bg-yellow-100 text-yellow-700'
              }">${c.estado}</span></td>
            </tr>
          `
        )
        .join('');
    } catch (error) {
      showAlert(alertBox, error.message);
    }
  };

  const loadAllUsuarios = async () => {
    try {
      const { usuarios } = await apiGetAllUsuarios();
      const tbody = document.getElementById('usuariosBody');

      if (!usuarios.length) {
        tbody.innerHTML = '<tr><td colspan="6" class="p-4 text-center text-slate-500">Sin usuarios.</td></tr>';
        return;
      }

      tbody.innerHTML = usuarios
        .map(
          (u) => `
            <tr class="border-b">
              <td class="p-3">${u.id_usuario}</td>
              <td class="p-3">${u.nombre}</td>
              <td class="p-3 text-xs">${u.correo}</td>
              <td class="p-3"><span class="px-2 py-1 rounded-full bg-slate-100 text-slate-700 text-xs">${u.rol}</span></td>
              <td class="p-3">${u.telefono || '-'}</td>
              <td class="p-3 text-xs">${formatDateEs(u.created_at)}</td>
            </tr>
          `
        )
        .join('');
    } catch (error) {
      showAlert(alertBox, error.message);
    }
  };

  const loadAllMedicos = async () => {
    try {
      const { medicos } = await apiGetAllMedicos();
      const tbody = document.getElementById('medicosBody');

      if (!medicos.length) {
        tbody.innerHTML = '<tr><td colspan="7" class="p-4 text-center text-slate-500">Sin medicos.</td></tr>';
        return;
      }

      tbody.innerHTML = medicos
        .map(
          (m) => `
            <tr class="border-b">
              <td class="p-3">${m.id_medico}</td>
              <td class="p-3">${m.nombre}</td>
              <td class="p-3 text-xs">${m.especialidad}</td>
              <td class="p-3">${m.telefono || '-'}</td>
              <td class="p-3 text-xs">${m.usuario_correo}</td>
              <td class="p-3"><span class="px-2 py-1 rounded-full ${m.estado === 'activo' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'} text-xs">${m.estado}</span></td>
              <td class="p-3 font-semibold">${m.total_citas}</td>
            </tr>
          `
        )
        .join('');
    } catch (error) {
      showAlert(alertBox, error.message);
    }
  };

  tabBtns.forEach((btn) => {
    btn.addEventListener('click', async () => {
      tabBtns.forEach((b) => {
        b.classList.remove('border-blue-600', 'text-blue-600');
        b.classList.add('border-transparent', 'text-slate-500');
      });

      btn.classList.remove('border-transparent', 'text-slate-500');
      btn.classList.add('border-blue-600', 'text-blue-600');

      Object.values(tabs).forEach((t) => t.classList.add('hidden'));
      const tabName = btn.dataset.tab;
      tabs[tabName].classList.remove('hidden');

      if (tabName === 'citas') {
        await loadAllCitas();
      } else if (tabName === 'usuarios') {
        await loadAllUsuarios();
      } else if (tabName === 'medicos') {
        await loadAllMedicos();
      }
    });
  });

  await loadEstadisticas();
  await loadAdminSummary();
  await loadDoctorStats();
  await loadPeriodStats(periodSelect?.value || 'dia');
  await loadAllCitas();

  periodSelect?.addEventListener('change', async () => {
    await loadPeriodStats(periodSelect.value);
  });
};

const initAdminPerfil = async () => {
  requireAuth();
  requireRole('admin');
  setupLogout();
  await renderUserHeader();

  const alertBox = document.getElementById('adminPerfilAlert');
  const summaryBox = document.getElementById('adminPerfilSummary');
  const doctorStatsBody = document.getElementById('adminPerfilDoctorStatsBody');
  const periodStatsBody = document.getElementById('adminPerfilPeriodStatsBody');
  const periodSelect = document.getElementById('adminPerfilPeriodSelect');

  try {
    const { perfil_admin } = await apiGetPerfilAdmin();
    summaryBox.innerHTML = `
      <div class="grid md:grid-cols-3 gap-4">
        <div class="glass-card rounded-2xl p-4 text-center"><p class="text-sm text-slate-500">Citas totales</p><p class="text-3xl font-black text-blue-600">${perfil_admin.citas_totales}</p></div>
        <div class="glass-card rounded-2xl p-4 text-center"><p class="text-sm text-slate-500">Usuarios totales</p><p class="text-3xl font-black text-cyan-600">${perfil_admin.usuarios_totales}</p></div>
        <div class="glass-card rounded-2xl p-4 text-center"><p class="text-sm text-slate-500">Médicos totales</p><p class="text-3xl font-black text-purple-600">${perfil_admin.medicos_totales}</p></div>
      </div>
    `;

    const citasHoyNode = document.getElementById('adminCitasHoy');
    const citasSemanaNode = document.getElementById('adminCitasSemana');
    const citasMesNode = document.getElementById('adminCitasMes');

    if (citasHoyNode) citasHoyNode.textContent = perfil_admin.citas_hoy;
    if (citasSemanaNode) citasSemanaNode.textContent = perfil_admin.citas_semana;
    if (citasMesNode) citasMesNode.textContent = perfil_admin.citas_mes;

    const { estadisticas_medicos } = await apiGetEstadisticasMedicos();
    doctorStatsBody.innerHTML = estadisticas_medicos
      .map(
        (m) => `
          <tr class="border-b">
            <td class="p-3">${m.id_medico}</td>
            <td class="p-3">${m.nombre}</td>
            <td class="p-3 text-xs">${m.especialidad}</td>
            <td class="p-3 font-semibold">${m.total_citas}</td>
            <td class="p-3">${m.confirmadas}</td>
            <td class="p-3">${m.pendientes}</td>
            <td class="p-3">${m.completadas}</td>
            <td class="p-3">${m.canceladas}</td>
          </tr>
        `
      )
      .join('');

    const loadPeriod = async () => {
      const { estadisticas_tiempo } = await apiGetEstadisticasTiempo(periodSelect.value);
      periodStatsBody.innerHTML = estadisticas_tiempo
        .map(
          (item) => `
            <tr class="border-b">
              <td class="p-3">${item.periodo}</td>
              <td class="p-3 font-semibold">${item.total}</td>
            </tr>
          `
        )
        .join('');
    };

    await loadPeriod();
    periodSelect.addEventListener('change', loadPeriod);
  } catch (error) {
    showAlert(alertBox, error.message);
  }
};

if (page === 'home') {
  initHome();
} else if (page === 'dashboard') {
  initDashboard();
} else if (page === 'reservar') {
  initReservar();
} else if (page === 'mis-citas') {
  initMisCitas();
} else if (page === 'perfil') {
  initPerfil();
} else if (page === 'medico-dashboard') {
  initMedicoDashboard();
} else if (page === 'admin-dashboard') {
  initAdminDashboard();
} else if (page === 'admin-perfil') {
  initAdminPerfil();
}

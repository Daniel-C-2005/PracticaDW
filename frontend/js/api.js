import { API_BASE_URL, getToken } from './utils.js';

const buildHeaders = (isAuth = false) => {
  const headers = {
    'Content-Type': 'application/json'
  };

  if (isAuth) {
    headers.Authorization = `Bearer ${getToken()}`;
  }

  return headers;
};

const request = async (path, options = {}) => {
  const response = await fetch(`${API_BASE_URL}${path}`, options);
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const msg = data.message || data.errors?.[0]?.msg || 'Error de comunicacion con el servidor.';
    throw new Error(msg);
  }

  return data;
};

export const apiRegister = (payload) =>
  request('/auth/register', {
    method: 'POST',
    headers: buildHeaders(),
    body: JSON.stringify(payload)
  });

export const apiLogin = (payload) =>
  request('/auth/login', {
    method: 'POST',
    headers: buildHeaders(),
    body: JSON.stringify(payload)
  });

export const apiMe = () =>
  request('/auth/me', {
    method: 'GET',
    headers: buildHeaders(true)
  });

export const apiLogout = () =>
  request('/auth/logout', {
    method: 'POST',
    headers: buildHeaders(true)
  });

export const apiGetMedicos = () =>
  request('/medicos', {
    method: 'GET',
    headers: buildHeaders(true)
  });

export const apiGetHorariosMedico = (idMedico) =>
  request(`/medicos/${idMedico}/horarios`, {
    method: 'GET',
    headers: buildHeaders(true)
  });

export const apiGetDisponibilidad = (idMedico, fecha) =>
  request(`/medicos/${idMedico}/disponibilidad?fecha=${encodeURIComponent(fecha)}`, {
    method: 'GET',
    headers: buildHeaders(true)
  });

export const apiCrearCita = (payload) =>
  request('/citas/crear', {
    method: 'POST',
    headers: buildHeaders(true),
    body: JSON.stringify(payload)
  });

export const apiGetMisCitas = () =>
  request('/citas', {
    method: 'GET',
    headers: buildHeaders(true)
  });

export const apiCancelarCita = (idCita) =>
  request(`/citas/${idCita}/cancelar`, {
    method: 'DELETE',
    headers: buildHeaders(true)
  });

// Médico
export const apiGetMisCitasMedico = () =>
  request('/medico/mis-citas', {
    method: 'GET',
    headers: buildHeaders(true)
  });

export const apiMarcarCitaCompletada = (idCita) =>
  request(`/medico/cita-completada/${idCita}`, {
    method: 'PUT',
    headers: buildHeaders(true),
    body: JSON.stringify({})
  });

// Admin
export const apiGetAllCitas = () =>
  request('/admin/citas', {
    method: 'GET',
    headers: buildHeaders(true)
  });

export const apiGetAllUsuarios = () =>
  request('/admin/usuarios', {
    method: 'GET',
    headers: buildHeaders(true)
  });

export const apiGetAllMedicos = () =>
  request('/admin/medicos', {
    method: 'GET',
    headers: buildHeaders(true)
  });

export const apiGetEstadisticas = () =>
  request('/admin/estadisticas', {
    method: 'GET',
    headers: buildHeaders(true)
  });

export const apiGetEstadisticasMedicos = () =>
  request('/admin/estadisticas/medicos', {
    method: 'GET',
    headers: buildHeaders(true)
  });

export const apiGetEstadisticasTiempo = (periodo) =>
  request(`/admin/estadisticas/tiempo?periodo=${encodeURIComponent(periodo)}`, {
    method: 'GET',
    headers: buildHeaders(true)
  });

export const apiGetPerfilAdmin = () =>
  request('/admin/perfil', {
    method: 'GET',
    headers: buildHeaders(true)
  });

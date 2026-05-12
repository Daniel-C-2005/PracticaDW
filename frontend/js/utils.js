export const API_BASE_URL = 'http://localhost:3000/api';

export const getToken = () => localStorage.getItem('token') || '';

export const setAuthSession = (token, user) => {
  localStorage.setItem('token', token);
  localStorage.setItem('user', JSON.stringify(user));
};

export const clearAuthSession = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
};

export const getUser = () => {
  const raw = localStorage.getItem('user');
  if (!raw) return null;

  try {
    return JSON.parse(raw);
  } catch (_err) {
    return null;
  }
};

export const formatDateEs = (isoDate) => {
  // Extrae solo la fecha (YYYY-MM-DD) si viene con hora o timestamp
  const dateStr = String(isoDate).split(' ')[0].split('T')[0];
  const d = new Date(`${dateStr}T00:00:00Z`);
  
  if (isNaN(d.getTime())) {
    return 'Sin fecha';
  }
  
  return d.toLocaleDateString('es-MX', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
};

export const formatTime = (timeStr) => String(timeStr).slice(0, 5);

export const requireAuth = () => {
  if (!getToken()) {
    window.location.href = '../index.html';
  }
};

export const requireRole = (requiredRole) => {
  const user = getUser();
  if (!user || user.rol !== requiredRole) {
    alert(`Acceso denegado. Se requiere rol: ${requiredRole}`);
    clearAuthSession();
    window.location.href = '../index.html';
  }
};

export const showAlert = (container, message, type = 'error') => {
  if (!container) return;
  container.innerHTML = `<div class="alert ${type}">${message}</div>`;
  setTimeout(() => {
    container.innerHTML = '';
  }, 4000);
};

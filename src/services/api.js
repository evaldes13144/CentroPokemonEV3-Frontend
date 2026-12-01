const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1';

const TOKEN_KEY = 'cp_jwt_token';
const USER_KEY = 'cp_usuario_sesion';

export function obtenerToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function guardarToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export function obtenerUsuarioGuardado() {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function guardarUsuarioGuardado(usuario) {
  if (usuario) {
    localStorage.setItem(USER_KEY, JSON.stringify(usuario));
  } else {
    localStorage.removeItem(USER_KEY);
  }
}

export function limpiarSesionStorage() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

async function request(endpoint, options = {}) {
  const { auth = false, headers = {}, body, ...rest } = options;
  const finalHeaders = {
    Accept: 'application/json',
    ...headers,
  };

  if (body !== undefined && !(body instanceof FormData)) {
    finalHeaders['Content-Type'] = 'application/json';
  }

  const token = obtenerToken();
  if (auth && token) {
    finalHeaders.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...rest,
    headers: finalHeaders,
    body: body !== undefined && !(body instanceof FormData) ? JSON.stringify(body) : body,
  });

  if (response.status === 204) {
    return null;
  }

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await response.json();
  }

  if (!response.ok) {
    if (response.status === 401 && auth) {
      limpiarSesionStorage();
      window.dispatchEvent(new CustomEvent('cp:unauthorized'));
    }

    let message = data?.message || `Error HTTP ${response.status}`;
    if (data?.validationErrors) {
      const detalles = Object.values(data.validationErrors).join('. ');
      if (detalles) message = detalles;
    }

    const error = new Error(message);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export const authApi = {
  login: (credenciales) =>
    request('/auth/login', {
      method: 'POST',
      body: credenciales,
    }),

  register: (datos) =>
    request('/auth/register', {
      method: 'POST',
      body: datos,
    }),

  me: () =>
    request('/auth/me', {
      method: 'GET',
      auth: true,
    }),

  refresh: () =>
    request('/auth/refresh', {
      method: 'POST',
      auth: true,
    }),
};

export const categoriasApi = {
  listar: () => request('/categorias', { method: 'GET' }),
  obtenerPorId: (id) => request(`/categorias/${id}`, { method: 'GET' }),
  crear: (datos) => request('/categorias', { method: 'POST', body: datos, auth: true }),
  actualizar: (id, datos) => request(`/categorias/${id}`, { method: 'PUT', body: datos, auth: true }),
  eliminar: (id) => request(`/categorias/${id}`, { method: 'DELETE', auth: true }),
};

export const serviciosApi = {
  listar: (params = {}) => {
    const query = new URLSearchParams();
    if (params.categoriaId) query.set('categoriaId', params.categoriaId);
    if (params.buscar) query.set('buscar', params.buscar);
    if (params.soloActivos !== undefined) query.set('soloActivos', String(params.soloActivos));
    const qs = query.toString();
    return request(`/servicios${qs ? `?${qs}` : ''}`, { method: 'GET' });
  },
  obtenerPorId: (id) => request(`/servicios/${id}`, { method: 'GET' }),
  crear: (datos) => request('/servicios', { method: 'POST', body: datos, auth: true }),
  actualizar: (id, datos) => request(`/servicios/${id}`, { method: 'PUT', body: datos, auth: true }),
  eliminar: (id) => request(`/servicios/${id}`, { method: 'DELETE', auth: true }),
};

export const boletasApi = {
  listarTodas: () => request('/boletas', { method: 'GET', auth: true }),
  misBoletas: () => request('/boletas/mis-boletas', { method: 'GET', auth: true }),
  obtenerPorId: (id) => request(`/boletas/${id}`, { method: 'GET', auth: true }),
  crear: (datos) => request('/boletas', { method: 'POST', body: datos, auth: true }),
  actualizarEstado: (id, estado) =>
    request(`/boletas/${id}/estado`, {
      method: 'PATCH',
      body: { estado },
      auth: true,
    }),
  eliminar: (id) => request(`/boletas/${id}`, { method: 'DELETE', auth: true }),
};

export const usuariosApi = {
  listar: () => request('/usuarios', { method: 'GET', auth: true }),
  obtenerPorId: (id) => request(`/usuarios/${id}`, { method: 'GET', auth: true }),
  crear: (datos) => request('/usuarios', { method: 'POST', body: datos, auth: true }),
  actualizar: (id, datos) => request(`/usuarios/${id}`, { method: 'PUT', body: datos, auth: true }),
  eliminar: (id) => request(`/usuarios/${id}`, { method: 'DELETE', auth: true }),
};

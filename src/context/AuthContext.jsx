import { useEffect, useState, useCallback } from 'react';
import { AuthContext } from './useAuth';
import {
  authApi,
  obtenerToken,
  guardarToken,
  obtenerUsuarioGuardado,
  guardarUsuarioGuardado,
  limpiarSesionStorage,
} from '../services/api';

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(() => obtenerUsuarioGuardado());
  const [token, setToken] = useState(() => obtenerToken());
  const [cargandoSesion, setCargandoSesion] = useState(() => Boolean(obtenerToken()));

  const cerrarSesion = useCallback(() => {
    limpiarSesionStorage();
    setToken(null);
    setUsuario(null);
  }, []);

  useEffect(() => {
    let activo = true;

    async function validarSesionPersistente() {
      const tokenActual = obtenerToken();
      if (!tokenActual) {
        if (activo) setCargandoSesion(false);
        return;
      }

      try {
        const perfil = await authApi.me();
        if (!activo) return;
        const datosUsuario = {
          id: perfil.id,
          nombre: perfil.nombre,
          email: perfil.email,
          rol: perfil.rol,
        };
        guardarUsuarioGuardado(datosUsuario);
        setUsuario(datosUsuario);
        setToken(tokenActual);
      } catch {
        if (!activo) return;
        cerrarSesion();
      } finally {
        if (activo) setCargandoSesion(false);
      }
    }

    validarSesionPersistente();

    const manejarUnauthorized = () => {
      cerrarSesion();
    };
    window.addEventListener('cp:unauthorized', manejarUnauthorized);

    return () => {
      activo = false;
      window.removeEventListener('cp:unauthorized', manejarUnauthorized);
    };
  }, [cerrarSesion]);

  const iniciarSesion = useCallback(async ({ email, password }) => {
    const resp = await authApi.login({ email, password });
    const datosUsuario = {
      id: resp.id,
      nombre: resp.nombre,
      email: resp.email,
      rol: resp.rol,
    };
    guardarToken(resp.token);
    guardarUsuarioGuardado(datosUsuario);
    setToken(resp.token);
    setUsuario(datosUsuario);
    return datosUsuario;
  }, []);

  const registrar = useCallback(async ({ nombre, email, password }) => {
    const resp = await authApi.register({ nombre, email, password });
    const datosUsuario = {
      id: resp.id,
      nombre: resp.nombre,
      email: resp.email,
      rol: resp.rol,
    };
    guardarToken(resp.token);
    guardarUsuarioGuardado(datosUsuario);
    setToken(resp.token);
    setUsuario(datosUsuario);
    return datosUsuario;
  }, []);

  const renovarToken = useCallback(async () => {
    const resp = await authApi.refresh();
    guardarToken(resp.token);
    setToken(resp.token);
    return resp.token;
  }, []);

  const tieneRol = useCallback(
    (...roles) => Boolean(usuario && roles.includes(usuario.rol)),
    [usuario]
  );

  return (
    <AuthContext.Provider
      value={{
        usuario,
        token,
        cargandoSesion,
        isAuthenticated: Boolean(usuario && token),
        iniciarSesion,
        registrar,
        cerrarSesion,
        renovarToken,
        tieneRol,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

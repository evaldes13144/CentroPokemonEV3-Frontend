import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';

export default function LoginPage({ onNotificar }) {
  const { iniciarSesion } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mostrarPass, setMostrarPass] = useState(false);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const manejarSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setEnviando(true);
    try {
      const user = await iniciarSesion({
        email: email.trim(),
        password,
      });

      if (onNotificar) {
        onNotificar(`Bienvenido, ${user.nombre}.`, 'success');
      }

      if (user.rol === 'ADMIN') {
        navigate('/admin');
      } else if (user.rol === 'VENDEDOR') {
        navigate('/vendedor/productos');
      } else {
        const destino =
          location.state?.from &&
          !location.state.from.startsWith('/admin') &&
          !location.state.from.startsWith('/vendedor')
            ? location.state.from
            : '/';
        navigate(destino);
      }
    } catch (err) {
      setError(err.message || 'Correo o contraseña incorrectos.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <section className="auth-card">
      <form className="card" onSubmit={manejarSubmit}>
        <h2>Iniciar Sesión</h2>
        <p className="texto-secundario">Ingresa con tu correo y contraseña para acceder a tu cuenta.</p>

        {location.state?.from === '/checkout' && (
          <p className="mensaje-info">
            Inicia sesión o crea una cuenta para finalizar tu compra y emitir tu boleta.
          </p>
        )}

        {error && <p className="mensaje-error" role="alert">{error}</p>}

        <div className="campo">
          <label htmlFor="login-email">Correo Electrónico</label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="correo@centropokemon.cl"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="campo">
          <label htmlFor="login-password">Contraseña</label>
          <div className="password-wrap">
            <input
              id="login-password"
              type={mostrarPass ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Ingresa tu contraseña"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              className="btn-secondary btn-sm"
              onClick={() => setMostrarPass((v) => !v)}
            >
              {mostrarPass ? 'Ocultar' : 'Ver'}
            </button>
          </div>
        </div>

        <button type="submit" className="btn" disabled={enviando} style={{ marginTop: '0.35rem' }}>
          {enviando ? 'Ingresando...' : 'Ingresar'}
        </button>

        <p className="texto-secundario" style={{ textAlign: 'center', marginTop: '0.5rem', marginBottom: 0 }}>
          ¿Aún no tienes cuenta? <Link to="/registro">Crear cuenta</Link>
        </p>
      </form>
    </section>
  );
}

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';

export default function RegistroPage({ onNotificar }) {
  const { registrar } = useAuth();
  const navigate = useNavigate();

  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mostrarPass, setMostrarPass] = useState(false);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const manejarSubmit = async (e) => {
    e.preventDefault();
    if (!nombre.trim() || !email.trim() || password.length < 6) {
      setError('Completa nombre, correo y una contraseña de al menos 6 caracteres.');
      return;
    }

    setError('');
    setEnviando(true);
    try {
      const user = await registrar({
        nombre: nombre.trim(),
        email: email.trim(),
        password,
      });
      if (onNotificar) {
        onNotificar(`Cuenta creada. ¡Bienvenido, ${user.nombre}!`, 'success');
      }
      navigate('/');
    } catch (err) {
      setError(err.message || 'No se pudo completar el registro.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <section className="auth-card">
      <form className="card" onSubmit={manejarSubmit}>
        <h2>Crear Cuenta</h2>
        <p className="texto-secundario">Regístrate como entrenador para comprar y revisar tus boletas.</p>

        {error && <p className="mensaje-error" role="alert">{error}</p>}

        <div className="campo">
          <label htmlFor="reg-nombre">Nombre completo</label>
          <input
            id="reg-nombre"
            type="text"
            autoComplete="name"
            placeholder="Ej: Misty Waterflower"
            required
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
          />
        </div>

        <div className="campo">
          <label htmlFor="reg-email">Correo Electrónico</label>
          <input
            id="reg-email"
            type="email"
            autoComplete="email"
            placeholder="entrenador@centropokemon.cl"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="campo">
          <label htmlFor="reg-pass">Contraseña (mínimo 6 caracteres)</label>
          <div className="password-wrap">
            <input
              id="reg-pass"
              type={mostrarPass ? 'text' : 'password'}
              autoComplete="new-password"
              minLength={6}
              placeholder="Mínimo 6 caracteres"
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
          {enviando ? 'Creando cuenta...' : 'Crear Cuenta'}
        </button>

        <p className="texto-secundario" style={{ textAlign: 'center', marginTop: '0.5rem', marginBottom: 0 }}>
          ¿Ya tienes una cuenta? <Link to="/login">Iniciar sesión</Link>
        </p>
      </form>
    </section>
  );
}

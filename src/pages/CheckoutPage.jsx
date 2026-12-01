import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { boletasApi } from '../services/api';
import { regionesComunas } from '../data/pokemonDB';

export default function CheckoutPage({
  carrito,
  subtotalCarrito,
  ivaEstimado,
  totalEstimado,
  onCompraExitosa,
}) {
  const { usuario } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    calle: '',
    depto: '',
    region: 'Región Metropolitana de Santiago',
    comuna: 'Santiago',
    indicaciones: '',
  });
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const manejarCompra = async (e) => {
    e.preventDefault();
    if (carrito.length === 0) {
      setError('Tu carrito está vacío.');
      return;
    }
    if (!form.calle.trim()) {
      setError('Ingresa la calle de entrega.');
      return;
    }

    setError('');
    setEnviando(true);
    try {
      const direccion = `${form.calle.trim()}${form.depto.trim() ? `, ${form.depto.trim()}` : ''}, ${form.comuna}, ${form.region}`;
      const observaciones = form.indicaciones.trim()
        ? `${direccion} | ${form.indicaciones.trim()}`
        : direccion;

      const boletaCreada = await boletasApi.crear({
        items: carrito.map((item) => ({
          servicioId: item.id,
          cantidad: item.cantidad || 1,
        })),
        observaciones,
      });

      await onCompraExitosa(boletaCreada);
      navigate('/pago-correcto');
    } catch (err) {
      setError(err.message || 'No se pudo registrar la compra.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <section>
      <div className="page-header">
        <div>
          <h2>Finalizar Compra</h2>
          <p>Confirma tu dirección de entrega para generar la boleta oficial.</p>
        </div>
      </div>

      {error && <p className="mensaje-error" role="alert">{error}</p>}

      {carrito.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>
          <p className="texto-secundario">No hay productos en tu carrito.</p>
          <div>
            <button className="btn" onClick={() => navigate('/servicios')}>Ir al Catálogo</button>
          </div>
        </div>
      ) : (
        <div className="checkout-grid">
          <form className="card" onSubmit={manejarCompra}>
            <h3>Datos del Cliente y Entrega</h3>
            <div className="grid-form">
              <div className="campo">
                <label>Cliente</label>
                <input type="text" value={usuario?.nombre || ''} disabled />
              </div>
              <div className="campo">
                <label>Correo</label>
                <input type="email" value={usuario?.email || ''} disabled />
              </div>
              <div className="campo">
                <label htmlFor="chk-calle">Calle y número *</label>
                <input
                  id="chk-calle"
                  type="text"
                  required
                  value={form.calle}
                  onChange={(e) => setForm({ ...form, calle: e.target.value })}
                  placeholder="Ej: Av. Principal 123"
                />
              </div>
              <div className="campo">
                <label htmlFor="chk-depto">Departamento / Casa (opcional)</label>
                <input
                  id="chk-depto"
                  type="text"
                  value={form.depto}
                  onChange={(e) => setForm({ ...form, depto: e.target.value })}
                  placeholder="Ej: Depto 603"
                />
              </div>
              <div className="campo">
                <label htmlFor="chk-region">Región *</label>
                <select
                  id="chk-region"
                  value={form.region}
                  onChange={(e) => {
                    const nuevaRegion = e.target.value;
                    setForm({
                      ...form,
                      region: nuevaRegion,
                      comuna: regionesComunas[nuevaRegion][0],
                    });
                  }}
                >
                  {Object.keys(regionesComunas).map((reg) => (
                    <option key={reg} value={reg}>{reg}</option>
                  ))}
                </select>
              </div>
              <div className="campo">
                <label htmlFor="chk-comuna">Comuna *</label>
                <select
                  id="chk-comuna"
                  value={form.comuna}
                  onChange={(e) => setForm({ ...form, comuna: e.target.value })}
                >
                  {(regionesComunas[form.region] || []).map((com) => (
                    <option key={com} value={com}>{com}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="campo" style={{ marginTop: '0.75rem' }}>
              <label htmlFor="chk-ind">Indicaciones de entrega (opcional)</label>
              <textarea
                id="chk-ind"
                rows="2"
                value={form.indicaciones}
                onChange={(e) => setForm({ ...form, indicaciones: e.target.value })}
                placeholder="Ej: Dejar en conserjería o llamar al llegar."
              />
            </div>

            <div style={{ display: 'flex', gap: '10px', marginTop: '0.75rem', flexWrap: 'wrap' }}>
              <button type="submit" className="btn-add" disabled={enviando}>
                {enviando
                  ? 'Emitiendo boleta...'
                  : `Confirmar Compra · $${totalEstimado.toLocaleString('es-CL')}`}
              </button>
              <button type="button" className="btn-secondary" onClick={() => navigate('/carrito')}>
                Volver al Carrito
              </button>
            </div>
          </form>

          <aside className="card">
            <h3>Resumen de tu Pedido</h3>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
              {carrito.map((item) => (
                <li
                  key={item.id}
                  style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: '0.45rem' }}
                >
                  <span>
                    {item.nombre} <small className="texto-secundario">× {item.cantidad || 1}</small>
                  </span>
                  <strong>${(Number(item.precio) * (item.cantidad || 1)).toLocaleString('es-CL')}</strong>
                </li>
              ))}
            </ul>
            <div className="carrito-resumen" style={{ borderTop: 'none', paddingTop: '0.25rem' }}>
              <p className="texto-secundario">Subtotal neto: <strong>${subtotalCarrito.toLocaleString('es-CL')}</strong></p>
              <p className="texto-secundario">IVA (19%): <strong>${ivaEstimado.toLocaleString('es-CL')}</strong></p>
              <h3>Total: ${totalEstimado.toLocaleString('es-CL')} Pokédolares</h3>
            </div>
          </aside>
        </div>
      )}
    </section>
  );
}

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { boletasApi } from '../services/api';
import BoletaDetalleCard from '../components/BoletaDetalleCard';

export default function MisBoletasPage() {
  const navigate = useNavigate();
  const [boletas, setBoletas] = useState([]);
  const [seleccionada, setSeleccionada] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let activo = true;
    boletasApi
      .misBoletas()
      .then((data) => {
        if (activo) setBoletas(data || []);
      })
      .catch((err) => {
        if (activo) setError(err.message);
      })
      .finally(() => {
        if (activo) setCargando(false);
      });
    return () => {
      activo = false;
    };
  }, []);

  if (seleccionada) {
    return (
      <section>
        <div className="page-header no-print">
          <div>
            <h2>Detalle de mi Compra</h2>
          </div>
          <button className="btn btn-sm" onClick={() => window.print()}>
            Imprimir Boleta
          </button>
        </div>
        <BoletaDetalleCard boleta={seleccionada} onVolver={() => setSeleccionada(null)} />
      </section>
    );
  }

  return (
    <section>
      <div className="page-header">
        <div>
          <h2>Mis Compras y Boletas</h2>
          <p>Historial completo de tus compras registradas en Centro Pokémon.</p>
        </div>
      </div>

      {error && <p className="mensaje-error" role="alert">{error}</p>}

      {cargando ? (
        <p className="texto-secundario">Cargando historial de compras...</p>
      ) : boletas.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '2.5rem' }}>
          <p className="texto-secundario">Todavía no tienes compras registradas.</p>
          <div>
            <button className="btn" onClick={() => navigate('/servicios')}>
              Explorar Catálogo
            </button>
          </div>
        </div>
      ) : (
        <div className="card">
          <div className="tabla-responsive">
            <table className="tabla-carrito">
              <thead>
                <tr>
                  <th>N° Boleta</th>
                  <th>Fecha</th>
                  <th>Estado</th>
                  <th>Total</th>
                  <th>Acción</th>
                </tr>
              </thead>
              <tbody>
                {boletas.map((b) => (
                  <tr key={b.id}>
                    <td><strong>{b.numeroBoleta}</strong></td>
                    <td>{b.fechaEmision ? new Date(b.fechaEmision).toLocaleDateString('es-CL') : '-'}</td>
                    <td>
                      <span className={`estado-badge estado-${(b.estado || '').toLowerCase()}`}>
                        {b.estado}
                      </span>
                    </td>
                    <td>${Number(b.total).toLocaleString('es-CL')}</td>
                    <td>
                      <button className="btn-secondary btn-sm" onClick={() => setSeleccionada(b)}>
                        Ver Detalle
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}

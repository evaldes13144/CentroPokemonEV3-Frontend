import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { boletasApi, serviciosApi } from '../services/api';
import { ListaProductos } from '../components/ComponentesTienda';
import BoletaDetalleCard from '../components/BoletaDetalleCard';

export function VendedorProductosPage({ productos, categorias = [] }) {
  const navigate = useNavigate();
  const [busqueda, setBusqueda] = useState('');
  const [categoriaId, setCategoriaId] = useState('todos');

  const filtrados = productos.filter((p) => {
    const okCat = categoriaId === 'todos' || String(p.categoriaId) === String(categoriaId);
    const okTxt = p.nombre.toLowerCase().includes(busqueda.trim().toLowerCase());
    return okCat && okTxt;
  });

  return (
    <section>
      <div className="page-header">
        <div>
          <h2>Catálogo de Productos (Vista Vendedor)</h2>
          <p>Consulta de inventario y detalle de productos en modo solo lectura.</p>
        </div>
      </div>

      <div className="filtros-bar">
        <label htmlFor="vend-buscar">Buscar:</label>
        <input
          id="vend-buscar"
          type="text"
          placeholder="Nombre del producto..."
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />

        {categorias.length > 0 && (
          <>
            <label htmlFor="vend-cat">Categoría:</label>
            <select id="vend-cat" value={categoriaId} onChange={(e) => setCategoriaId(e.target.value)}>
              <option value="todos">Todas</option>
              {categorias.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.nombre}
                </option>
              ))}
            </select>
          </>
        )}
      </div>

      <ListaProductos
        productos={filtrados}
        mostrarBotonAgregar={false}
        onVerDetalle={(item) => navigate(`/vendedor/productos/${item.id}`)}
      />
    </section>
  );
}

export function VendedorProductoDetallePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [producto, setProducto] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let activo = true;
    serviciosApi
      .obtenerPorId(id)
      .then((data) => {
        if (activo) setProducto(data);
      })
      .catch((err) => {
        if (activo) setError(err.message);
      });
    return () => {
      activo = false;
    };
  }, [id]);

  if (error) {
    return (
      <section className="detalle-container">
        <p className="mensaje-error" role="alert">{error}</p>
        <button className="btn-secondary" onClick={() => navigate('/vendedor/productos')}>
          ← Volver a Productos
        </button>
      </section>
    );
  }

  if (!producto) {
    return <p className="texto-secundario">Cargando detalle del producto...</p>;
  }

  const precioVigente = producto.oferta && producto.precioOferta !== null ? producto.precioOferta : producto.precio;

  return (
    <section className="detalle-container">
      <button className="btn-secondary btn-sm" onClick={() => navigate('/vendedor/productos')}>
        ← Volver a Productos
      </button>
      <div className="card" style={{ marginTop: '1rem' }}>
        <div className="detalle-layout">
          <div className="detalle-media">
            {producto.imagen ? (
              <img src={producto.imagen} alt={producto.nombre} className="poke-img-large" />
            ) : (
              <div className="img-placeholder" aria-hidden="true" />
            )}
          </div>
          <div>
            <h2>{producto.nombre}</h2>
            <p className="texto-secundario"><strong>Categoría:</strong> {producto.categoria}</p>
            <p>{producto.descripcion}</p>
            <p><strong>Stock disponible:</strong> {producto.stock} unidades</p>
            <p><strong>Stock crítico:</strong> {producto.critico ?? 5} unidades</p>
            <p>
              <strong>Estado:</strong>{' '}
              <span className={`estado-badge ${producto.activo !== false ? 'estado-activo' : 'estado-inactivo'}`}>
                {producto.activo !== false ? 'Activo' : 'Inactivo'}
              </span>
            </p>
            <h3>Precio vigente: ${Number(precioVigente).toLocaleString('es-CL')} Pokédolares</h3>
          </div>
        </div>
      </div>
    </section>
  );
}

export function VendedorOrdenesPage() {
  const navigate = useNavigate();
  const [ordenes, setOrdenes] = useState([]);
  const [filtroEstado, setFiltroEstado] = useState('TODOS');
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let activo = true;
    boletasApi
      .listarTodas()
      .then((data) => {
        if (activo) setOrdenes(data || []);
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

  const ordenesFiltradas = ordenes.filter((o) => {
    const okEst = filtroEstado === 'TODOS' || o.estado === filtroEstado;
    const q = busqueda.trim().toLowerCase();
    const okTxt =
      !q ||
      (o.numeroBoleta || '').toLowerCase().includes(q) ||
      (o.usuarioNombre || '').toLowerCase().includes(q);
    return okEst && okTxt;
  });

  return (
    <section>
      <div className="page-header">
        <div>
          <h2>Órdenes y Boletas (Vista Vendedor)</h2>
          <p>Listado y detalle completo de órdenes emitidas.</p>
        </div>
      </div>

      {error && <p className="mensaje-error" role="alert">{error}</p>}

      <div className="filtros-bar">
        <label htmlFor="vend-ord-buscar">Buscar:</label>
        <input
          id="vend-ord-buscar"
          type="text"
          placeholder="N° boleta o cliente..."
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
        <label htmlFor="vend-ord-estado">Estado:</label>
        <select id="vend-ord-estado" value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)}>
          <option value="TODOS">Todos</option>
          <option value="PENDIENTE">PENDIENTE</option>
          <option value="PAGADA">PAGADA</option>
          <option value="COMPLETADA">COMPLETADA</option>
          <option value="CANCELADA">CANCELADA</option>
        </select>
      </div>

      {cargando ? (
        <p className="texto-secundario">Cargando órdenes...</p>
      ) : ordenesFiltradas.length === 0 ? (
        <div className="card">
          <p className="texto-secundario">No hay órdenes que coincidan con el filtro.</p>
        </div>
      ) : (
        <div className="card">
          <div className="tabla-responsive">
            <table className="tabla-carrito">
              <thead>
                <tr>
                  <th>Boleta</th>
                  <th>Cliente</th>
                  <th>Fecha</th>
                  <th>Estado</th>
                  <th>Total</th>
                  <th>Detalle</th>
                </tr>
              </thead>
              <tbody>
                {ordenesFiltradas.map((o) => (
                  <tr key={o.id}>
                    <td><strong>{o.numeroBoleta}</strong></td>
                    <td>{o.usuarioNombre}</td>
                    <td>{o.fechaEmision ? new Date(o.fechaEmision).toLocaleDateString('es-CL') : '-'}</td>
                    <td>
                      <span className={`estado-badge estado-${(o.estado || '').toLowerCase()}`}>
                        {o.estado}
                      </span>
                    </td>
                    <td>${Number(o.total).toLocaleString('es-CL')}</td>
                    <td>
                      <button className="btn-secondary btn-sm" onClick={() => navigate(`/vendedor/ordenes/${o.id}`)}>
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

export function VendedorOrdenDetallePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [boleta, setBoleta] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let activo = true;
    boletasApi
      .obtenerPorId(id)
      .then((data) => {
        if (activo) setBoleta(data);
      })
      .catch((err) => {
        if (activo) setError(err.message);
      });
    return () => {
      activo = false;
    };
  }, [id]);

  if (error) {
    return (
      <section>
        <p className="mensaje-error" role="alert">{error}</p>
        <button className="btn-secondary" onClick={() => navigate('/vendedor/ordenes')}>
          ← Volver a Órdenes
        </button>
      </section>
    );
  }

  if (!boleta) {
    return <p className="texto-secundario">Cargando detalle de orden...</p>;
  }

  return (
    <section>
      <h2>Detalle de Orden</h2>
      <BoletaDetalleCard boleta={boleta} onVolver={() => navigate('/vendedor/ordenes')} />
    </section>
  );
}

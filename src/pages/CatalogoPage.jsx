import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { serviciosApi } from '../services/api';
import { ListaProductos } from '../components/ComponentesTienda';

export function CatalogoPage({
  productos,
  categorias,
  filtroCategoria,
  onCambiarCategoria,
  busqueda,
  onLimpiarFiltros,
  cargando,
  onAgregar,
}) {
  const navigate = useNavigate();

  const serviciosFiltrados = productos.filter((s) => {
    const coincideCat = filtroCategoria === 'todos' || String(s.categoriaId) === String(filtroCategoria);
    const coincideTexto = s.nombre.toLowerCase().includes(busqueda.trim().toLowerCase());
    return coincideCat && coincideTexto;
  });

  return (
    <section>
      <div className="page-header">
        <div>
          <h2>Catálogo de Servicios y Suministros</h2>
          <p>{serviciosFiltrados.length} productos disponibles</p>
        </div>
      </div>

      <div className="filtros-bar">
        <label htmlFor="cat">Filtrar por categoría:</label>
        <select
          id="cat"
          value={filtroCategoria}
          onChange={(e) => onCambiarCategoria(e.target.value)}
        >
          <option value="todos">Todos los servicios</option>
          {categorias.map((c) => (
            <option key={c.id} value={String(c.id)}>
              {c.nombre}
            </option>
          ))}
        </select>

        {(filtroCategoria !== 'todos' || busqueda) && (
          <button className="btn-secondary btn-sm" onClick={onLimpiarFiltros}>
            Limpiar filtros
          </button>
        )}
      </div>

      {cargando ? (
        <p className="texto-secundario">Cargando catálogo...</p>
      ) : (
        <ListaProductos
          productos={serviciosFiltrados}
          onAgregar={onAgregar}
          onVerDetalle={(item) => navigate(`/servicios/${item.id}`)}
        />
      )}
    </section>
  );
}

export function DetalleProductoPage({ productos, onAgregar }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const productoLocal = productos.find((p) => String(p.id) === String(id)) || null;
  const [productoRemoto, setProductoRemoto] = useState(null);
  const [cantidad, setCantidad] = useState(1);
  const [error, setError] = useState('');

  useEffect(() => {
    if (productoLocal) return;
    let activo = true;
    serviciosApi
      .obtenerPorId(id)
      .then((data) => {
        if (activo) setProductoRemoto(data);
      })
      .catch((err) => {
        if (activo) setError(err.message);
      });
    return () => {
      activo = false;
    };
  }, [id, productoLocal]);

  const producto = productoLocal || productoRemoto;

  if (error) {
    return (
      <section className="detalle-container">
        <p className="mensaje-error" role="alert">{error}</p>
        <button className="btn-secondary" onClick={() => navigate('/servicios')}>
          ← Volver al Catálogo
        </button>
      </section>
    );
  }

  if (!producto) {
    return <p className="texto-secundario">Cargando producto...</p>;
  }

  const tieneOferta = Boolean(producto.oferta && producto.precioOferta !== null && producto.precioOferta !== undefined);
  const precioVigente = Number(tieneOferta ? producto.precioOferta : producto.precio);
  const rutaImagen = producto.imagen || producto.img;
  const stock = producto.stock ?? 0;

  return (
    <section className="detalle-container">
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
        <button className="btn-secondary btn-sm" onClick={() => navigate('/servicios')}>
          ← Volver al Catálogo
        </button>
        <span className="texto-secundario">
          Servicios / {producto.categoria} / {producto.nombre}
        </span>
      </div>

      <div className="card">
        <div className="detalle-layout">
          <div className="detalle-media">
            {rutaImagen ? (
              <img src={rutaImagen} alt={producto.nombre} className="poke-img-large" />
            ) : (
              <div className="img-placeholder" aria-hidden="true" />
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div className="card-badges">
              {tieneOferta && <span className="badge-oferta">¡OFERTA!</span>}
              {precioVigente === 0 && <span className="badge-gratis">GRATIS</span>}
              {stock <= 0 ? (
                <span className="badge-agotado">AGOTADO</span>
              ) : stock <= (producto.critico ?? 5) ? (
                <span className="badge-stock-bajo">Últimas {stock} unidades</span>
              ) : null}
            </div>

            <h2>{producto.nombre}</h2>
            <p className="texto-secundario">
              <strong>Categoría:</strong> {producto.categoria}
            </p>
            <p>{producto.descripcion || 'Suministro oficial certificado por el Centro Pokémon.'}</p>

            <p className="precio-linea" style={{ fontSize: '1.35rem' }}>
              {tieneOferta ? (
                <>
                  <span className="precio-tachado">${Number(producto.precio).toLocaleString('es-CL')}</span>
                  <span className="precio-oferta">${precioVigente.toLocaleString('es-CL')} Pokédolares</span>
                </>
              ) : (
                <span>${precioVigente.toLocaleString('es-CL')} Pokédolares</span>
              )}
            </p>

            <p className="texto-secundario">
              Stock disponible: <strong>{stock}</strong> unidades
            </p>

            {stock > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', marginTop: '0.25rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <button
                    type="button"
                    className="btn-qty"
                    onClick={() => setCantidad((c) => Math.max(1, c - 1))}
                    disabled={cantidad <= 1}
                  >
                    -
                  </button>
                  <span style={{ minWidth: '24px', textAlign: 'center', fontWeight: 600 }}>{cantidad}</span>
                  <button
                    type="button"
                    className="btn-qty"
                    onClick={() => setCantidad((c) => Math.min(stock, c + 1))}
                    disabled={cantidad >= stock}
                  >
                    +
                  </button>
                </div>

                <button className="btn-add" onClick={() => onAgregar(producto, cantidad)}>
                  Añadir al Carrito
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  Routes,
  Route,
  Navigate,
  useNavigate,
  useLocation,
} from 'react-router-dom';
import './App.css';
import { useAuth } from './context/useAuth';
import { serviciosApi, categoriasApi } from './services/api';
import {
  blogsIniciales,
  obtenerCarritoLS,
  guardarCarritoLS,
} from './data/pokemonDB';
import {
  ListaProductos,
  FormularioContacto,
  BotonAccion,
} from './components/ComponentesTienda';
import ProtectedRoute from './components/ProtectedRoute';
import BoletaDetalleCard from './components/BoletaDetalleCard';
import { CatalogoPage, DetalleProductoPage } from './pages/CatalogoPage';
import LoginPage from './pages/LoginPage';
import RegistroPage from './pages/RegistroPage';
import CheckoutPage from './pages/CheckoutPage';
import AdminPanel from './pages/AdminPanel';
import MisBoletasPage from './pages/MisBoletasPage';
import {
  VendedorProductosPage,
  VendedorProductoDetallePage,
  VendedorOrdenesPage,
  VendedorOrdenDetallePage,
} from './pages/VendedorPanel';

export default function App() {
  const { usuario, cerrarSesion } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [cargandoCatalogo, setCargandoCatalogo] = useState(true);
  const [errorCatalogo, setErrorCatalogo] = useState('');
  const [carrito, setCarrito] = useState(() => obtenerCarritoLS());

  const [filtroCategoria, setFiltroCategoria] = useState('todos');
  const [busqueda, setBusqueda] = useState('');
  const [blogDetalle, setBlogDetalle] = useState(null);
  const [ultimaBoleta, setUltimaBoleta] = useState(null);
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const esVendedor = usuario?.rol === 'VENDEDOR';
  const esAdmin = usuario?.rol === 'ADMIN';

  const mostrarToast = useCallback((texto, tipo = 'success', accion = null) => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast({ texto, tipo, accion });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const aplicarDatosCatalogo = useCallback((prods, cats) => {
    const listaProds = prods || [];
    setProductos(listaProds);
    setCategorias(cats || []);

    setCarrito((prev) => {
      const mapa = new Map(listaProds.filter((p) => p.activo !== false).map((p) => [p.id, p]));
      let cambio = false;
      const actualizado = [];

      for (const item of prev) {
        const real = mapa.get(item.id);
        if (!real || (real.stock ?? 0) <= 0) {
          cambio = true;
          continue;
        }
        const tieneOferta = Boolean(real.oferta && real.precioOferta !== null && real.precioOferta !== undefined);
        const precioVigente = Number(tieneOferta ? real.precioOferta : real.precio);
        const cantAjustada = Math.min(item.cantidad || 1, real.stock);

        if (cantAjustada !== (item.cantidad || 1) || precioVigente !== Number(item.precio) || real.stock !== item.stock) {
          cambio = true;
        }
        actualizado.push({
          ...item,
          nombre: real.nombre,
          precio: precioVigente,
          stock: real.stock,
          cantidad: cantAjustada,
        });
      }
      return cambio ? actualizado : prev;
    });

    setErrorCatalogo('');
  }, []);

  const cargarCatalogo = useCallback(async () => {
    try {
      const [prods, cats] = await Promise.all([
        serviciosApi.listar(),
        categoriasApi.listar(),
      ]);
      aplicarDatosCatalogo(prods, cats);
    } catch (err) {
      setErrorCatalogo(err.message || 'No se pudo conectar con el servidor backend.');
    } finally {
      setCargandoCatalogo(false);
    }
  }, [aplicarDatosCatalogo]);

  useEffect(() => {
    let activo = true;
    Promise.all([serviciosApi.listar(), categoriasApi.listar()])
      .then(([prods, cats]) => {
        if (activo) aplicarDatosCatalogo(prods, cats);
      })
      .catch((err) => {
        if (activo) setErrorCatalogo(err.message || 'No se pudo conectar con el servidor backend.');
      })
      .finally(() => {
        if (activo) setCargandoCatalogo(false);
      });
    return () => {
      activo = false;
    };
  }, [aplicarDatosCatalogo]);

  useEffect(() => {
    const manejarExpiracion = () => {
      mostrarToast('Tu sesión expiró. Inicia sesión nuevamente.', 'warning');
      if (location.pathname !== '/login') {
        navigate('/login', { replace: true });
      }
    };
    window.addEventListener('cp:unauthorized', manejarExpiracion);
    return () => window.removeEventListener('cp:unauthorized', manejarExpiracion);
  }, [mostrarToast, navigate, location.pathname]);

  useEffect(() => {
    guardarCarritoLS(carrito);
  }, [carrito]);

  const productosActivos = productos.filter((p) => p.activo !== false);
  const categoriasActivas = categorias.filter((c) => c.activa !== false);

  const agregarAlCarrito = (item, cantidadAgregar = 1) => {
    const stockMax = item.stock ?? 0;
    if (stockMax <= 0) {
      mostrarToast(`${item.nombre} está agotado.`, 'warning');
      return;
    }

    const tieneOferta = Boolean(item.oferta && item.precioOferta !== null && item.precioOferta !== undefined);
    const precioAplicado = tieneOferta ? Number(item.precioOferta) : Number(item.precio);
    const existente = carrito.find((p) => p.id === item.id);
    const cantidadActual = existente ? existente.cantidad || 1 : 0;

    if (cantidadActual + cantidadAgregar > stockMax) {
      mostrarToast(`Stock máximo alcanzado para ${item.nombre} (${stockMax} uds.).`, 'warning');
      return;
    }

    setCarrito((prev) => {
      const enCarrito = prev.find((p) => p.id === item.id);
      if (enCarrito) {
        return prev.map((p) =>
          p.id === item.id
            ? { ...p, precio: precioAplicado, stock: stockMax, cantidad: (p.cantidad || 1) + cantidadAgregar }
            : p
        );
      }
      return [...prev, { ...item, precio: precioAplicado, stock: stockMax, cantidad: cantidadAgregar }];
    });

    mostrarToast(`${item.nombre} añadido al carrito.`, 'success', {
      label: 'Ver carrito',
      onClick: () => navigate('/carrito'),
    });
  };

  const cambiarCantidadCarrito = (id, delta) => {
    const prodReal = productos.find((p) => p.id === id);
    const stockMax = prodReal?.stock ?? 99;

    setCarrito((prev) =>
      prev
        .map((p) => {
          if (p.id !== id) return p;
          const nueva = (p.cantidad || 1) + delta;
          if (nueva > stockMax) {
            mostrarToast(`Stock máximo disponible: ${stockMax} uds.`, 'warning');
            return p;
          }
          return { ...p, cantidad: nueva };
        })
        .filter((p) => p.cantidad > 0)
    );
  };

  const eliminarDelCarrito = (id) => {
    setCarrito((prev) => prev.filter((p) => p.id !== id));
    mostrarToast('Producto eliminado del carrito.', 'warning');
  };

  const vaciarCarrito = () => {
    setCarrito([]);
  };

  const manejarCompraExitosa = async (boletaCreada) => {
    setUltimaBoleta(boletaCreada);
    vaciarCarrito();
    await cargarCatalogo();
    mostrarToast(`Boleta ${boletaCreada.numeroBoleta} emitida con éxito.`, 'success');
  };

  const totalItemsCarrito = carrito.reduce((acc, item) => acc + (item.cantidad || 1), 0);
  const subtotalCarrito = Number(
    carrito.reduce((acc, item) => acc + Number(item.precio) * (item.cantidad || 1), 0).toFixed(2)
  );
  const ivaEstimado = Number((subtotalCarrito * 0.19).toFixed(2));
  const totalEstimado = Number((subtotalCarrito + ivaEstimado).toFixed(2));

  const serviciosFiltrados = productosActivos.filter((s) => {
    const coincideCat = filtroCategoria === 'todos' || String(s.categoriaId) === String(filtroCategoria);
    const coincideTexto = s.nombre.toLowerCase().includes(busqueda.trim().toLowerCase());
    return coincideCat && coincideTexto;
  });

  const productosEnOferta = productosActivos.filter((p) => Boolean(p.oferta));

  const manejarBusqueda = (e) => {
    e.preventDefault();
    navigate('/servicios');
  };

  const manejarLogout = () => {
    cerrarSesion();
    mostrarToast('Sesión cerrada correctamente.', 'warning');
    navigate('/');
  };

  const rutaActiva = (path) => (location.pathname === path ? 'active' : '');

  return (
    <div className="app-container">
      <header className="header">
        <div className="header-inner">
          <div className="header-top">
            <div className="logo" onClick={() => navigate(esVendedor ? '/vendedor/productos' : '/')}>
              <span className="logo-mark" aria-hidden="true" />
              <div>
                <h1>Centro Pokémon</h1>
                <span className="logo-sub">Clínica y Tienda Oficial</span>
              </div>
            </div>

            {!esVendedor && (
              <form className="buscador-header" onSubmit={manejarBusqueda}>
                <div className="buscador-input-wrap">
                  <input
                    type="text"
                    placeholder="Buscar servicios o suministros..."
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                    aria-label="Buscar producto"
                  />
                  {busqueda && (
                    <button
                      type="button"
                      className="buscador-clear"
                      aria-label="Limpiar búsqueda"
                      onClick={() => setBusqueda('')}
                    >
                      ×
                    </button>
                  )}
                </div>
                <button type="submit" className="btn-secondary btn-sm">
                  Buscar
                </button>
              </form>
            )}

            <div className="auth-buttons">
              {usuario ? (
                <>
                  <span className="user-badge">
                    {usuario.nombre}
                    <span className={`rol-pill rol-${usuario.rol.toLowerCase()}`}>{usuario.rol}</span>
                  </span>
                  <button className="btn-secondary btn-sm" onClick={manejarLogout}>
                    Cerrar Sesión
                  </button>
                </>
              ) : (
                <>
                  <button className="btn-secondary btn-sm" onClick={() => navigate('/login')}>
                    Iniciar Sesión
                  </button>
                  <button className="btn btn-sm" onClick={() => navigate('/registro')}>
                    Crear Cuenta
                  </button>
                </>
              )}
            </div>
          </div>

          {esVendedor ? (
            <nav className="navbar" aria-label="Navegación Vendedor">
              <button
                className={location.pathname.startsWith('/vendedor/productos') ? 'active' : ''}
                onClick={() => navigate('/vendedor/productos')}
              >
                Productos
              </button>
              <button
                className={location.pathname.startsWith('/vendedor/ordenes') ? 'active' : ''}
                onClick={() => navigate('/vendedor/ordenes')}
              >
                Órdenes
              </button>
            </nav>
          ) : (
            <nav className="navbar" aria-label="Navegación Principal">
              <button className={rutaActiva('/')} onClick={() => navigate('/')}>Inicio</button>
              <button className={rutaActiva('/servicios')} onClick={() => navigate('/servicios')}>Servicios</button>
              <button className={rutaActiva('/categorias')} onClick={() => navigate('/categorias')}>Categorías</button>
              <button className={rutaActiva('/ofertas')} onClick={() => navigate('/ofertas')}>Ofertas</button>
              <button className={rutaActiva('/pokedex')} onClick={() => navigate('/pokedex')}>Pokédex</button>
              <button className={rutaActiva('/blogs')} onClick={() => navigate('/blogs')}>Blogs</button>
              <button className={rutaActiva('/nosotros')} onClick={() => navigate('/nosotros')}>Nosotros</button>
              <button className={rutaActiva('/contacto')} onClick={() => navigate('/contacto')}>Contacto</button>

              {usuario && (
                <button className={rutaActiva('/mis-boletas')} onClick={() => navigate('/mis-boletas')}>
                  Mis Boletas
                </button>
              )}

              {esAdmin && (
                <button
                  className={`nav-admin ${rutaActiva('/admin')}`}
                  onClick={() => navigate('/admin')}
                >
                  Panel Admin
                </button>
              )}

              <button
                className={`btn-carrito-nav ${rutaActiva('/carrito')}`}
                onClick={() => navigate('/carrito')}
              >
                Carrito ({totalItemsCarrito}) · ${subtotalCarrito.toLocaleString('es-CL')}
              </button>
            </nav>
          )}
        </div>
      </header>

      <main className="main-content">
        {errorCatalogo && (
          <div className="mensaje-error" role="alert" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
            <span>{errorCatalogo}</span>
            <button className="btn-secondary btn-sm" onClick={cargarCatalogo}>
              Reintentar
            </button>
          </div>
        )}

        <Routes>
          <Route
            path="/"
            element={
              esVendedor ? (
                <Navigate to="/vendedor/productos" replace />
              ) : (
                <section>
                  <div className="hero">
                    <h2>Bienvenido al Centro Pokémon</h2>
                    <p>Salud clínica, suministros de combate y cuidado especializado para mantener a tu equipo listo para cada desafío.</p>
                    <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
                      <BotonAccion label="Explorar Servicios" onClick={() => navigate('/servicios')} />
                      <BotonAccion
                        label="Ver Ofertas Especiales"
                        className="btn-secondary"
                        onClick={() => navigate('/ofertas')}
                      />
                    </div>
                  </div>

                  <div className="page-header">
                    <div>
                      <h2>Servicios y Suministros Destacados</h2>
                      <p>Disponibilidad en tiempo real conectada a nuestro inventario.</p>
                    </div>
                    <button className="btn-secondary btn-sm" onClick={() => navigate('/servicios')}>
                      Ver todo el catálogo →
                    </button>
                  </div>

                  {cargandoCatalogo ? (
                    <p className="texto-secundario">Cargando catálogo...</p>
                  ) : (
                    <ListaProductos
                      productos={productosActivos.slice(0, 4)}
                      onAgregar={agregarAlCarrito}
                      onVerDetalle={(item) => navigate(`/servicios/${item.id}`)}
                    />
                  )}

                  <div className="grid" style={{ marginTop: '2.25rem' }}>
                    <div className="card">
                      <h3>Centro de Curación</h3>
                      <p className="texto-secundario">Restauración completa de PS y PP y consulta de especies regionales.</p>
                      <div style={{ marginTop: 'auto' }}>
                        <button className="btn-secondary btn-sm" onClick={() => navigate('/pokedex')}>
                          Ir a la Pokédex
                        </button>
                      </div>
                    </div>
                    <div className="card">
                      <h3>Categorías de Suministros</h3>
                      <p className="texto-secundario">Explora ítems organizados por Salud, Suministros de Combate y Guardería.</p>
                      <div style={{ marginTop: 'auto' }}>
                        <button className="btn-secondary btn-sm" onClick={() => navigate('/categorias')}>
                          Explorar Categorías
                        </button>
                      </div>
                    </div>
                    <div className="card">
                      <h3>Consejos y Noticias</h3>
                      <p className="texto-secundario">Guías prácticas escritas por la Enfermera Joy y el Profesor Oak.</p>
                      <div style={{ marginTop: 'auto' }}>
                        <button className="btn-secondary btn-sm" onClick={() => navigate('/blogs')}>
                          Leer Artículos
                        </button>
                      </div>
                    </div>
                  </div>
                </section>
              )
            }
          />

          <Route
            path="/servicios"
            element={
              esVendedor ? (
                <Navigate to="/vendedor/productos" replace />
              ) : (
                <CatalogoPage
                  productos={productosActivos}
                  categorias={categoriasActivas}
                  filtroCategoria={filtroCategoria}
                  onCambiarCategoria={setFiltroCategoria}
                  busqueda={busqueda}
                  onLimpiarFiltros={() => {
                    setFiltroCategoria('todos');
                    setBusqueda('');
                  }}
                  cargando={cargandoCatalogo}
                  onAgregar={agregarAlCarrito}
                />
              )
            }
          />

          <Route
            path="/servicios/:id"
            element={
              esVendedor ? (
                <Navigate to="/vendedor/productos" replace />
              ) : (
                <DetalleProductoPage productos={productosActivos} onAgregar={agregarAlCarrito} />
              )
            }
          />

          <Route
            path="/categorias"
            element={
              esVendedor ? (
                <Navigate to="/acceso-denegado" replace />
              ) : (
                <section>
                  <div className="page-header">
                    <div>
                      <h2>Explorar por Categorías</h2>
                      <p>Selecciona una categoría para filtrar el catálogo.</p>
                    </div>
                    {filtroCategoria !== 'todos' && (
                      <button className="btn-secondary btn-sm" onClick={() => setFiltroCategoria('todos')}>
                        Mostrar todas
                      </button>
                    )}
                  </div>

                  <div className="grid">
                    {categoriasActivas.map((cat) => (
                      <div
                        key={cat.id}
                        className={`card ${String(filtroCategoria) === String(cat.id) ? 'categoria-activa' : ''}`}
                        onClick={() => setFiltroCategoria(String(cat.id))}
                        style={{ cursor: 'pointer' }}
                      >
                        <h3>{cat.nombre}</h3>
                        <p className="texto-secundario">{cat.descripcion}</p>
                        <div style={{ marginTop: 'auto' }}>
                          <button
                            className="btn-secondary btn-sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              setFiltroCategoria(String(cat.id));
                            }}
                          >
                            Ver {cat.nombre}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <h3 style={{ marginTop: '2rem' }}>
                    {filtroCategoria === 'todos'
                      ? 'Todos los productos'
                      : `Productos en: ${categoriasActivas.find((c) => String(c.id) === String(filtroCategoria))?.nombre || ''}`}
                  </h3>
                  <ListaProductos
                    productos={serviciosFiltrados}
                    onAgregar={agregarAlCarrito}
                    onVerDetalle={(item) => navigate(`/servicios/${item.id}`)}
                  />
                </section>
              )
            }
          />

          <Route
            path="/ofertas"
            element={
              esVendedor ? (
                <Navigate to="/acceso-denegado" replace />
              ) : (
                <section>
                  <div className="page-header">
                    <div>
                      <h2>Ofertas Especiales</h2>
                      <p>Descuentos vigentes en suministros médicos y equipamiento para entrenadores.</p>
                    </div>
                  </div>
                  <ListaProductos
                    productos={productosEnOferta}
                    onAgregar={agregarAlCarrito}
                    onVerDetalle={(item) => navigate(`/servicios/${item.id}`)}
                  />
                </section>
              )
            }
          />

          <Route
            path="/carrito"
            element={
              esVendedor ? (
                <Navigate to="/acceso-denegado" replace />
              ) : (
                <section>
                  <div className="page-header">
                    <div>
                      <h2>Carrito de Compras</h2>
                      <p>Revisa los ítems seleccionados antes de emitir tu boleta.</p>
                    </div>
                  </div>

                  {carrito.length === 0 ? (
                    <div className="card" style={{ textAlign: 'center', padding: '2.5rem' }}>
                      <p className="texto-secundario">Tu mochila está vacía. Explora nuestros servicios y suministros para comenzar.</p>
                      <div style={{ marginTop: '0.5rem' }}>
                        <button className="btn" onClick={() => navigate('/servicios')}>Explorar Catálogo</button>
                      </div>
                    </div>
                  ) : (
                    <div className="card">
                      <div className="tabla-responsive">
                        <table className="tabla-carrito">
                          <thead>
                            <tr>
                              <th>Producto</th>
                              <th>Precio Unitario</th>
                              <th>Cantidad</th>
                              <th>Subtotal</th>
                              <th>Acciones</th>
                            </tr>
                          </thead>
                          <tbody>
                            {carrito.map((item) => {
                              const stockMax = productos.find((p) => p.id === item.id)?.stock ?? item.stock ?? 99;
                              return (
                                <tr key={item.id}>
                                  <td>
                                    <strong>{item.nombre}</strong>
                                    <div className="texto-secundario"><small>Stock disp.: {stockMax}</small></div>
                                  </td>
                                  <td>${Number(item.precio).toLocaleString('es-CL')}</td>
                                  <td>
                                    <button className="btn-qty" onClick={() => cambiarCantidadCarrito(item.id, -1)}>-</button>
                                    <span style={{ margin: '0 10px', fontWeight: 600 }}>{item.cantidad || 1}</span>
                                    <button
                                      className="btn-qty"
                                      disabled={(item.cantidad || 1) >= stockMax}
                                      onClick={() => cambiarCantidadCarrito(item.id, 1)}
                                    >
                                      +
                                    </button>
                                  </td>
                                  <td>${(Number(item.precio) * (item.cantidad || 1)).toLocaleString('es-CL')}</td>
                                  <td>
                                    <button className="btn-danger" onClick={() => eliminarDelCarrito(item.id)}>
                                      Eliminar
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      <div className="carrito-resumen">
                        <p className="texto-secundario">Subtotal neto: <strong>${subtotalCarrito.toLocaleString('es-CL')}</strong></p>
                        <p className="texto-secundario">IVA (19%): <strong>${ivaEstimado.toLocaleString('es-CL')}</strong></p>
                        <h3>Total a pagar: ${totalEstimado.toLocaleString('es-CL')} Pokédolares</h3>
                        <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '0.5rem', flexWrap: 'wrap' }}>
                          <button className="btn-secondary" onClick={() => navigate('/servicios')}>
                            Seguir Comprando
                          </button>
                          <button className="btn-secondary" onClick={vaciarCarrito}>
                            Limpiar Carrito
                          </button>
                          <button className="btn" onClick={() => navigate('/checkout')}>
                            Continuar al Checkout →
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </section>
              )
            }
          />

          <Route
            path="/checkout"
            element={
              <ProtectedRoute rolesPermitidos={['CLIENTE', 'ADMIN']}>
                <CheckoutPage
                  carrito={carrito}
                  subtotalCarrito={subtotalCarrito}
                  ivaEstimado={ivaEstimado}
                  totalEstimado={totalEstimado}
                  onCompraExitosa={manejarCompraExitosa}
                />
              </ProtectedRoute>
            }
          />

          <Route
            path="/pago-correcto"
            element={
              <ProtectedRoute rolesPermitidos={['CLIENTE', 'ADMIN']}>
                <section>
                  {ultimaBoleta ? (
                    <>
                      <div className="mensaje-exito no-print">
                        ¡Compra confirmada! Tu boleta ha sido registrada y el inventario fue actualizado.
                      </div>
                      <BoletaDetalleCard boleta={ultimaBoleta} />
                      <div className="no-print" style={{ display: 'flex', gap: '10px', marginTop: '1rem', flexWrap: 'wrap' }}>
                        <button className="btn" onClick={() => window.print()}>Imprimir Boleta</button>
                        <button className="btn-secondary" onClick={() => navigate('/mis-boletas')}>Ver Mis Boletas</button>
                        <button className="btn-secondary" onClick={() => navigate('/')}>Volver al Inicio</button>
                      </div>
                    </>
                  ) : (
                    <Navigate to="/mis-boletas" replace />
                  )}
                </section>
              </ProtectedRoute>
            }
          />

          <Route
            path="/mis-boletas"
            element={
              <ProtectedRoute rolesPermitidos={['CLIENTE', 'ADMIN']}>
                <MisBoletasPage />
              </ProtectedRoute>
            }
          />

          <Route path="/login" element={<LoginPage onNotificar={mostrarToast} />} />
          <Route path="/registro" element={<RegistroPage onNotificar={mostrarToast} />} />

          <Route
            path="/pokedex"
            element={
              esVendedor ? (
                <Navigate to="/acceso-denegado" replace />
              ) : (
                <section>
                  <div className="page-header">
                    <div>
                      <h2>Pokédex Regional</h2>
                      <p>Especies atendidas frecuentemente en nuestra clínica.</p>
                    </div>
                  </div>
                  <div className="grid">
                    <div className="card">
                      <div className="producto-media">
                        <img src="/png/bulbasaur.png" alt="Bulbasaur" className="poke-img" />
                      </div>
                      <h3>Bulbasaur #001</h3>
                      <p><strong>Tipo:</strong> Planta / Veneno</p>
                      <p className="texto-secundario">Nace con una semilla en el lomo que va creciendo con él.</p>
                    </div>
                    <div className="card">
                      <div className="producto-media">
                        <img src="/png/charmander.png" alt="Charmander" className="poke-img" />
                      </div>
                      <h3>Charmander #004</h3>
                      <p><strong>Tipo:</strong> Fuego</p>
                      <p className="texto-secundario">La llama de su cola indica la salud y fuerza vital que posee.</p>
                    </div>
                    <div className="card">
                      <div className="producto-media">
                        <img src="/png/squirtle.png" alt="Squirtle" className="poke-img" />
                      </div>
                      <h3>Squirtle #007</h3>
                      <p><strong>Tipo:</strong> Agua</p>
                      <p className="texto-secundario">Su caparazón reduce la resistencia al agua al nadar.</p>
                    </div>
                  </div>
                </section>
              )
            }
          />

          <Route
            path="/blogs"
            element={
              esVendedor ? (
                <Navigate to="/acceso-denegado" replace />
              ) : (
                <section>
                  <div className="page-header">
                    <div>
                      <h2>Noticias y Artículos</h2>
                      <p>Consejos de salud, nutrición y cuidado Pokémon.</p>
                    </div>
                  </div>
                  {blogDetalle ? (
                    <div className="card">
                      <div>
                        <button className="btn-secondary btn-sm" onClick={() => setBlogDetalle(null)}>
                          ← Volver a Noticias
                        </button>
                      </div>
                      <h3>{blogDetalle.titulo}</h3>
                      <p className="texto-secundario"><small>{blogDetalle.fecha} · Por {blogDetalle.autor}</small></p>
                      <p>{blogDetalle.contenido}</p>
                    </div>
                  ) : (
                    <div className="grid">
                      {blogsIniciales.map((b) => (
                        <article key={b.id} className="card">
                          <h3>{b.titulo}</h3>
                          <p className="texto-secundario"><small>{b.fecha} · {b.autor}</small></p>
                          <p className="texto-secundario">{b.resumen}</p>
                          <div style={{ marginTop: 'auto' }}>
                            <button className="btn-secondary btn-sm" onClick={() => setBlogDetalle(b)}>
                              Leer Artículo
                            </button>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </section>
              )
            }
          />

          <Route
            path="/nosotros"
            element={
              esVendedor ? (
                <Navigate to="/acceso-denegado" replace />
              ) : (
                <section>
                  <div className="page-header">
                    <div>
                      <h2>Sobre Nosotros</h2>
                      <p>Comprometidos con el bienestar de cada entrenador y su equipo.</p>
                    </div>
                  </div>
                  <div className="grid">
                    <div className="card">
                      <h3>Misión</h3>
                      <p className="texto-secundario">Brindar atención médica, curativa y preventiva de la más alta calidad junto con suministros certificados.</p>
                    </div>
                    <div className="card">
                      <h3>Visión</h3>
                      <p className="texto-secundario">Ser la red asistencial líder en innovación clínica, cuidado integral e investigación Pokémon.</p>
                    </div>
                  </div>
                </section>
              )
            }
          />

          <Route
            path="/contacto"
            element={
              esVendedor ? (
                <Navigate to="/acceso-denegado" replace />
              ) : (
                <section>
                  <div className="page-header">
                    <div>
                      <h2>Contacto</h2>
                      <p>¿Tienes consultas sobre atención clínica o pedidos? Escríbenos.</p>
                    </div>
                  </div>
                  <FormularioContacto />
                </section>
              )
            }
          />

          <Route
            path="/vendedor/productos"
            element={
              <ProtectedRoute rolesPermitidos={['VENDEDOR', 'ADMIN']}>
                <VendedorProductosPage productos={productos} categorias={categorias} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/vendedor/productos/:id"
            element={
              <ProtectedRoute rolesPermitidos={['VENDEDOR', 'ADMIN']}>
                <VendedorProductoDetallePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/vendedor/ordenes"
            element={
              <ProtectedRoute rolesPermitidos={['VENDEDOR', 'ADMIN']}>
                <VendedorOrdenesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/vendedor/ordenes/:id"
            element={
              <ProtectedRoute rolesPermitidos={['VENDEDOR', 'ADMIN']}>
                <VendedorOrdenDetallePage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin"
            element={
              <ProtectedRoute rolesPermitidos={['ADMIN']}>
                <AdminPanel
                  productos={productos}
                  categorias={categorias}
                  onRecargarCatalogo={cargarCatalogo}
                />
              </ProtectedRoute>
            }
          />

          <Route
            path="/acceso-denegado"
            element={
              <section className="card" style={{ textAlign: 'center', maxWidth: '520px', margin: '2rem auto', padding: '2rem' }}>
                <h2>Acceso Restringido (403)</h2>
                <p className="texto-secundario">Tu cuenta no tiene los permisos necesarios para acceder a esta sección.</p>
                <div style={{ marginTop: '0.5rem' }}>
                  <button
                    className="btn"
                    onClick={() => navigate(esVendedor ? '/vendedor/productos' : '/')}
                  >
                    Volver a mi vista permitida
                  </button>
                </div>
              </section>
            }
          />

          <Route path="*" element={<Navigate to={esVendedor ? '/vendedor/productos' : '/'} replace />} />
        </Routes>
      </main>

      {toast && (
        <div className={`toast toast-${toast.tipo}`} role="status" aria-live="polite">
          <span>{toast.texto}</span>
          {toast.accion && (
            <button
              className="btn-secondary btn-sm"
              onClick={() => {
                setToast(null);
                toast.accion.onClick();
              }}
            >
              {toast.accion.label}
            </button>
          )}
        </div>
      )}

      <footer className="footer">
        <p>© 2026 Centro Pokémon · Clínica y Tienda Oficial</p>
      </footer>
    </div>
  );
}

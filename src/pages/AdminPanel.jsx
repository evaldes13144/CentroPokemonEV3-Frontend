import { useEffect, useState, useCallback } from 'react';
import {
  serviciosApi,
  categoriasApi,
  boletasApi,
  usuariosApi,
} from '../services/api';
import BoletaDetalleCard from '../components/BoletaDetalleCard';

const FORM_PRODUCTO_INICIAL = {
  nombre: '',
  categoriaId: '',
  precio: '',
  oferta: false,
  precioOferta: '',
  stock: 10,
  critico: 5,
  imagen: '',
  descripcion: '',
  activo: true,
};

const FORM_CATEGORIA_INICIAL = {
  nombre: '',
  descripcion: '',
  activa: true,
};

const FORM_USUARIO_INICIAL = {
  nombre: '',
  email: '',
  password: '',
  rol: 'CLIENTE',
};

export default function AdminPanel({ productos, categorias, onRecargarCatalogo }) {
  const [adminTab, setAdminTab] = useState('dashboard');
  const [ordenes, setOrdenes] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [boletaDetalle, setBoletaDetalle] = useState(null);
  const [filtroEstadoOrden, setFiltroEstadoOrden] = useState('TODOS');
  const [mensaje, setMensaje] = useState({ tipo: '', texto: '' });

  const [prodForm, setProdForm] = useState(FORM_PRODUCTO_INICIAL);
  const [editandoProdId, setEditandoProdId] = useState(null);

  const [catForm, setCatForm] = useState(FORM_CATEGORIA_INICIAL);
  const [editandoCatId, setEditandoCatId] = useState(null);

  const [usrForm, setUsrForm] = useState(FORM_USUARIO_INICIAL);

  const mostrarAviso = (tipo, texto) => {
    setMensaje({ tipo, texto });
  };

  const cargarDatosPrivados = useCallback(async () => {
    try {
      const [listaOrdenes, listaUsuarios] = await Promise.all([
        boletasApi.listarTodas(),
        usuariosApi.listar(),
      ]);
      setOrdenes(listaOrdenes || []);
      setUsuarios(listaUsuarios || []);
    } catch (err) {
      mostrarAviso('error', err.message || 'No se pudieron cargar los datos administrativos');
    }
  }, []);

  useEffect(() => {
    let activo = true;
    Promise.all([boletasApi.listarTodas(), usuariosApi.listar()])
      .then(([listaOrdenes, listaUsuarios]) => {
        if (!activo) return;
        setOrdenes(listaOrdenes || []);
        setUsuarios(listaUsuarios || []);
      })
      .catch((err) => {
        if (!activo) return;
        setMensaje({ tipo: 'error', texto: err.message || 'No se pudieron cargar los datos administrativos' });
      });
    return () => {
      activo = false;
    };
  }, []);

  const categoriaIdActiva = prodForm.categoriaId || (categorias[0] ? String(categorias[0].id) : '');
  const productosCriticos = productos.filter((p) => (p.stock ?? 0) <= (p.critico ?? 5));
  const ingresosTotales = ordenes
    .filter((o) => o.estado !== 'CANCELADA')
    .reduce((acc, o) => acc + Number(o.total || 0), 0);

  const ordenesFiltradas =
    filtroEstadoOrden === 'TODOS'
      ? ordenes
      : ordenes.filter((o) => o.estado === filtroEstadoOrden);

  const guardarProducto = async (e) => {
    e.preventDefault();
    setMensaje({ tipo: '', texto: '' });
    try {
      const payload = {
        nombre: prodForm.nombre.trim(),
        descripcion: prodForm.descripcion.trim(),
        precio: Number(prodForm.precio),
        oferta: Boolean(prodForm.oferta),
        precioOferta: prodForm.oferta && prodForm.precioOferta !== '' ? Number(prodForm.precioOferta) : null,
        stock: Number(prodForm.stock),
        critico: Number(prodForm.critico),
        imagen: prodForm.imagen.trim() || null,
        categoriaId: Number(categoriaIdActiva),
        activo: Boolean(prodForm.activo),
      };

      if (editandoProdId) {
        await serviciosApi.actualizar(editandoProdId, payload);
        mostrarAviso('exito', 'Producto actualizado correctamente.');
      } else {
        await serviciosApi.crear(payload);
        mostrarAviso('exito', 'Producto creado correctamente.');
      }

      setEditandoProdId(null);
      setProdForm({
        ...FORM_PRODUCTO_INICIAL,
        categoriaId: categorias[0] ? String(categorias[0].id) : '',
      });
      await onRecargarCatalogo();
    } catch (err) {
      mostrarAviso('error', err.message);
    }
  };

  const toggleActivoProducto = async (p) => {
    setMensaje({ tipo: '', texto: '' });
    try {
      await serviciosApi.actualizar(p.id, {
        nombre: p.nombre,
        descripcion: p.descripcion || '',
        precio: Number(p.precio),
        oferta: Boolean(p.oferta),
        precioOferta: p.oferta ? Number(p.precioOferta) : null,
        stock: Number(p.stock),
        critico: Number(p.critico ?? 5),
        imagen: p.imagen || null,
        categoriaId: Number(p.categoriaId),
        activo: !p.activo,
      });
      mostrarAviso('exito', `Producto "${p.nombre}" ${!p.activo ? 'activado' : 'desactivado'}.`);
      await onRecargarCatalogo();
    } catch (err) {
      mostrarAviso('error', err.message);
    }
  };

  const reponerStockRapido = async (p, unidades = 10) => {
    setMensaje({ tipo: '', texto: '' });
    try {
      await serviciosApi.actualizar(p.id, {
        nombre: p.nombre,
        descripcion: p.descripcion || '',
        precio: Number(p.precio),
        oferta: Boolean(p.oferta),
        precioOferta: p.oferta ? Number(p.precioOferta) : null,
        stock: Number(p.stock) + unidades,
        critico: Number(p.critico ?? 5),
        imagen: p.imagen || null,
        categoriaId: Number(p.categoriaId),
        activo: Boolean(p.activo),
      });
      mostrarAviso('exito', `Se repusieron +${unidades} unidades a "${p.nombre}".`);
      await onRecargarCatalogo();
    } catch (err) {
      mostrarAviso('error', err.message);
    }
  };

  const eliminarProducto = async (p) => {
    if (!window.confirm(`¿Eliminar permanentemente "${p.nombre}"?`)) return;
    setMensaje({ tipo: '', texto: '' });
    try {
      await serviciosApi.eliminar(p.id);
      mostrarAviso('exito', 'Producto eliminado.');
      await onRecargarCatalogo();
    } catch (err) {
      mostrarAviso('error', err.message);
    }
  };

  const guardarCategoria = async (e) => {
    e.preventDefault();
    setMensaje({ tipo: '', texto: '' });
    try {
      const payload = {
        nombre: catForm.nombre.trim(),
        descripcion: catForm.descripcion.trim(),
        activa: Boolean(catForm.activa),
      };
      if (editandoCatId) {
        await categoriasApi.actualizar(editandoCatId, payload);
        mostrarAviso('exito', 'Categoría actualizada.');
      } else {
        await categoriasApi.crear(payload);
        mostrarAviso('exito', 'Categoría creada.');
      }
      setEditandoCatId(null);
      setCatForm(FORM_CATEGORIA_INICIAL);
      await onRecargarCatalogo();
    } catch (err) {
      mostrarAviso('error', err.message);
    }
  };

  const eliminarCategoria = async (c) => {
    if (!window.confirm(`¿Eliminar la categoría "${c.nombre}"?`)) return;
    setMensaje({ tipo: '', texto: '' });
    try {
      await categoriasApi.eliminar(c.id);
      mostrarAviso('exito', 'Categoría eliminada.');
      await onRecargarCatalogo();
    } catch (err) {
      mostrarAviso('error', err.message);
    }
  };

  const cambiarEstadoBoleta = async (id, nuevoEstado) => {
    setMensaje({ tipo: '', texto: '' });
    try {
      const actualizada = await boletasApi.actualizarEstado(id, nuevoEstado);
      mostrarAviso('exito', `Estado de boleta ${actualizada.numeroBoleta} actualizado a ${actualizada.estado}.`);
      await Promise.all([cargarDatosPrivados(), onRecargarCatalogo()]);
      if (boletaDetalle && boletaDetalle.id === id) {
        setBoletaDetalle(actualizada);
      }
    } catch (err) {
      mostrarAviso('error', err.message);
    }
  };

  const eliminarBoleta = async (o) => {
    if (!window.confirm(`¿Eliminar la boleta ${o.numeroBoleta}?`)) return;
    setMensaje({ tipo: '', texto: '' });
    try {
      await boletasApi.eliminar(o.id);
      mostrarAviso('exito', 'Boleta eliminada correctamente.');
      if (boletaDetalle?.id === o.id) setBoletaDetalle(null);
      await Promise.all([cargarDatosPrivados(), onRecargarCatalogo()]);
    } catch (err) {
      mostrarAviso('error', err.message);
    }
  };

  const crearUsuario = async (e) => {
    e.preventDefault();
    setMensaje({ tipo: '', texto: '' });
    try {
      await usuariosApi.crear(usrForm);
      setUsrForm(FORM_USUARIO_INICIAL);
      mostrarAviso('exito', 'Usuario creado correctamente.');
      await cargarDatosPrivados();
    } catch (err) {
      mostrarAviso('error', err.message);
    }
  };

  const cambiarRolUsuario = async (usuario, nuevoRol) => {
    setMensaje({ tipo: '', texto: '' });
    try {
      await usuariosApi.actualizar(usuario.id, {
        nombre: usuario.nombre,
        email: usuario.email,
        rol: nuevoRol,
        activo: usuario.activo,
      });
      mostrarAviso('exito', `Rol de ${usuario.nombre} actualizado a ${nuevoRol}.`);
      await cargarDatosPrivados();
    } catch (err) {
      mostrarAviso('error', err.message);
    }
  };

  const toggleActivoUsuario = async (usuario) => {
    setMensaje({ tipo: '', texto: '' });
    try {
      await usuariosApi.actualizar(usuario.id, {
        nombre: usuario.nombre,
        email: usuario.email,
        rol: usuario.rol,
        activo: !usuario.activo,
      });
      mostrarAviso('exito', `Cuenta de ${usuario.nombre} ${!usuario.activo ? 'activada' : 'desactivada'}.`);
      await cargarDatosPrivados();
    } catch (err) {
      mostrarAviso('error', err.message);
    }
  };

  const eliminarUsuario = async (u) => {
    if (!window.confirm(`¿Eliminar permanentemente al usuario "${u.nombre}"?`)) return;
    setMensaje({ tipo: '', texto: '' });
    try {
      await usuariosApi.eliminar(u.id);
      mostrarAviso('exito', 'Usuario eliminado.');
      await cargarDatosPrivados();
    } catch (err) {
      mostrarAviso('error', err.message);
    }
  };

  return (
    <section className="admin-panel">
      <div className="page-header">
        <div>
          <h2>Panel Administrativo - Centro Pokémon</h2>
          <p>Gestión completa de catálogo, stock, boletas, categorías y cuentas de usuario.</p>
        </div>
      </div>

      {mensaje.texto && (
        <p className={mensaje.tipo === 'error' ? 'mensaje-error' : 'mensaje-exito'} role="alert">
          {mensaje.texto}
        </p>
      )}

      <div className="filtros-bar" style={{ marginBottom: '1.5rem' }}>
        <button className={adminTab === 'dashboard' ? 'btn btn-sm' : 'btn-secondary btn-sm'} onClick={() => setAdminTab('dashboard')}>
          Dashboard
        </button>
        <button className={adminTab === 'productos' ? 'btn btn-sm' : 'btn-secondary btn-sm'} onClick={() => setAdminTab('productos')}>
          Productos ({productos.length})
        </button>
        <button className={adminTab === 'criticos' ? 'btn btn-sm' : 'btn-secondary btn-sm'} onClick={() => setAdminTab('criticos')}>
          Stock Crítico ({productosCriticos.length})
        </button>
        <button
          className={adminTab === 'ordenes' ? 'btn btn-sm' : 'btn-secondary btn-sm'}
          onClick={() => {
            setBoletaDetalle(null);
            setAdminTab('ordenes');
          }}
        >
          Órdenes / Boletas ({ordenes.length})
        </button>
        <button className={adminTab === 'categorias' ? 'btn btn-sm' : 'btn-secondary btn-sm'} onClick={() => setAdminTab('categorias')}>
          Categorías ({categorias.length})
        </button>
        <button className={adminTab === 'usuarios' ? 'btn btn-sm' : 'btn-secondary btn-sm'} onClick={() => setAdminTab('usuarios')}>
          Usuarios ({usuarios.length})
        </button>
      </div>

      {adminTab === 'dashboard' && (
        <>
          <div className="grid-kpi">
            <div className="card" style={{ borderTop: '4px solid #1976d2' }}>
              <span className="texto-secundario">Órdenes registradas</span>
              <strong style={{ fontSize: '2rem' }}>{ordenes.length}</strong>
              <button className="btn-secondary btn-sm" onClick={() => setAdminTab('ordenes')}>
                Ver boletas →
              </button>
            </div>
            <div className="card" style={{ borderTop: '4px solid #2e7d32' }}>
              <span className="texto-secundario">Ingresos vigentes</span>
              <strong style={{ fontSize: '1.75rem' }}>${ingresosTotales.toLocaleString('es-CL')}</strong>
              <span className="texto-secundario"><small>Excluye boletas canceladas</small></span>
            </div>
            <div className="card" style={{ borderTop: '4px solid #ed6c02' }}>
              <span className="texto-secundario">Productos / Stock crítico</span>
              <strong style={{ fontSize: '2rem' }}>{productos.length} / {productosCriticos.length}</strong>
              <button className="btn-secondary btn-sm" onClick={() => setAdminTab('criticos')}>
                Revisar inventario →
              </button>
            </div>
            <div className="card" style={{ borderTop: '4px solid #ab47bc' }}>
              <span className="texto-secundario">Usuarios registrados</span>
              <strong style={{ fontSize: '2rem' }}>{usuarios.length}</strong>
              <button className="btn-secondary btn-sm" onClick={() => setAdminTab('usuarios')}>
                Administrar roles →
              </button>
            </div>
          </div>
        </>
      )}

      {adminTab === 'productos' && (
        <div className="card">
          <h3>{editandoProdId ? `Editando producto #${editandoProdId}` : 'Nuevo Producto / Servicio'}</h3>
          <form onSubmit={guardarProducto} className="grid-form" style={{ marginBottom: '1.5rem' }}>
            <div className="campo">
              <label htmlFor="adm-p-nombre">Nombre *</label>
              <input
                id="adm-p-nombre"
                type="text"
                placeholder="Ej: Hiperpoción"
                required
                value={prodForm.nombre}
                onChange={(e) => setProdForm({ ...prodForm, nombre: e.target.value })}
              />
            </div>
            <div className="campo">
              <label htmlFor="adm-p-cat">Categoría *</label>
              <select
                id="adm-p-cat"
                required
                value={categoriaIdActiva}
                onChange={(e) => setProdForm({ ...prodForm, categoriaId: e.target.value })}
              >
                {categorias.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                  </option>
                ))}
              </select>
            </div>
            <div className="campo">
              <label htmlFor="adm-p-precio">Precio normal *</label>
              <input
                id="adm-p-precio"
                type="number"
                min="0"
                required
                value={prodForm.precio}
                onChange={(e) => setProdForm({ ...prodForm, precio: e.target.value })}
              />
            </div>
            <div className="campo">
              <label htmlFor="adm-p-stock">Stock *</label>
              <input
                id="adm-p-stock"
                type="number"
                min="0"
                required
                value={prodForm.stock}
                onChange={(e) => setProdForm({ ...prodForm, stock: e.target.value })}
              />
            </div>
            <div className="campo">
              <label htmlFor="adm-p-critico">Stock crítico</label>
              <input
                id="adm-p-critico"
                type="number"
                min="0"
                value={prodForm.critico}
                onChange={(e) => setProdForm({ ...prodForm, critico: e.target.value })}
              />
            </div>
            <div className="campo">
              <label htmlFor="adm-p-img">Imagen (URL o ruta /png/...)</label>
              <input
                id="adm-p-img"
                type="text"
                placeholder="/png/Ultra Ball.webp"
                value={prodForm.imagen}
                onChange={(e) => setProdForm({ ...prodForm, imagen: e.target.value })}
              />
            </div>
            <div className="campo" style={{ gridColumn: '1 / -1' }}>
              <label htmlFor="adm-p-desc">Descripción</label>
              <input
                id="adm-p-desc"
                type="text"
                placeholder="Descripción breve del servicio o producto"
                value={prodForm.descripcion}
                onChange={(e) => setProdForm({ ...prodForm, descripcion: e.target.value })}
              />
            </div>
            <div className="campo" style={{ justifyContent: 'center' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', color: 'var(--text)' }}>
                <input
                  type="checkbox"
                  checked={prodForm.oferta}
                  onChange={(e) => setProdForm({ ...prodForm, oferta: e.target.checked })}
                />
                Producto en oferta
              </label>
            </div>
            {prodForm.oferta && (
              <div className="campo">
                <label htmlFor="adm-p-poferta">Precio oferta *</label>
                <input
                  id="adm-p-poferta"
                  type="number"
                  min="0"
                  required
                  value={prodForm.precioOferta}
                  onChange={(e) => setProdForm({ ...prodForm, precioOferta: e.target.value })}
                />
              </div>
            )}
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px' }}>
              <button type="submit" className="btn">
                {editandoProdId ? 'Guardar Cambios' : 'Crear Producto'}
              </button>
              {editandoProdId && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setEditandoProdId(null);
                    setProdForm({
                      ...FORM_PRODUCTO_INICIAL,
                      categoriaId: categorias[0] ? String(categorias[0].id) : '',
                    });
                  }}
                >
                  Cancelar
                </button>
              )}
            </div>
          </form>

          <div className="tabla-responsive">
            <table className="tabla-carrito">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nombre</th>
                  <th>Categoría</th>
                  <th>Precio</th>
                  <th>Stock</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {productos.map((p) => (
                  <tr key={p.id}>
                    <td>{p.id}</td>
                    <td>{p.nombre}</td>
                    <td>{p.categoria}</td>
                    <td>
                      ${Number(p.precio).toLocaleString('es-CL')}
                      {p.oferta && p.precioOferta !== null ? ` (Oferta: $${Number(p.precioOferta).toLocaleString('es-CL')})` : ''}
                    </td>
                    <td>{p.stock}</td>
                    <td>
                      <span className={`estado-badge ${p.activo !== false ? 'estado-activo' : 'estado-inactivo'}`}>
                        {p.activo !== false ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td>
                      <div className="acciones-tabla">
                        <button
                          className="btn-secondary btn-sm"
                          onClick={() => {
                            setEditandoProdId(p.id);
                            setProdForm({
                              nombre: p.nombre,
                              categoriaId: String(p.categoriaId),
                              precio: p.precio,
                              oferta: Boolean(p.oferta),
                              precioOferta: p.precioOferta ?? '',
                              stock: p.stock,
                              critico: p.critico ?? 5,
                              imagen: p.imagen || '',
                              descripcion: p.descripcion || '',
                              activo: p.activo ?? true,
                            });
                          }}
                        >
                          Editar
                        </button>
                        <button className="btn-warning" onClick={() => toggleActivoProducto(p)}>
                          {p.activo !== false ? 'Desactivar' : 'Activar'}
                        </button>
                        <button className="btn-danger" onClick={() => eliminarProducto(p)}>
                          Eliminar
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {adminTab === 'criticos' && (
        <div className="card">
          <h3>Productos con Stock Crítico</h3>
          {productosCriticos.length === 0 ? (
            <p className="texto-secundario">Todo el inventario se encuentra sobre el nivel mínimo.</p>
          ) : (
            <div className="tabla-responsive">
              <table className="tabla-carrito">
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th>Categoría</th>
                    <th>Stock Actual</th>
                    <th>Mínimo</th>
                    <th>Acción Rápida</th>
                  </tr>
                </thead>
                <tbody>
                  {productosCriticos.map((p) => (
                    <tr key={p.id}>
                      <td><strong>{p.nombre}</strong></td>
                      <td>{p.categoria}</td>
                      <td><span className="badge-stock-bajo">{p.stock} uds.</span></td>
                      <td>{p.critico ?? 5} uds.</td>
                      <td>
                        <button className="btn-add btn-sm" onClick={() => reponerStockRapido(p, 10)}>
                          + Reponer 10 uds.
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {adminTab === 'ordenes' && (
        boletaDetalle ? (
          <BoletaDetalleCard boleta={boletaDetalle} onVolver={() => setBoletaDetalle(null)} />
        ) : (
          <div className="card">
            <div className="page-header" style={{ marginBottom: '0.75rem' }}>
              <h3>Historial de Órdenes y Boletas</h3>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <label htmlFor="adm-filtro-est" className="texto-secundario">Estado:</label>
                <select
                  id="adm-filtro-est"
                  value={filtroEstadoOrden}
                  onChange={(e) => setFiltroEstadoOrden(e.target.value)}
                >
                  <option value="TODOS">Todos</option>
                  <option value="PENDIENTE">PENDIENTE</option>
                  <option value="PAGADA">PAGADA</option>
                  <option value="COMPLETADA">COMPLETADA</option>
                  <option value="CANCELADA">CANCELADA</option>
                </select>
              </div>
            </div>

            {ordenesFiltradas.length === 0 ? (
              <p className="texto-secundario">No hay boletas que coincidan con el filtro.</p>
            ) : (
              <div className="tabla-responsive">
                <table className="tabla-carrito">
                  <thead>
                    <tr>
                      <th>Boleta</th>
                      <th>Cliente</th>
                      <th>Fecha</th>
                      <th>Total</th>
                      <th>Estado</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ordenesFiltradas.map((o) => (
                      <tr key={o.id}>
                        <td><strong>{o.numeroBoleta}</strong></td>
                        <td>{o.usuarioNombre}</td>
                        <td>{o.fechaEmision ? new Date(o.fechaEmision).toLocaleDateString('es-CL') : '-'}</td>
                        <td>${Number(o.total).toLocaleString('es-CL')}</td>
                        <td>
                          <select
                            value={o.estado}
                            onChange={(e) => cambiarEstadoBoleta(o.id, e.target.value)}
                            disabled={o.estado === 'CANCELADA'}
                          >
                            <option value="PENDIENTE">PENDIENTE</option>
                            <option value="PAGADA">PAGADA</option>
                            <option value="COMPLETADA">COMPLETADA</option>
                            <option value="CANCELADA">CANCELADA</option>
                          </select>
                        </td>
                        <td>
                          <div className="acciones-tabla">
                            <button className="btn-secondary btn-sm" onClick={() => setBoletaDetalle(o)}>
                              Ver Detalle
                            </button>
                            <button className="btn-danger" onClick={() => eliminarBoleta(o)}>
                              Eliminar
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )
      )}

      {adminTab === 'categorias' && (
        <div className="card">
          <h3>{editandoCatId ? `Editando categoría #${editandoCatId}` : 'Gestión de Categorías'}</h3>
          <form onSubmit={guardarCategoria} className="grid-form" style={{ marginBottom: '1.25rem' }}>
            <div className="campo">
              <label htmlFor="adm-c-nombre">Nombre *</label>
              <input
                id="adm-c-nombre"
                type="text"
                placeholder="Ej: Bayas y Vitaminas"
                required
                value={catForm.nombre}
                onChange={(e) => setCatForm({ ...catForm, nombre: e.target.value })}
              />
            </div>
            <div className="campo">
              <label htmlFor="adm-c-desc">Descripción</label>
              <input
                id="adm-c-desc"
                type="text"
                placeholder="Descripción de la categoría"
                value={catForm.descripcion}
                onChange={(e) => setCatForm({ ...catForm, descripcion: e.target.value })}
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px' }}>
              <button type="submit" className="btn">
                {editandoCatId ? 'Guardar' : 'Añadir Categoría'}
              </button>
              {editandoCatId && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setEditandoCatId(null);
                    setCatForm(FORM_CATEGORIA_INICIAL);
                  }}
                >
                  Cancelar
                </button>
              )}
            </div>
          </form>

          <div className="tabla-responsive">
            <table className="tabla-carrito">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nombre</th>
                  <th>Descripción</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {categorias.map((c) => (
                  <tr key={c.id}>
                    <td>{c.id}</td>
                    <td><strong>{c.nombre}</strong></td>
                    <td>{c.descripcion}</td>
                    <td>
                      <div className="acciones-tabla">
                        <button
                          className="btn-secondary btn-sm"
                          onClick={() => {
                            setEditandoCatId(c.id);
                            setCatForm({ nombre: c.nombre, descripcion: c.descripcion || '', activa: c.activa ?? true });
                          }}
                        >
                          Editar
                        </button>
                        <button className="btn-danger" onClick={() => eliminarCategoria(c)}>
                          Eliminar
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {adminTab === 'usuarios' && (
        <div className="card">
          <h3>Gestión de Usuarios</h3>
          <form onSubmit={crearUsuario} className="grid-form" style={{ marginBottom: '1.5rem' }}>
            <div className="campo">
              <label htmlFor="adm-u-nombre">Nombre completo *</label>
              <input
                id="adm-u-nombre"
                type="text"
                placeholder="Ej: Oficial Jenny"
                required
                value={usrForm.nombre}
                onChange={(e) => setUsrForm({ ...usrForm, nombre: e.target.value })}
              />
            </div>
            <div className="campo">
              <label htmlFor="adm-u-email">Correo *</label>
              <input
                id="adm-u-email"
                type="email"
                placeholder="jenny@centropokemon.cl"
                required
                value={usrForm.email}
                onChange={(e) => setUsrForm({ ...usrForm, email: e.target.value })}
              />
            </div>
            <div className="campo">
              <label htmlFor="adm-u-pass">Contraseña (mín. 6) *</label>
              <input
                id="adm-u-pass"
                type="password"
                minLength={6}
                required
                value={usrForm.password}
                onChange={(e) => setUsrForm({ ...usrForm, password: e.target.value })}
              />
            </div>
            <div className="campo">
              <label htmlFor="adm-u-rol">Rol *</label>
              <select id="adm-u-rol" value={usrForm.rol} onChange={(e) => setUsrForm({ ...usrForm, rol: e.target.value })}>
                <option value="CLIENTE">CLIENTE</option>
                <option value="VENDEDOR">VENDEDOR</option>
                <option value="ADMIN">ADMIN</option>
              </select>
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end' }}>
              <button type="submit" className="btn">Crear Usuario</button>
            </div>
          </form>

          <div className="tabla-responsive">
            <table className="tabla-carrito">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nombre</th>
                  <th>Correo</th>
                  <th>Rol</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {usuarios.map((u) => (
                  <tr key={u.id}>
                    <td>{u.id}</td>
                    <td>{u.nombre}</td>
                    <td>{u.email}</td>
                    <td>
                      <select value={u.rol} onChange={(e) => cambiarRolUsuario(u, e.target.value)}>
                        <option value="CLIENTE">CLIENTE</option>
                        <option value="VENDEDOR">VENDEDOR</option>
                        <option value="ADMIN">ADMIN</option>
                      </select>
                    </td>
                    <td>
                      <span className={`estado-badge ${u.activo !== false ? 'estado-activo' : 'estado-inactivo'}`}>
                        {u.activo !== false ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td>
                      <div className="acciones-tabla">
                        <button className="btn-warning" onClick={() => toggleActivoUsuario(u)}>
                          {u.activo !== false ? 'Desactivar' : 'Activar'}
                        </button>
                        <button className="btn-danger" onClick={() => eliminarUsuario(u)}>
                          Eliminar
                        </button>
                      </div>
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

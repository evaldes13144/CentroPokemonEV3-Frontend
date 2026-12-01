import { useState } from 'react';

export function BotonAccion({ label, onClick, className = 'btn', type = 'button', disabled = false }) {
  return (
    <button type={type} className={className} onClick={onClick} disabled={disabled}>
      {label}
    </button>
  );
}

export function TarjetaServicio({ item, onAgregar, onVerDetalle, mostrarBotonAgregar = true }) {
  const tieneOferta = Boolean(item.oferta && item.precioOferta !== null && item.precioOferta !== undefined);
  const precioFinal = Number(tieneOferta ? item.precioOferta : item.precio);
  const rutaImagen = item.imagen || item.img;
  const stock = item.stock ?? 0;
  const critico = item.critico ?? 5;
  const sinStock = stock <= 0;
  const stockBajo = stock > 0 && stock <= critico;

  return (
    <article className="card card-producto" data-testid={`producto-${item.id}`}>
      <div className="producto-media">
        {rutaImagen ? (
          <img src={rutaImagen} alt={item.nombre} className="poke-img" />
        ) : (
          <div className="img-placeholder" aria-hidden="true" />
        )}
      </div>

      <div className="card-badges">
        {tieneOferta && <span className="badge-oferta">¡OFERTA!</span>}
        {precioFinal === 0 && <span className="badge-gratis">GRATIS</span>}
        {sinStock && <span className="badge-agotado">AGOTADO</span>}
        {stockBajo && <span className="badge-stock-bajo">Últimas {stock} uds.</span>}
      </div>

      <h3>{item.nombre}</h3>
      <p className="texto-secundario">
        <strong>Categoría:</strong> {item.categoria}
      </p>

      <p className="precio-linea">
        {tieneOferta ? (
          <>
            <span className="precio-tachado">${Number(item.precio).toLocaleString('es-CL')}</span>
            <span className="precio-oferta">${Number(item.precioOferta).toLocaleString('es-CL')} Pokédolares</span>
          </>
        ) : precioFinal === 0 ? (
          <span className="precio-oferta">$0 Pokédolares</span>
        ) : (
          <span>${precioFinal.toLocaleString('es-CL')} Pokédolares</span>
        )}
      </p>

      <p className="texto-secundario">
        <small>Stock disponible: {stock}</small>
      </p>

      <div className="card-actions">
        {mostrarBotonAgregar && onAgregar && (
          <button className="btn-add" onClick={() => onAgregar(item)} disabled={sinStock}>
            {sinStock ? 'Sin Stock' : 'Añadir al Carrito'}
          </button>
        )}
        {onVerDetalle && (
          <button className="btn-secondary" onClick={() => onVerDetalle(item)}>
            Ver Detalle
          </button>
        )}
      </div>
    </article>
  );
}

export function ListaProductos({ productos, onAgregar, onVerDetalle, mostrarBotonAgregar = true }) {
  if (!productos || productos.length === 0) {
    return <p className="sin-resultados">No se encontraron productos disponibles.</p>;
  }

  return (
    <div className="grid">
      {productos.map((item) => (
        <TarjetaServicio
          key={item.id}
          item={item}
          onAgregar={onAgregar}
          onVerDetalle={onVerDetalle}
          mostrarBotonAgregar={mostrarBotonAgregar}
        />
      ))}
    </div>
  );
}

export function FormularioContacto({ onEnviar }) {
  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');
  const [exito, setExito] = useState(false);

  const manejarSubmit = (e) => {
    e.preventDefault();
    if (!nombre.trim() || !correo.trim() || !mensaje.trim()) {
      setError('Todos los campos son obligatorios');
      setExito(false);
      return;
    }
    if (!correo.includes('@')) {
      setError('Ingresa un correo electrónico válido');
      setExito(false);
      return;
    }
    setError('');
    setExito(true);
    if (onEnviar) {
      onEnviar({ nombre, correo, mensaje });
    }
    setNombre('');
    setCorreo('');
    setMensaje('');
  };

  return (
    <form className="card form-contacto" onSubmit={manejarSubmit} noValidate>
      {error && <p className="mensaje-error" role="alert">{error}</p>}
      {exito && <p className="mensaje-exito">¡Mensaje enviado correctamente al Centro Pokémon!</p>}

      <div className="campo">
        <label htmlFor="contacto-nombre">Nombre Completo:</label>
        <input
          id="contacto-nombre"
          type="text"
          placeholder="Ej: Ash Ketchum"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
        />
      </div>
      <div className="campo">
        <label htmlFor="contacto-correo">Correo Electrónico:</label>
        <input
          id="contacto-correo"
          type="email"
          placeholder="entrenador@centropokemon.cl"
          value={correo}
          onChange={(e) => setCorreo(e.target.value)}
        />
      </div>
      <div className="campo">
        <label htmlFor="contacto-mensaje">Mensaje:</label>
        <textarea
          id="contacto-mensaje"
          rows="4"
          placeholder="Cuéntanos en qué podemos ayudarte..."
          value={mensaje}
          onChange={(e) => setMensaje(e.target.value)}
        ></textarea>
      </div>
      <button type="submit" className="btn">Enviar Mensaje</button>
    </form>
  );
}

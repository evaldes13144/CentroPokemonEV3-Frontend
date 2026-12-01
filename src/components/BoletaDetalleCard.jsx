export default function BoletaDetalleCard({ boleta, onVolver }) {
  if (!boleta) return null;

  return (
    <div className="card">
      {onVolver && (
        <div className="no-print" style={{ marginBottom: '0.5rem' }}>
          <button className="btn-secondary" onClick={onVolver}>
            ← Volver al listado
          </button>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', alignItems: 'flex-start' }}>
        <div>
          <h3>Boleta {boleta.numeroBoleta}</h3>
          <p className="texto-secundario">
            <strong>Fecha de emisión:</strong>{' '}
            {boleta.fechaEmision ? new Date(boleta.fechaEmision).toLocaleString('es-CL') : '-'}
          </p>
          <p>
            <strong>Cliente:</strong> {boleta.usuarioNombre} ({boleta.usuarioEmail})
          </p>
          {boleta.observaciones && (
            <p>
              <strong>Entrega / Observaciones:</strong> {boleta.observaciones}
            </p>
          )}
        </div>
        <div>
          <span className={`estado-badge estado-${(boleta.estado || '').toLowerCase()}`}>
            {boleta.estado}
          </span>
        </div>
      </div>

      <div className="tabla-responsive">
        <table className="tabla-carrito">
          <thead>
            <tr>
              <th>Producto / Servicio</th>
              <th>Cantidad</th>
              <th>Precio Unitario</th>
              <th>Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {(boleta.detalles || []).map((det) => (
              <tr key={det.id}>
                <td>{det.servicioNombre}</td>
                <td>{det.cantidad}</td>
                <td>${Number(det.precioUnitario).toLocaleString('es-CL')}</td>
                <td>${Number(det.subtotal).toLocaleString('es-CL')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="carrito-resumen">
        <p className="texto-secundario">
          Subtotal neto: <strong>${Number(boleta.subtotal).toLocaleString('es-CL')}</strong>
        </p>
        <p className="texto-secundario">
          IVA (19%): <strong>${Number(boleta.iva).toLocaleString('es-CL')}</strong>
        </p>
        <h3>Total: ${Number(boleta.total).toLocaleString('es-CL')} Pokédolares</h3>
      </div>
    </div>
  );
}

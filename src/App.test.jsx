import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import {
  BotonAccion,
  TarjetaServicio,
  ListaProductos,
  FormularioContacto,
} from './components/ComponentesTienda';

const mockCategorias = [
  { id: 1, nombre: 'Salud y Clinico', descripcion: 'Atencion medica', activa: true },
  { id: 2, nombre: 'Items y Suministros', descripcion: 'Pociones y Poke Balls', activa: true },
];

const mockProductos = [
  {
    id: 1,
    nombre: 'Curacion Total PS/PP',
    categoriaId: 1,
    categoria: 'Salud y Clinico',
    precio: 0,
    oferta: false,
    precioOferta: null,
    stock: 50,
    critico: 5,
    activo: true,
  },
  {
    id: 2,
    nombre: 'Ultra Ball (Pack x5)',
    categoriaId: 2,
    categoria: 'Items y Suministros',
    precio: 1200,
    oferta: true,
    precioOferta: 990,
    stock: 40,
    critico: 10,
    activo: true,
  },
  {
    id: 3,
    nombre: 'MT24 - Rayo',
    categoriaId: 2,
    categoria: 'Items y Suministros',
    precio: 3000,
    oferta: false,
    precioOferta: null,
    stock: 8,
    critico: 3,
    activo: true,
  },
];

function mockJsonResponse(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: {
      get: (h) => (h.toLowerCase() === 'content-type' ? 'application/json' : null),
    },
    json: async () => body,
  };
}

function renderConRouter(initialRoute = '/') {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('Centro Pokemon Frontend - Pruebas de Componentes, API y Roles', () => {
  beforeEach(() => {
    localStorage.clear();
    globalThis.fetch = vi.fn(async (url) => {
      const u = String(url);
      if (u.endsWith('/servicios')) return mockJsonResponse(mockProductos);
      if (u.endsWith('/categorias')) return mockJsonResponse(mockCategorias);
      if (u.endsWith('/boletas')) return mockJsonResponse([]);
      if (u.endsWith('/usuarios')) return mockJsonResponse([]);
      if (u.endsWith('/boletas/mis-boletas')) return mockJsonResponse([]);
      return mockJsonResponse({ message: 'No encontrado' }, 404);
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renderiza la lista de productos y ofertas correctamente', () => {
    render(<ListaProductos productos={mockProductos} onAgregar={vi.fn()} />);
    expect(screen.getByText('Curacion Total PS/PP')).toBeInTheDocument();
    expect(screen.getByText('Ultra Ball (Pack x5)')).toBeInTheDocument();
    expect(screen.getByText(/¡OFERTA!/i)).toBeInTheDocument();
    expect(screen.getByText(/\$990 Pokédolares/i)).toBeInTheDocument();
  });

  it('muestra mensaje cuando no hay productos disponibles', () => {
    render(<ListaProductos productos={[]} onAgregar={vi.fn()} />);
    expect(screen.getByText(/No se encontraron productos disponibles/i)).toBeInTheDocument();
  });

  it('ejecuta BotonAccion y valida FormularioContacto', () => {
    const onClick = vi.fn();
    render(<BotonAccion label="Curar Equipo" onClick={onClick} />);
    fireEvent.click(screen.getByRole('button', { name: 'Curar Equipo' }));
    expect(onClick).toHaveBeenCalledTimes(1);

    const onEnviar = vi.fn();
    render(<FormularioContacto onEnviar={onEnviar} />);
    fireEvent.click(screen.getByRole('button', { name: /Enviar Mensaje/i }));
    expect(screen.getByRole('alert')).toHaveTextContent('Todos los campos son obligatorios');

    fireEvent.change(screen.getByLabelText(/Nombre Completo:/i), { target: { value: 'Misty' } });
    fireEvent.change(screen.getByLabelText(/Correo Electrónico:/i), { target: { value: 'misty@celeste.cl' } });
    fireEvent.change(screen.getByLabelText(/Mensaje:/i), { target: { value: 'Consulta de pociones' } });
    fireEvent.click(screen.getByRole('button', { name: /Enviar Mensaje/i }));
    expect(onEnviar).toHaveBeenCalledTimes(1);
  });

  it('carga catalogo desde el backend, filtra por categoria y agrega al carrito', async () => {
    renderConRouter('/servicios');

    await waitFor(() => {
      expect(screen.getByText('Curacion Total PS/PP')).toBeInTheDocument();
    });

    const selectCategoria = screen.getByLabelText(/Filtrar por categoría/i);
    fireEvent.change(selectCategoria, { target: { value: '1' } });
    expect(screen.getByText('Curacion Total PS/PP')).toBeInTheDocument();
    expect(screen.queryByText('MT24 - Rayo')).not.toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: /Añadir al Carrito/i })[0]);
    expect(document.querySelector('.btn-carrito-nav')).toHaveTextContent(/Carrito \(1\)/i);
  });

  it('mantiene sesion persistente al recargar consultando /auth/me y bloquea /admin para CLIENTE', async () => {
    localStorage.setItem('cp_jwt_token', 'fake-jwt-cliente');
    globalThis.fetch = vi.fn(async (url) => {
      const u = String(url);
      if (u.endsWith('/auth/me')) {
        return mockJsonResponse({ id: 3, nombre: 'Ash Ketchum', email: 'cliente@centropokemon.cl', rol: 'CLIENTE' });
      }
      if (u.endsWith('/servicios')) return mockJsonResponse(mockProductos);
      if (u.endsWith('/categorias')) return mockJsonResponse(mockCategorias);
      return mockJsonResponse([]);
    });

    renderConRouter('/admin');

    await waitFor(() => {
      expect(screen.getByText(/Acceso Restringido \(403\)/i)).toBeInTheDocument();
    });
    expect(screen.queryByRole('button', { name: /Panel Admin/i })).not.toBeInTheDocument();
  });

  it('restringe la vista del VENDEDOR solo a Productos y Ordenes ocultando el resto', async () => {
    localStorage.setItem('cp_jwt_token', 'fake-jwt-vendedor');
    globalThis.fetch = vi.fn(async (url) => {
      const u = String(url);
      if (u.endsWith('/auth/me')) {
        return mockJsonResponse({ id: 2, nombre: 'Brock', email: 'vendedor@centropokemon.cl', rol: 'VENDEDOR' });
      }
      if (u.endsWith('/servicios')) return mockJsonResponse(mockProductos);
      if (u.endsWith('/categorias')) return mockJsonResponse(mockCategorias);
      return mockJsonResponse([]);
    });

    renderConRouter('/');

    await waitFor(() => {
      expect(screen.getByText(/Catálogo de Productos \(Vista Vendedor\)/i)).toBeInTheDocument();
    });

    expect(screen.getByRole('button', { name: /^Productos$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Órdenes$/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Panel Admin/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Ofertas/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Añadir al Carrito/i })).not.toBeInTheDocument();
    expect(document.querySelector('.btn-carrito-nav')).toBeNull();
  });

  it('permite acceso al Panel Admin solo para rol ADMIN', async () => {
    localStorage.setItem('cp_jwt_token', 'fake-jwt-admin');
    globalThis.fetch = vi.fn(async (url) => {
      const u = String(url);
      if (u.endsWith('/auth/me')) {
        return mockJsonResponse({ id: 1, nombre: 'Enfermera Joy', email: 'admin@centropokemon.cl', rol: 'ADMIN' });
      }
      if (u.endsWith('/servicios')) return mockJsonResponse(mockProductos);
      if (u.endsWith('/categorias')) return mockJsonResponse(mockCategorias);
      if (u.endsWith('/boletas')) return mockJsonResponse([]);
      if (u.endsWith('/usuarios')) return mockJsonResponse([]);
      return mockJsonResponse([]);
    });

    renderConRouter('/admin');

    await waitFor(() => {
      expect(screen.getByText(/Panel Administrativo - Centro Pokémon/i)).toBeInTheDocument();
    });
  });

  it('TarjetaServicio oculta boton agregar cuando mostrarBotonAgregar es false', () => {
    render(<TarjetaServicio item={mockProductos[1]} mostrarBotonAgregar={false} onVerDetalle={vi.fn()} />);
    expect(screen.queryByRole('button', { name: /Añadir al Carrito/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Ver Detalle/i })).toBeInTheDocument();
  });
});

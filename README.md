# Centro Pokemon - Frontend

Aplicacion web en React + Vite integrada via API REST (`/api/v1`) con el backend de Centro Pokemon. Incluye autenticacion basada en tokens JWT, persistencia de sesion ante recargas y restricciones de acceso por rol (`ADMIN`, `VENDEDOR` y `CLIENTE`).

## Requisitos

- Node.js 18+
- Backend ejecutandose en `http://localhost:8080` (configurable mediante `VITE_API_URL` en `.env`)

## Instalacion y ejecucion

```powershell
npm install
npm run dev
```

La aplicacion quedara disponible en `http://localhost:5173`.

## Scripts disponibles

- `npm run dev`: servidor de desarrollo Vite
- `npm run build`: compilacion de produccion
- `npm test -- --run`: ejecucion de pruebas unitarias y de integracion (Vitest)
- `npm run lint`: analisis estatico con ESLint

## Roles y accesos

| Rol | Cuenta de prueba | Accesos en la interfaz |
| :--- | :--- | :--- |
| **ADMIN** | `admin@centropokemon.cl` / `admin123` | Acceso total: tienda + Panel Admin (CRUD de productos, categorias, usuarios y gestion de boletas) |
| **VENDEDOR** | `vendedor@centropokemon.cl` / `vendedor123` | Vista exclusiva con lista/detalle de productos y lista/detalle de ordenes (todos los demas accesos permanecen ocultos) |
| **CLIENTE** | `cliente@centropokemon.cl` / `cliente123` | Tienda, carrito, checkout conectado al backend y vista de historial personal (`/mis-boletas`) |

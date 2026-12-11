# Majito — Backend

API REST de Majito, desarrollada con NestJS y MongoDB (Mongoose). La documentación completa de
las rutas está en [`docs/Majito_API.md`](../docs/Majito_API.md).

## Requisitos

- Node.js 22 (LTS)
- Una base MongoDB (MongoDB Atlas)

## Puesta en marcha

```bash
cp .env.example .env   # completar MONGODB_URI
npm install
npm run start:dev
```

La API queda en `http://localhost:3000`, sin prefijo `/api`. Si usás Atlas, la IP de tu equipo
tiene que estar autorizada en *Network Access*.

En producción corre en Render: https://majito.onrender.com. Cada merge a `main` se despliega
automáticamente.

## Variables de entorno

| Variable | Descripción |
|---|---|
| `MONGODB_URI` | Cadena de conexión a MongoDB (obligatoria) |
| `CORS_ORIGIN` | Orígenes permitidos para el frontend, separados por coma. Si no se define, se aceptan todos (útil en local) |
| `PORT` | Puerto del servidor. Por defecto, `3000` |

## Módulos

`auth`, `users`, `productos`, `tickets` y `movimientos-stock`. Cada uno tiene su schema (salvo
`auth`, que usa el de `users`), servicio y controlador.

## Endpoints principales

| Método | Ruta | Descripción |
|---|---|---|
| `POST` | `/auth/login` | Validar email y contraseña |
| `POST` | `/tickets` | Crear un ticket (Vendedor o Administración) |
| `GET` | `/tickets?estado=` | Listar tickets, con filtro opcional por uno o más estados separados por coma |
| `GET` | `/tickets/:id` | Detalle de un ticket con su historial |
| `PATCH` | `/tickets/:id/avanzar` | Avanzar al siguiente estado, según el rol |
| `PATCH` | `/tickets/:id/rechazar` | Rechazar (Depósito o Administración, con motivo) |
| `PATCH` | `/tickets/:id/anular` | Anular (solo Administración, con motivo) |
| `POST` | `/tickets/:id/reemplazo` | Crear un ticket de reemplazo de un rechazado (Vendedor o Administración) |
| `GET` | `/productos`, `/productos/:id` | Consultar productos; con `?usuarioId=` de Administración incluye el precio de costo |
| `POST`, `PATCH` | `/productos`, `/productos/:id` | Alta y modificación de productos y precios (solo Administración) |
| `POST` | `/movimientos-stock` | Movimiento manual de stock: carga inicial o ajuste (solo Administración) |
| `GET` | `/movimientos-stock/producto/:productoId` | Historial de movimientos de un producto |
| `GET`, `POST` | `/users` | Listar y crear usuarios |
| `GET`, `PATCH`, `DELETE` | `/users/:id` | Consultar, modificar o reactivar, e inactivar un usuario |

## Stock

El stock no se reserva: se descuenta al pasar un ticket a *facturado* y se reintegra al anular
uno facturado. Si algún ítem no alcanza, el ticket no se factura. Cada cambio queda registrado en
`movimientos_stock`. Las reglas completas están en
[`docs/Majito_Reglas_de_Negocio.md`](../docs/Majito_Reglas_de_Negocio.md).

## Limitaciones conocidas

- El login valida las credenciales pero no emite token (JWT). El usuario que realiza cada acción
  se envía como `usuarioId` (o `creadoPor`) en el cuerpo o en la query, y el backend valida que
  exista, esté activo y tenga el rol necesario.
- Las rutas de `/users` todavía no exigen un usuario de Administración.
- Los tests unitarios (`npm test`) no se ejecutan por un problema de configuración entre
  TypeScript y Jest (error TS5011).
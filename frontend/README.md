# Majito — Frontend

Aplicación web de Majito, desarrollada con React, TypeScript y Vite. Es responsiva, para usarse
desde PC (Administración), tablet (Vendedor) y tablet o celular (Depósito).

En producción corre en Vercel: https://majito-theta.vercel.app. Cada merge a `main` se despliega
automáticamente.

## Requisitos

- Node.js 22 (LTS)
- El backend corriendo (ver [`backend/README.md`](../backend/README.md))

## Puesta en marcha

```bash
npm install
npm run dev
```

La aplicación queda disponible en la dirección que muestra Vite en la consola (por defecto,
`http://localhost:5173`). En desarrollo, Vite redirige las llamadas a `/api` al backend local en
`http://localhost:3000`, así que no hace falta configurar nada más.

## Variables de entorno

| Variable | Descripción |
|---|---|
| `VITE_API_URL` | URL base de la API. En producción apunta al backend de Render. Si no se define, se usa `/api` (el proxy de Vite) |

## Funcionalidades por rol

- **Todos:** inicio de sesión, listado de pedidos con filtro por estado (se actualiza solo cada
  20 segundos), detalle del pedido con su historial y consulta del catálogo.
- **Vendedor:** alta de pedidos y pedidos de reemplazo desde uno rechazado.
- **Depósito:** avanzar pedidos en preparación y entrega, y rechazarlos con motivo.
- **Administración:** todo lo anterior (salvo marcar un pedido como listo para facturar), más
  facturar, cerrar y anular pedidos, ver el precio de costo en Catálogo e Inventario, y gestionar
  usuarios.

## Estructura

```
src/
├── assets/       # Imágenes y recursos estáticos
├── components/   # Formularios y bloques reutilizables (alta, acciones, reemplazo)
├── context/      # Sesión del usuario actual, disponible para toda la aplicación
├── hooks/        # Sesión y actualización periódica
├── layouts/      # Layout y navegación, con opciones visibles según el rol
├── pages/        # Pantallas
├── routes/       # Definición de rutas y rutas protegidas por
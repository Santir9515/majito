# Majito – Esquema de Base de Datos
**Trabajo Final Integrador – Entrega Final**
 
Base de datos documental (MongoDB). Este documento acompaña al listado de módulos y describe las colecciones que sostienen el sistema, sus campos y sus relaciones.
 
Nota general: las colecciones `users`, `productos` y `tickets` incluyen automáticamente los campos `createdAt` y `updatedAt` (timestamps de creación y última modificación), generados por Mongoose y no listados campo por campo en las tablas de abajo por ser un comportamiento estándar de todas las colecciones.
 
## 1. Resumen de colecciones
 
| Colección | Propósito |
|---|---|
| `users` | Personas que operan el sistema, con su rol asignado |
| `productos` | Catálogo de productos con su unidad, precios y stock, migrado desde Tango Gestión |
| `tickets` | Pedidos del circuito completo, con su estado, historial y vínculos |
| `movimientos_stock` | Auditoría de cada cambio de stock: qué se movió, cuánto, por qué, con qué comprobante y quién |
 
## 2. Colección `users`
 
| Campo | Tipo | Descripción |
|---|---|---|
| `nombre` | String | Nombre completo del usuario |
| `email` | String (único) | Usado como identificador de acceso |
| `passwordHash` | String | Contraseña hasheada (bcrypt); nunca se expone en las respuestas de la API |
| `rol` | Enum | `vendedor` \| `administracion` \| `deposito` |
| `activo` | Boolean | Permite inactivar un usuario sin borrarlo, preservando la integridad del historial de tickets que lo referencian |
 
## 3. Colección `productos`
 
| Campo | Tipo | Descripción |
|---|---|---|
| `codigo` | String (único) | Identificador del producto en Tango Gestión; clave de la importación |
| `nombre` | String | Nombre del producto |
| `categoria` | String (opcional) | Agrupación del producto. La exportación de Tango no la incluye |
| `unidad` | Enum | `M2` (metros cuadrados, admite hasta 2 decimales) \| `PZ` (piezas, solo enteros). Por defecto `PZ`; se toma de Tango al importar |
| `precio` | Number (mínimo 0), opcional | Precio de venta (de catálogo) por unidad. Es único por producto (no varía por ticket); solo Administración puede definirlo o modificarlo. Puede faltar si la planilla de Tango no lo trae |
| `precioCosto` | Number (mínimo 0), opcional | Precio de costo por unidad. Está excluido por defecto de las consultas (`select: false`) y el backend solo lo incluye cuando lo pide un usuario de Administración activo. Solo ese rol puede definirlo o modificarlo. |
| `stockActual` | Number (mínimo 0) | Cantidad disponible, en la unidad del producto y redondeada a 2 decimales. Majito es la fuente de verdad a partir de la migración inicial. El esquema valida explícitamente que no pueda quedar en negativo |
| `activo` | Boolean | Permite dar de baja un producto sin borrarlo: un producto inactivo no se puede incluir en pedidos nuevos |
 
## 4. Colección `tickets`
 
| Campo | Tipo | Descripción |
|---|---|---|
| `cliente` | String | Nombre del cliente que hace el pedido |
| `items` | Array de sub-documentos | Ver detalle en 4.1 |
| `estado` | Enum | Ver flujo de estados en la sección 6 |
| `notas` | String (opcional) | Notas libres (ej. "pago por adelantado") |
| `creadoPor` | ObjectId → `users` | Quién generó el ticket |
| `historial` | Array de sub-documentos | Ver detalle en 4.2 |
| `motivoAnulacion` | String (opcional) | Obligatorio en la práctica cuando `estado = anulado` |
| `motivoRechazo` | String (opcional) | Obligatorio en la práctica cuando `estado = rechazado` |
| `ticketOrigenId` | ObjectId → `tickets` (opcional) | En un ticket de reemplazo, referencia al ticket rechazado que le dio origen |
| `ticketsReemplazoIds` | Array de ObjectId → `tickets` (opcional) | En un ticket rechazado, referencias a los tickets de reemplazo creados a partir de él. Puede haber más de uno (por ejemplo, si el pedido se desglosa en un pedido con los ítems con stock y otro con el ítem pendiente). Relación bidireccional con `ticketOrigenId` |
 
### 4.1 Sub-documento `items[]`
| Campo | Tipo | Descripción |
|---|---|---|
| `productoId` | ObjectId → `productos` | Producto pedido |
| `productoNombre` | String | Snapshot del nombre del producto al momento de crear el ticket, para que el histórico no dependa de cambios posteriores en el catálogo |
| `productoCodigo` | String | Snapshot del código del producto, mismo motivo que arriba |
| `productoUnidad` | Enum (opcional) | Snapshot de la unidad del producto (`M2` o `PZ`). Falta en los tickets creados antes de las unidades, que se interpretan como piezas |
| `cantidad` | Number | Cantidad solicitada, en la unidad del producto: hasta 2 decimales en `M2`, entera en `PZ` |
 
### 4.2 Sub-documento `historial[]`
| Campo | Tipo | Descripción |
|---|---|---|
| `estado` | Enum | Estado al que cambió el ticket en ese momento |
| `usuario` | ObjectId → `users` | Quién hizo el cambio |
| `fecha` | Date | Cuándo se hizo (automático) |
| `motivo` | String (opcional) | Se completa en anulación y rechazo |
 
`items` y `historial` se modelan como sub-documentos embebidos (no como colecciones aparte), porque siempre se leen y escriben junto con su ticket — es el patrón recomendado en MongoDB para datos que no tienen sentido de forma independiente.
 
## 5. Colección `movimientos_stock`
 
Registra cada cambio en el stock de un producto, para poder auditar quién lo modificó, cuándo y por qué. Es de solo alta: los movimientos no se modifican ni se eliminan.
 
| Campo | Tipo | Descripción |
|---|---|---|
| `productoId` | ObjectId → `productos` | Producto afectado |
| `cantidad` | Number (con signo, distinto de 0) | Positiva suma stock, negativa resta. En la unidad del producto, redondeada a 2 decimales |
| `tipo` | Enum | `migracion_inicial` \| `ajuste_manual` \| `descuento_facturacion` \| `reintegro_anulacion` |
| `usuarioId` | ObjectId → `users` | Quién generó el movimiento |
| `fecha` | Date | Cuándo ocurrió (automático) |
| `ticketId` | ObjectId → `tickets` (opcional) | Solo en `descuento_facturacion` y `reintegro_anulacion`: vincula el movimiento al ticket que lo originó |
| `motivo` | String (opcional) | Obligatorio en `ajuste_manual`. La importación registra "Importación desde Tango" |
| `comprobante` | String (opcional) | Número de factura o remito de compra. Obligatorio en los ingresos de mercadería (`ajuste_manual` con cantidad positiva) |
 
Índices: por `productoId` y `fecha` (movimientos de un producto, del más reciente al más antiguo) y por `fecha` (listado general).
 
## 6. Flujo de estados
 
```mermaid
stateDiagram-v2
    [*] --> creado
    creado --> en_revision
    en_revision --> en_preparacion
    en_preparacion --> listo_para_facturar
    listo_para_facturar --> facturado
    facturado --> entregado
    entregado --> cerrado
    cerrado --> [*]
 
    creado --> anulado
    en_revision --> anulado
    en_preparacion --> anulado
    listo_para_facturar --> anulado
    facturado --> anulado
    rechazado --> anulado
    anulado --> [*]
 
    creado --> rechazado
    en_revision --> rechazado
    en_preparacion --> rechazado
    listo_para_facturar --> rechazado
    rechazado --> [*]
```
 
Dos estados de excepción:
- **`anulado`**: disponible desde cualquier estado hasta `facturado` inclusive, y también desde `rechazado` cuando el cliente no acepta la alternativa y el ticket no tiene reemplazos. Iniciado por el cliente o por decisión interna (arrepentimiento, error de pago, falta de acuerdo tras un rechazo). Requiere motivo.
- **`rechazado`**: disponible desde cualquier estado anterior a `facturado`. Iniciado por falta de stock o diferencia detectada en depósito. Requiere motivo. Los tickets de reemplazo se crean con `ticketOrigenId` apuntando a este, y este queda con sus ids en `ticketsReemplazoIds`. Un mismo rechazado puede tener más de un reemplazo.
 
## 7. Relaciones entre colecciones
 
```mermaid
erDiagram
    users ||--o{ tickets : "creadoPor"
    users ||--o{ tickets : "historial.usuario"
    productos ||--o{ tickets : "items.productoId"
    tickets |o--o{ tickets : "ticketOrigenId / ticketsReemplazoIds"
    productos ||--o{ movimientos_stock : "productoId"
    users ||--o{ movimientos_stock : "usuarioId"
    tickets |o--o{ movimientos_stock : "ticketId"
 
    users {
        string nombre
        string email
        string passwordHash
        string rol
        boolean activo
    }
    productos {
        string codigo
        string nombre
        string categoria
        string unidad
        number precio
        number precioCosto
        number stockActual
        boolean activo
    }
    tickets {
        string cliente
        array items
        string estado
        string notas
        objectId creadoPor
        array historial
        objectId ticketOrigenId
        array ticketsReemplazoIds
    }
    movimientos_stock {
        objectId productoId
        number cantidad
        string tipo
        objectId usuarioId
        date fecha
        objectId ticketId
        string motivo
        string comprobante
    }
```
 
Todas las relaciones son referencias (ObjectId), no joins ni claves foráneas impuestas por la base — la integridad la garantiza la aplicación, no MongoDB.
 
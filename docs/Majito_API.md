# Majito — API del backend (versión provisional)
 
Descripción de las rutas del backend tal como están implementadas al 15/12/2026. Es una versión
provisional: la API cambiará cuando se incorpore el login con JWT (ver sección 6).
 
## 1. Convenciones
 
- **URL base:** `http://localhost:3000` en local y `https://majito.onrender.com` en producción. No hay prefijo `/api`.
- **Formato:** JSON en pedidos y respuestas. El tamaño máximo de un pedido es 2 MB (para la importación del catálogo completo).
- **Identificación del usuario (provisional):** hasta tener autenticación, el usuario que realiza
  la acción viaja en el pedido: como `usuarioId` en el body (o en la query en los listados de
  productos y de movimientos) y como `creadoPor` al crear un ticket o un reemplazo. Con JWT este
  dato dejará de enviarse y se tomará del token.
- **Validación:** los campos no declarados en cada pedido se descartan sin error. Los campos
  inválidos o faltantes devuelven `400` con el detalle en `message`.
- **Identificadores:** los `id` son los `_id` de MongoDB (24 caracteres hexadecimales). Un id con otro formato devuelve `400`.
- **Cantidades:** según la unidad del producto, admiten hasta 2 decimales (`M2`) o solo enteros (`PZ`). Una cantidad que no respeta la unidad devuelve `400`. El stock se redondea a 2 decimales en cada operación.
- **Email duplicado:** crear o modificar un usuario con un email que ya existe devuelve `409`.
- **Recurso inexistente:** consultar, modificar o inactivar con un `id` válido que no existe devuelve `404`.
- **Errores de reglas de negocio:** una transición inválida devuelve `400` y un usuario sin permiso,
  inactivo o inexistente devuelve `403`, siempre con un mensaje descriptivo en `message`. La falta de
  stock al facturar devuelve `400` con el mensaje `Stock insuficiente para "<producto>" (se necesitan N)`.
 
## 2. Tickets
 
| Método y ruta | Descripción | Datos |
|---|---|---|
| `POST /tickets` | Crea un ticket en estado `creado` (CU-02) | Body: `cliente`, `items` (lista de `productoId` y `cantidad`, mínimo 1 ítem), `notas` (opcional), `creadoPor` |
| `GET /tickets` | Lista los tickets | Query opcional: `estado` (uno o varios separados por coma, por ejemplo `?estado=creado,facturado`) |
| `GET /tickets/:id` | Devuelve un ticket con su historial (CU-19) | — |
| `PATCH /tickets/:id/avanzar` | Pasa el ticket al estado siguiente del flujo (CU-04 a CU-09) | Body: `usuarioId` |
| `PATCH /tickets/:id/anular` | Anula el ticket (CU-13) | Body: `usuarioId`, `motivo` (obligatorio) |
| `PATCH /tickets/:id/rechazar` | Rechaza el ticket (CU-11) | Body: `usuarioId`, `motivo` (obligatorio) |
| `POST /tickets/:id/reemplazo` | Crea un ticket de reemplazo de uno rechazado (CU-12) | Body: `creadoPor`, `items` (mínimo 1), `notas` (opcional) |

 
Notas:
 
- `POST /tickets` exige que `creadoPor` sea un usuario activo con rol Vendedor o Administración; si no lo es, responde `403`.
- La cantidad de cada ítem se valida según la unidad del producto (ver Convenciones). El ítem guarda una copia del nombre, el código y la unidad del producto.
- `avanzar` no recibe el estado destino: el sistema calcula el siguiente según el estado actual
  (creado → en_revision → en_preparacion → listo_para_facturar → facturado → entregado → cerrado)
  y valida que el rol del usuario pueda hacer esa transición; si no puede, responde `403`.
  El paso de `en_preparacion` a `listo_para_facturar` es exclusivo de Depósito.
- Al avanzar de `listo_para_facturar` a `facturado`, el sistema descuenta el stock de cada ítem
  (RF-15). Si algún ítem no alcanza, no se factura ni se descuenta nada.
- `rechazar` lo pueden usar Depósito y Administración, desde `creado` hasta `listo_para_facturar` inclusive.
- `anular` es exclusivo de Administración. Al anular un ticket `facturado`, el sistema reintegra el stock automáticamente (RF-07). Un ticket `rechazado` con reemplazos no puede anularse.
- `reemplazo` lo pueden usar Vendedor y Administración, solo sobre un ticket `rechazado`. El cliente se toma del ticket original.
- Estados posibles: `creado`, `en_revision`, `en_preparacion`, `listo_para_facturar`, `facturado`,
  `entregado`, `cerrado`, `anulado`, `rechazado`.
- `GET /tickets/:id` devuelve el historial con el nombre de quien hizo cada cambio: `usuario` viene como `{ _id, nombre }`. Las respuestas de avanzar, rechazar y anular traen solo el id.
 
Forma de un ticket en las respuestas:
 
| Campo | Descripción |
|---|---|
| `_id` | Identificador |
| `cliente` | Nombre del cliente |
| `items` | Lista de `productoId`, `productoNombre`, `productoCodigo`, `productoUnidad` y `cantidad` (`productoUnidad` falta en los tickets creados antes de las unidades) |
| `estado` | Estado actual |
| `notas` | Notas del pedido |
| `creadoPor` | Usuario que lo creó |
| `historial` | Lista de `estado`, `usuario`, `fecha` y `motivo` (cuando corresponde) |
| `motivoAnulacion`, `motivoRechazo` | Presentes solo si el ticket fue anulado o rechazado |
| `ticketOrigenId` | En un reemplazo, el ticket rechazado del que proviene |
| `ticketsReemplazoIds` | En un ticket rechazado, sus tickets de reemplazo |
| `createdAt`, `updatedAt` | Fechas de creación y última modificación |
 
Ejemplo:
 
```bash
curl -X PATCH http://localhost:3000/tickets/<id>/avanzar \
  -H "Content-Type: application/json" \
  -d '{"usuarioId": "<id del usuario>"}'
```
 
## 3. Productos
 
| Método y ruta | Descripción | Datos |
|---|---|---|
| `POST /productos` | Da de alta un producto (RF-18) | Body: `usuarioId` (debe ser Administración), `codigo`, `nombre`, `categoria` (opcional), `unidad` (`M2` o `PZ`, por defecto `PZ`), `precio` (opcional, ≥ 0), `precioCosto` (opcional, ≥ 0). El producto nace con stock 0: el stock se carga con un movimiento (sección 4) |
| `POST /productos/importar` | Importa el catálogo y el stock inicial desde la planilla de Tango (RF-12, CU-20) | Body: `usuarioId` (debe ser Administración), `simular` (opcional, `true` para no guardar nada), `filas` (de 1 a 5.000, cada una con `codigo`, `nombre`, `unidad`, `stock` y, opcionalmente, `precio` y `precioCosto`) |
| `GET /productos` | Lista los productos y su stock (CU-14, CU-21) | Query opcional: `usuarioId`. Con un usuario de Administración activo la respuesta incluye `precioCosto`; en cualquier otro caso, no |
| `GET /productos/:id` | Devuelve un producto | Query opcional: `usuarioId` (igual que el listado) |
| `PATCH /productos/:id` | Modifica un producto, incluidos los precios y el estado (RF-18) | Body: `usuarioId` (debe ser Administración) y cualquiera de los campos del alta, o `activo` para activarlo o inactivarlo |
 
Campos de un producto: `_id`, `codigo`, `nombre`, `categoria`, `unidad` (`M2` o `PZ`), `precio` (precio de venta), `precioCosto` (solo para Administración), `stockActual`, `activo`.

- `POST /productos` rechaza un código que ya existe con `409` (`Ya existe un producto con el código …`).
 
Importación (`POST /productos/importar`):
 
- Cada fila se valida por separado: una fila con error no impide importar las demás.
- El código es la clave. Un código nuevo crea el producto; uno existente actualiza `nombre`, `unidad` y los precios.
- El stock inicial se registra como movimiento `migracion_inicial` una sola vez por producto: si el producto ya tenía carga inicial, el stock no cambia. Por eso la importación se puede repetir.
- Una fila con stock 0 crea el producto sin movimiento.
- Respuesta (`200`), igual en la simulación y en la importación real:
 
```json
{
  "simulacion": false,
  "resumen": { "filas": 75, "creados": 69, "actualizados": 0, "errores": 6, "conStockCargado": 69 },
  "filas": [
    { "fila": 1, "codigo": "E3030001", "resultado": "creado", "stockCargado": 0.63 },
    { "fila": 37, "codigo": "E3060011", "resultado": "error", "stockCargado": 0,
      "detalle": "Stock 148.56: Las piezas se manejan en cantidades enteras" }
  ]
}
```
 
## 4. Movimientos de stock
 
Los movimientos de tipo `descuento_facturacion` y `reintegro_anulacion` los genera el sistema al
facturar o anular un ticket, y los de `migracion_inicial`, también la importación; no se cargan
como ajuste. Los movimientos son de solo alta: no se modifican ni se eliminan.
 
| Método y ruta | Descripción | Datos |
|---|---|---|
| `POST /movimientos-stock` | Registra un movimiento manual: carga inicial o ajuste (CU-16, CU-20) | Body: `productoId`, `tipo` (`migracion_inicial` o `ajuste_manual`), `cantidad` (con signo), `usuarioId`, `motivo`, `comprobante` |
| `GET /movimientos-stock` | Lista general de movimientos, del más reciente al más antiguo (CU-15) | Query: `usuarioId` (debe ser Administración); opcionales: `productoId`, `tipo`, `desde` y `hasta` (fechas ISO, inclusive), `pagina` (por defecto 1) y `porPagina` (por defecto 20, máximo 100) |
| `GET /movimientos-stock/producto/:productoId` | Lista los movimientos de un producto (CU-15) | Query: `usuarioId` (debe ser Administración) |
 
Notas:
 
- `motivo` es obligatorio cuando el tipo es `ajuste_manual`.
- `comprobante` (máximo 60 caracteres) es obligatorio en los ingresos de mercadería: un `ajuste_manual` con cantidad positiva y sin comprobante devuelve `400` con el mensaje `Un ingreso de mercadería necesita el número de comprobante`. En las bajas es opcional.
- `cantidad` es positiva para sumar stock y negativa para restarlo, y respeta la unidad del producto. Un movimiento que dejaría el stock en negativo es rechazado (RNF-08).
- La carga inicial (`migracion_inicial`) solo se acepta una vez por producto y con cantidad positiva.
- Campos de un movimiento: `productoId`, `tipo`, `cantidad`, `usuarioId`, `fecha`, `ticketId`
  (solo en descuentos y reintegros), `motivo` y `comprobante`.
- El listado general devuelve `{ total, pagina, porPagina, movimientos }`. En cada movimiento,
  `productoId` viene con `codigo`, `nombre` y `unidad`, y `usuarioId` con el `nombre` del usuario.
 
## 5. Usuarios
 
| Método y ruta | Descripción | Datos |
|---|---|---|
| `POST /users` | Crea un usuario (CU-17) | Body: `nombre`, `email`, `password` (mínimo 6 caracteres), `rol` |
| `GET /users` | Lista los usuarios | — |
| `GET /users/:id` | Devuelve un usuario | — |
| `GET /resumen` | Panel de inicio de Administración (RF-21, CU-22) | Query: `usuarioId` (debe ser Administración activo; si no, `403`) |
| `PATCH /users/:id` | Modifica los datos de un usuario o lo reactiva | Body: cualquiera de los campos del alta, o `activo` |
| `DELETE /users/:id` | Inactiva un usuario (`activo = false`); no lo elimina (RF-04) | — |
 
La contraseña se guarda con hash (bcrypt) y nunca se devuelve en las respuestas (RF-03).
`rol` toma uno de los valores del enum `Role`: `vendedor`, `administracion` o `deposito`.
 
Limitación conocida: estas rutas todavía no exigen un usuario de Administración. El frontend solo
muestra el panel de Usuarios a ese rol, pero la API acepta pedidos de cualquiera.

Respuesta: `pedidos` (`porRevisar`, `listosParaFacturar`, `entregadosSinCerrar`, `rechazadosSinReemplazo`, `facturadosDelMes`), `demorados` (`dias`, `total` y los 5 `pedidos` más antiguos con `cliente`, `estado` y `updatedAt`), `stock` (`productosActivos`, `sinStock`, `stockBajo`, `sinPrecio`, `valorAlCosto`) y `ultimosMovimientos` (los 5 más recientes, con producto y usuario). El stock bajo usa el mismo umbral que el Inventario: hasta 10 m² o 20 piezas.
 
### 5.1 Inicio de sesión
 
| Método y ruta | Descripción | Datos |
|---|---|---|
| `POST /auth/login` | Valida el email y la contraseña (RF-01) | Body: `email`, `password` |
 
Respuestas:
 
- `200`: devuelve el usuario (`_id`, `nombre`, `email`, `rol`, `activo`, fechas), sin la contraseña.
- `401`: `Email o contraseña incorrectos`. Es el mismo mensaje para un email inexistente y para una contraseña incorrecta.
- `403`: `Usuario inactivo` (RF-04).
- `400`: faltan datos o el email no tiene formato válido.
 
El login no emite token: valida las credenciales y devuelve el usuario. Las acciones siguen identificándose con `usuarioId` (ver Convenciones).
 
## 6. Previsto, todavía no implementado
 
| Funcionalidad | Requerimiento | Ruta prevista |
|---|---|---|
| Tokens JWT y validación de roles en el servidor, en lugar de `usuarioId` | RF-01, RF-02, RNF-03, RNF-09 | Header `Authorization` en cada pedido |
| Editar un ticket | RF-16 | `PATCH /tickets/:id` |
| Comentarios de avance | RF-17 | Ruta a definir |
| Restringir las rutas de usuarios a Administración | RF-04, RNF-03 | `POST /users`, `PATCH /users/:id`, `DELETE /users/:id` |
| Nombre del usuario en el historial del ticket | RF-09 | `GET /tickets/:id` |
| Paginación del listado de tickets | RNF-10 | `GET /tickets` con parámetros de página |
 
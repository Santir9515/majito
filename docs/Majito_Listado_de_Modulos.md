# Majito – Listado de Módulos
 
**Trabajo Final Integrador – Entrega Final**
 
**Equipo:** Santiago Rodríguez (backend/arquitectura) y Maximiliano Rojas (frontend/relevamiento)
 
## 1. Contexto
 
Majito es el sistema interno de gestión de pedidos por tickets para Cerámica Maja SRL, que digitaliza el circuito actual (recepción del pedido → revisión de stock y precio → preparación en depósito → facturación), dando trazabilidad a cada pedido.
 
Este listado de módulos, junto con el esquema de base de datos, corresponde a la 2.ª entrega del proyecto y actualiza la propuesta original (agosto 2026) con los cambios acordados con el tutor desde entonces, incluyendo las mejoras sugeridas en la revisión de esta entrega (ver sección 3). Se actualizó al 15/12/2026 con lo incorporado a partir de la exportación real de stock de Tango: unidades de medida, importación del catálogo, ajustes de stock con comprobante, historial de movimientos y activación de productos.
 
## 2. Evolución respecto a la propuesta original
 
| Aspecto | Propuesta original (ago. 2026) | Versión actual |
|---|---|---|
| Estados del pedido | 5 estados (creado, en revisión, en preparación, listo para facturar, cerrado) | 9 estados (creado, en_revision, en_preparacion, listo_para_facturar, facturado, entregado, cerrado, anulado, rechazado) |
| Roles | 5 (vendedor, administración, depósito, facturación, logística) | 3 (Vendedor, Administración, Depósito) |
| Stock | Migración completa del stock a Majito; Tango queda como registro histórico | Confirmado: se mantiene la migración completa. Majito pasa a ser la única fuente de verdad del stock a partir de la migración inicial desde Tango. Se evaluó un modelo alternativo de reserva/comprometido con Tango como verdad física, pero se descartó por la complejidad adicional que agregaba sin necesidad, dado el tiempo disponible para el proyecto. |
| Módulos | Stock y productos mencionados solo en el esquema de datos, sin módulo funcional propio; historial descripto como característica de Pedidos | Catálogo de Productos e Inventario se separan como módulos propios; Historial pasa a describirse como capacidad transversal del sistema |
 
## 3. Listado de módulos
 
### 3.1 Módulo de Autenticación y Usuarios
 
- Login y gestión de sesión
- 3 roles: Vendedor, Administración, Depósito
- Permisos y acciones habilitadas según rol
- Alta, inactivación y reactivación de usuarios: solo Administración
### 3.2 Módulo de Catálogo de Productos

- Consulta y búsqueda de productos (por nombre y código)
- Detalle de producto: código, nombre, unidad de medida (m² o piezas), precio de catálogo y stock actual
- Modificación del precio de venta y del precio de costo, con el margen resultante: disponible solo para Administración
- Activación e inactivación de productos (solo Administración): un producto inactivo no se puede pedir, pero conserva su stock y su historial
- Importación del catálogo desde la planilla de stock de Tango: crea los productos nuevos y actualiza nombre, unidad y precios de los existentes, usando el código como clave. Simula antes de guardar e informa el resultado fila por fila
- Alta individual de producto (solo Administración): código de Tango único, nombre, unidad y precios opcionales; el producto nace con stock 0 y el stock entra con un ingreso con comprobante
### 3.3 Módulo de Inventario
 
- Consulta de stock disponible por producto, con su situación (sin stock, bajo o normal) y su valor al costo
- Carga inicial: el stock migrado desde Tango se registra con la importación, una sola vez por producto
- Ajustes manuales de Administración: ingresos de mercadería (con número de comprobante obligatorio) y bajas por rotura, pérdida o diferencia de recuento, siempre con motivo
- Cantidades según la unidad del producto: hasta 2 decimales en m² y enteros en piezas
- Historial de movimientos de stock (cargas iniciales, ajustes, descuentos por facturación y reintegros por anulación), filtrable por producto, tipo y fechas
- Es la fuente de verdad de stock consultada por el Módulo de Gestión de Pedidos; no incluye en esta entrega reposición automática ni un stock mínimo propio de cada producto
### 3.4 Módulo de Gestión de Pedidos (núcleo del sistema)
 
- Alta de pedido, con canal de ingreso (vendedor viajante o consulta directa del cliente)
- Consulta de stock contra el Módulo de Inventario al momento de crear/revisar el pedido, con un aviso (que no bloquea) si la cantidad pedida supera el stock disponible
- Cantidades según la unidad del producto; cada ítem guarda el nombre, el código y la unidad del producto al momento de crearse
- Transición por los 9 estados del pedido, incluyendo rechazo (por falta de stock o diferencia detectada en depósito, con uno o más tickets de reemplazo vinculados al original) y anulación (disponible hasta facturado inclusive, con motivo obligatorio y reintegro automático de stock si ya estaba facturado; la factura y su nota de crédito se gestionan por separado en Tango, fuera de Majito).
- Notas libres asociadas al pedido (ej. "pago por adelantado", "embalar en pallet")
- El seguimiento de cambios de estado del pedido se registra mediante la capacidad transversal de Historial (ver sección 4)
### 3.5 Módulo de Administración/Excepciones
 
- Registro de motivo de anulación (mediante el Historial del pedido correspondiente)
- Anulación de pedidos ya facturados: Majito anula el pedido y reintegra el stock, pero no anula la factura; la nota de crédito la emite Administración en Tango. Administración debe anular recién cuando la mercadería haya vuelto al depósito; el sistema no controla este punto
- Gestión del rechazo de pedidos y su vínculo con el ticket de reemplazo
- Base para la futura extensión "Manejo de Devoluciones" (pedidos ya entregados) — fuera de alcance de esta entrega
### 3.6 Módulo de Reportes/Consulta Histórica
 
Fuera de alcance en su parte analítica (reportes de ventas e históricos). Se implementó un panel de resumen operativo para Administración: pedidos pendientes por estado, pedidos demorados, situación del stock, facturados del mes y últimos movimientos. 

## 4. Capacidades transversales
 
### 4.1 Historial
 
El historial no es un módulo aislado, sino una capacidad transversal del sistema: registra quién hizo un cambio, cuándo y con qué motivo (cuando corresponde), y queda disponible para consulta desde el pedido al que pertenece.
 
Aplica al ciclo de vida del pedido (cambios de estado, anulaciones, rechazos) y también al stock: cada movimiento de inventario registra el usuario, la fecha, el motivo y, en los ingresos, el comprobante, y puede consultarse en el historial de movimientos. Se destaca como capacidad propia porque es clave para la trazabilidad que es el objetivo central de Majito, y por eso también será un punto fuerte a mostrar en la defensa.
 
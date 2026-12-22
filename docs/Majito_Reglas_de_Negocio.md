# Majito – Reglas de Negocio
**Sistema de gestión de pedidos por tickets — Cerámica Maja SRL**
 
## 1. Estados del pedido
 
El pedido avanza en general en este orden, con historial de cambios (quién, cuándo, qué) para trazabilidad. Se permiten excepciones válidas al orden general (ver sección 3).
 
| Estado | Quién lo dispara | Descripción |
|---|---|---|
| Creado | Vendedor / Administración | Pedido cargado con cliente, producto y cantidad. |
| En Revisión | Administración | Se consulta el stock disponible (informativo, sin reserva), el precio y las cantidades. Si el stock no alcanza se rechaza. |
| En preparación | Depósito / Administración | Depósito arma físicamente el pedido. |
| Listo para facturar | Depósito (exclusivo) | Pedido armado y listo para facturación. Solo Depósito puede confirmarlo. |
| Facturado | Administración | La factura y el remito ya se emitieron legalmente (en Tango). Majito registra el estado, pero no emite ni anula esos comprobantes. |
| Entregado | Depósito / Administración | Pedido entregado al cliente. |
| Cerrado | Administración | Ciclo del pedido finalizado. |
| Anulado | Administración | Excepción — ver sección 3. |
| Rechazado | Administración / Depósito | Excepción por falta de stock o diferencia detectada. Puede tener uno o más tickets de reemplazo vinculados (desglose del pedido original). |
 
### Tabla de equivalencias
 
| Estado (nombre visible) | Valor en el sistema |
|---|---|
| Creado | creado |
| En Revisión | en_revision |
| En preparación | en_preparacion |
| Listo para facturar | listo_para_facturar |
| Facturado | facturado |
| Entregado | entregado |
| Cerrado | cerrado |
| Anulado | anulado |
| Rechazado | rechazado |
 
 
## 2. Reglas por rol
 
### 2.1 Vendedor
- Crea pedidos: cliente, producto y cantidad son obligatorios; notas libres opcionales (ej.: "pago por adelantado").
- Puede editar el pedido únicamente mientras esté en estado "Creado".
- Puede crear tickets de reemplazo de un pedido Rechazado (ver sección 3.1).
 
### 2.2 Depósito
- Mueve el pedido de En Revisión a En preparación, de En preparación a Listo para facturar, y de Facturado a Entregado.
- Agrega comentarios de avance.
- No modifica cliente, producto ni cantidad.
- Puede rechazar el pedido si detecta una diferencia física respecto a lo cargado (ver sección 3).
 
### 2.3 Administración
- Opera el día a día como cualquier otro rol: puede crear pedidos, moverlos entre estados y agregar comentarios, según el detalle de la matriz de permisos (sección 5). La única transición que no puede hacer es de En preparación a Listo para facturar, que es exclusiva de Depósito.
- Puede editar pedidos hasta Listo para facturar inclusive.
- Es quien genera la factura y el remito, lo cual dispara el paso a "Facturado".
- No puede facturar un pedido que no llegó al estado "Listo para facturar".
- Importa el catálogo y el stock inicial desde Tango, registra los ajustes de stock, mantiene los precios y activa o inactiva productos (sección 6).
- Además, maneja las excepciones detalladas en la sección 3.
 
## 3. Rol de Admin (detalle)
 
Ocupado por un encargado o responsable autorizado por gerencia (no necesariamente el dueño ni alguien técnico). Puede operar como cualquier rol en el día a día, además de resolver estas excepciones:
 
| Acción | Cuándo aplica | Qué dispara |
|---|---|---|
| Anular pedido | Desde Creado hasta Facturado inclusive, o un pedido Rechazado que no tiene reemplazos. | Requiere motivo obligatorio. Si el pedido estaba Facturado, el stock se reintegra automáticamente (ver sección 6) y se aplica lo indicado en la sección 3.2. |
| Rechazar pedido | Hasta Listo para facturar inclusive, por falta de stock o diferencia física. | Requiere motivo obligatorio. El pedido rechazado queda como registro; solo puede anularse si no tiene reemplazos. Los tickets de reemplazo (uno o varios) quedan vinculados a él en ambos sentidos. |
| Manejo de Devoluciones (extensión a futuro) | Pedido ya facturado (posterior a la factura). | No anula el pedido original: registra la devolución como hecho separado, sin borrar el historial. |
 
El sistema debe distinguir automáticamente cuál de las acciones ofrecer, según el estado en que se encuentre el pedido.
 
### 3.1 Tickets de reemplazo
 
- **Qué es:** un pedido nuevo que se crea a partir de uno Rechazado, para entregar al cliente lo que sí se puede cumplir (por ejemplo, un desglose en varios pedidos).
- **Quién lo crea:** Vendedor o Administración. Depósito no puede crearlo.
- **Cuándo:** solo a partir de un pedido en estado Rechazado.
- **Cómo se crea:** el actor parte de los ítems del pedido rechazado, los ajusta (producto y cantidad) y agrega notas opcionales. El sistema toma el cliente del pedido original y copia el nombre, el código y la unidad de cada producto desde el catálogo.
- **Estado inicial:** Creado. A partir de ahí sigue el flujo normal de estados, como cualquier otro pedido.
- **Relación con el original:** queda vinculado en ambos sentidos: el reemplazo registra su pedido de origen y el rechazado registra la lista de sus reemplazos.
- **Cantidad:** un mismo pedido Rechazado puede tener varios reemplazos.
- **Efecto sobre el original:** el pedido Rechazado no cambia de estado. Mientras tenga reemplazos no puede anularse.
- **Stock:** crear el reemplazo no descuenta stock; se descuenta cuando ese reemplazo se factura.
 
### 3.2 Anulación de un pedido Facturado
 
- **Qué significa "Facturado":** la factura y el remito ya se emitieron legalmente (en Tango). Majito no emite ni anula esos comprobantes.
- **Qué hace Majito al anular:** anula el pedido como registro del sistema y reintegra el stock. La factura no se anula desde Majito.
- **Nota de crédito:** la emite Administración por separado, en Tango, fuera de Majito.
- **Mercadería que ya salió a reparto:** hay que esperar a que vuelva al depósito. Recién entonces se hace la nota de crédito en Tango y la anulación en Majito. Como el sistema no tiene un estado de reparto, esta condición la verifica Administración antes de anular.
 
## 4. Validaciones generales
 
- Cliente, producto y cantidad son obligatorios para crear un pedido.
- Solo se pueden pedir productos activos.
- La cantidad respeta la unidad del producto: hasta 2 decimales en m² y solo enteros en piezas (sección 6.2).
- Un pedido no puede volver a facturarse si ya está "Facturado", "Anulado" o "Rechazado".
- Todo cambio de estado queda registrado con quién lo hizo y cuándo (trazabilidad).
 
## 5. Matriz de permisos por rol
 
| Acción | Vendedor | Depósito | Administración |
|---|---|---|---|
| Crear pedido (estado Creado) | ✔ | — | ✔ |
| Editar cliente, producto o cantidad | ✔ solo en Creado | — | ✔ hasta Listo para facturar |
| Pasar Creado → En Revisión | — | — | ✔ |
| Pasar En Revisión → En preparación | — | ✔ | ✔ |
| Pasar En preparación → Listo para facturar | — | ✔ | — (exclusivo de Depósito) |
| Pasar Listo para facturar → Facturado | — | — | ✔ |
| Pasar Facturado → Entregado | — | ✔ | ✔ |
| Pasar Entregado → Cerrado | — | — | ✔ |
| Agregar comentarios de avance | — | ✔ | ✔ |
| Rechazar pedido (hasta Listo para facturar inclusive, con motivo) | — | ✔ | ✔ |
| Crear ticket de reemplazo de un pedido Rechazado | ✔ | — | ✔ |
| Anular pedido (hasta Facturado inclusive, o Rechazado sin reemplazos, con motivo) | — | — | ✔ |
| Consultar catálogo y stock | ✔ | ✔ | ✔ |
| Ver precio de venta | ✔ | — | ✔ |
| Ver precio de costo (paneles de inventario y catálogo) | — | — | ✔ |
| Importar catálogo y stock inicial desde Tango | — | — | ✔ |
| Ver movimientos de stock | — | — | ✔ |
| Ajuste manual de stock (ingreso o baja) | — | — | ✔ |
| Activar o inactivar productos | — | — | ✔ |
| Alta, inactivación y reactivación de usuarios | — | — | ✔ |
| Cargar o editar precios | — | — | ✔ |
| Dar de alta, activar o inactivar productos | — | — | ✔ |.
 
Notas:
- Administración puede realizar las acciones de los otros roles, ya que opera el día a día como cualquier rol, con una excepción: el paso de En preparación a Listo para facturar es exclusivo de Depósito, porque confirma que el pedido está físicamente armado. La anulación es exclusiva de Administración.
- Depósito nunca modifica cliente, producto ni cantidad.
- Un pedido ya facturado todavía puede anularse (hasta ese estado inclusive), con las condiciones de la sección 3.2. Una vez entregado o cerrado, ya no se anula ni se rechaza: a partir de ahí, cualquier problema se maneja vía Manejo de Devoluciones (extensión a futuro).
- Un pedido Rechazado puede dar origen a uno o más tickets de reemplazo (por ejemplo, si se desglosa el pedido). Si no se acuerda ningún reemplazo con el cliente, el pedido Rechazado puede anularse; si ya tiene reemplazos, no.
 
## 6. Stock y precios
 
- Majito es la única fuente de verdad del stock una vez migrado desde Tango.
- A partir de la migración, el módulo de stock de Tango deja de utilizarse: las facturas se emiten en Tango sin mover su inventario, y todos los movimientos de stock se registran en Majito.
- El stock se descuenta automáticamente al pasar un pedido a Facturado.
- Los estados anteriores a Facturado no modifican el stock ni reservan unidades. El stock que se consulta al cargar o revisar un pedido es informativo: si la cantidad pedida lo supera, el sistema avisa, pero permite el pedido. Si al facturar no alcanza el stock de algún ítem, el sistema no factura ninguno y Administración resuelve el pedido (por ejemplo, rechazándolo por falta de stock y creando tickets de reemplazo por lo que sí se puede cumplir).
- Al anular un pedido Facturado, el stock se reintegra automáticamente en Majito y queda registrado como movimiento de tipo `reintegro_anulacion`. Majito no anula la factura ni emite la nota de crédito: eso lo hace Administración por separado en Tango (ver sección 3.2).
- El precio de venta lo ven Vendedor y Administración; Depósito no ve precios. El precio de costo es opcional y solo lo ve Administración, en los paneles de inventario y catálogo, junto con el margen y el valor del inventario al costo.
- Anular o rechazar un pedido que todavía no fue facturado no modifica el stock.
- El pedido no guarda precios por ítem: el precio de referencia es siempre el de catálogo, y solo Administración puede modificarlo.
- Los descuentos y las modificaciones de precio por operación se aplican en el módulo de facturación, que está fuera del alcance de Majito.
- Un producto inactivo no se puede incluir en pedidos nuevos, pero conserva su stock, sus movimientos y su historial. Administración puede reactivarlo.
 
### 6.1 Efecto de cada transición sobre el stock
 
| Transición | Efecto sobre el stock |
|---|---|
| Creado → En Revisión → En preparación → Listo para facturar | Ninguno. El stock consultado es informativo; no hay reserva. |
| Listo para facturar → Facturado | Descuento automático ítem por ítem (`descuento_facturacion`). Si algún ítem no alcanza, no se factura nada y se informa el producto. |
| Facturado → Entregado → Cerrado | Ninguno. |
| Rechazar (hasta Listo para facturar) | Ninguno. |
| Anular antes de Facturado | Ninguno. |
| Anular un pedido Facturado | Reintegro automático (`reintegro_anulacion`). |
| Importación desde Tango | Carga inicial (`migracion_inicial`), una sola vez por producto. |
| Ingreso de mercadería | Ajuste manual positivo (`ajuste_manual`), con comprobante y motivo obligatorios. |
| Baja (rotura, pérdida, recuento) | Ajuste manual negativo (`ajuste_manual`), con motivo obligatorio; no puede dejar el stock negativo. |
 
### 6.2 Unidades de medida
 
- Cada producto tiene una unidad, tomada de Tango: metros cuadrados (m²) o piezas.
- En los productos en m², las cantidades admiten hasta 2 decimales (por ejemplo, 1,22 m²). En los productos en piezas, solo enteros.
- La regla vale para pedidos, reemplazos, cargas iniciales y ajustes manuales.
- El stock se redondea a 2 decimales en cada operación, para evitar errores de precisión al sumar y restar decimales.
- Cada ítem de un pedido guarda la unidad del producto al momento de crearlo, igual que su nombre y su código.
 
### 6.3 Importación desde Tango
 
- La planilla se exporta de Tango en Excel y debe tener las columnas COD_ART (código), DES_ART (descripción), UNIDAD (M2 o PZ) y EN_STOCK. PRECIO y COSTO son opcionales.
- La planilla debe corresponder a un único depósito.
- Antes de guardar, el sistema simula la importación e informa cada fila: producto nuevo, producto existente o error, con su motivo.
- El código de Tango es la clave: los productos nuevos se crean y los existentes actualizan su nombre, su unidad y sus precios.
- El stock inicial se carga una sola vez por producto. Si la planilla se importa de nuevo, el stock no se suma ni se reemplaza: después de la migración, el stock solo cambia por facturaciones, anulaciones y ajustes manuales.
- Las filas con error no se importan; se pueden corregir en la planilla y volver a importar.
 
### 6.4 Ajustes manuales y comprobantes
 
- Los ajustes manuales los registra solo Administración, siempre con motivo.
- Todo ingreso de mercadería debe tener comprobante (factura o remito de compra): es un requisito contable, y el sistema no registra un ingreso sin él.
- Las bajas no requieren comprobante, aunque se puede registrar si existe (por ejemplo, un acta de rotura).
- Los movimientos de stock no se modifican ni se eliminan: un error se corrige con un nuevo ajuste.
 
# Majito – Requerimientos Funcionales y No Funcionales
**Trabajo Final Integrador – Entrega Final**
 
## 0. Cambios en esta revisión
 
A partir de la revisión del tutor de la cátedra se incorporaron 4 ajustes: se detallan las transiciones válidas del ticket (antes RF-05), se agrega un requerimiento de auditoría de movimientos de stock, se agrega un requerimiento de inactivación de usuarios, y se reformula RNF-08 en términos de objetivo en vez de solución técnica. Como esto sumó 2 RF nuevos, se renumeró toda la lista para mantenerla correlativa:
 
| RF anterior | RF actual |
|---|---|
| RF-01 a RF-03 | sin cambios |
| — | RF-04 (nuevo: inactivación de usuarios) |
| RF-04 a RF-09 | RF-05 a RF-10 |
| RF-10 a RF-12 | RF-11 a RF-13 |
| — | RF-14 (nuevo: auditoría de movimientos de stock) |
 
Revisiones posteriores, todas sin renumerar:
 
- Se precisaron RF-07 y RF-08 (alcance de anulación y rechazo, reemplazos múltiples) y RF-14 (nuevo tipo de movimiento `reintegro_anulacion`). En RF-07 se aclaró que la anulación de un ticket facturado no anula la factura, cuya nota de crédito se emite por separado en Tango. Se agregó RF-15 (descuento de stock al facturar).
- 30/10/2026: se agregaron RF-16 (edición de tickets), RF-17 (comentarios de avance) y RF-18 (precios de catálogo) para cubrir los casos de uso CU-03, CU-10 y CU-18.
- Se amplió RF-18 (precio de costo) y se agregaron RF-19 y RNF-09 (paneles de inventario y catálogo con costo, visibles solo para administración).
- 03/12/2026: se agregó RNF-10 (rendimiento del listado de pedidos y del catálogo).
- 10/12/2026: se precisaron los roles de RF-05, RF-06 y RF-08 (el paso a "listo_para_facturar" es exclusivo de Depósito) y RF-04 pasó a incluir el alta de usuarios.
- 15/12/2026: a partir de la exportación real de stock de Tango, se agregó RF-20 (unidades de medida: metros cuadrados y piezas) y se ampliaron RF-11 (aviso cuando un pedido supera el stock), RF-12 (importación masiva desde planilla, con simulación), RF-13 (ajustes manuales), RF-14 (comprobante obligatorio en los ingresos e historial consultable) y RF-18 (activación e inactivación de productos).
- 15/12/2026: se agregó RF-21 (panel de resumen para Administración).
- 22/12/2026: RF-18 incluye el alta individual de productos.
 
## 1. Requerimientos funcionales
 
### Autenticación y usuarios
- **RF-01:** El sistema debe permitir el login de usuarios mediante email y contraseña.
- **RF-02:** El sistema debe reconocer 3 roles (vendedor, administración, depósito), cada uno con permisos y vistas diferenciadas.
- **RF-03:** Las contraseñas deben almacenarse hasheadas, nunca en texto plano ni expuestas por la API.
- **RF-04:** El sistema debe permitir a administración dar de alta usuarios (nombre, email, contraseña y rol) e inactivarlos (campo `activo = false`) en lugar de eliminarlos, impidiendo su login pero preservando el historial de acciones que ya hayan registrado.
 
### Gestión de pedidos (tickets)
- **RF-05:** El sistema debe permitir crear un ticket con cliente, uno o más ítems (producto y cantidad) y notas opcionales. Pueden crearlo Vendedor y Administración.
- **RF-06:** El sistema debe permitir hacer avanzar un ticket únicamente por las siguientes transiciones, respetando qué rol puede disparar cada una:
  - creado → en_revision (Administración)
  - en_revision → en_preparacion (Depósito o Administración)
  - en_preparacion → listo_para_facturar (solo Depósito, porque confirma que el pedido está armado)
  - listo_para_facturar → facturado (Administración)
  - facturado → entregado (Depósito o Administración)
  - entregado → cerrado (Administración)
 
  Las transiciones hacia "anulado" (RF-07) y "rechazado" (RF-08) no forman parte de este flujo lineal y se rigen por las condiciones propias de cada una.
- **RF-07:** El sistema debe permitir anular un ticket desde el estado "creado" hasta "facturado" inclusive, o un ticket "rechazado" que no tenga tickets de reemplazo, con motivo obligatorio. La anulación es exclusiva del rol Administración. Si el ticket anulado estaba "facturado", el sistema debe reintegrar automáticamente el stock descontado. El sistema anula el ticket pero no la factura: la nota de crédito la emite Administración por separado en Tango. Administración debe anular el ticket recién cuando la mercadería haya vuelto al depósito, ya que el reintegro de stock es automático; el sistema no controla este punto.
- **RF-08:** El sistema debe permitir rechazar un ticket desde el estado "creado" hasta "listo_para_facturar" inclusive (por falta de stock o diferencia detectada en depósito), con motivo obligatorio. El rechazo lo realizan Depósito o Administración. Un ticket rechazado puede tener uno o más tickets de reemplazo (por ejemplo, cuando el pedido se desglosa), creados por Vendedor o Administración y vinculados al original en ambos sentidos.
- **RF-09:** El sistema debe registrar un historial de cada cambio de estado, indicando quién lo hizo y cuándo.
- **RF-10:** El sistema no debe permitir facturar un ticket que no llegó al estado "listo para facturar".
- **RF-16:** El sistema debe permitir modificar el cliente, los ítems, las cantidades y las notas de un ticket: el vendedor, solo mientras el ticket esté en "creado"; administración, hasta "listo_para_facturar" inclusive. Superado ese estado, el sistema debe impedir la edición; la corrección se realiza anulando el ticket (RF-07) y creando uno nuevo. El rol depósito no puede modificar cliente, producto ni cantidad.
- **RF-17:** El sistema debe permitir a depósito y a administración agregar comentarios de avance a un ticket en curso, sin modificar su estado. Cada comentario debe quedar asociado al ticket con su autor y su fecha.
 
### Catálogo
- **RF-18:** El sistema debe permitir a administración cargar y modificar el precio de venta y el precio de costo (opcional) de un producto, y a ningún otro rol. También debe permitirle dar de alta productos con su código de Tango, que no puede repetirse; un producto nuevo nace con stock 0. También debe permitirle activar o inactivar un producto: un producto inactivo no puede incluirse en pedidos nuevos, pero conserva su stock y su historial. El precio final de cada operación (con descuentos o promociones) lo define la facturación, fuera de Majito.
- **RF-19:** El sistema debe ofrecer a administración dos paneles de consulta de productos: uno de inventario, con el stock y el precio de costo de cada producto, y uno de catálogo, con el precio de venta junto al precio de costo, para que conozca el piso de precio al facturar u ofrecer un descuento. Si un producto no tiene precio cargado, el panel debe indicarlo.
 
### Stock
- **RF-11:** El sistema debe permitir consultar el stock disponible de un producto al momento de crear o revisar un ticket. Si la cantidad pedida supera el stock disponible, el sistema debe avisarlo sin impedir el pedido, ya que el stock se controla al facturar (RF-15).
- **RF-12:** El sistema debe cargar el stock inicial mediante la importación de una planilla Excel exportada de Tango Gestión (código, descripción, unidad y stock; precio de venta y de costo opcionales). Antes de guardar, el sistema debe simular la importación e informar, fila por fila, qué productos crea, cuáles actualiza y cuáles tienen errores. La importación puede repetirse: usa el código como clave, actualiza los datos de los productos existentes y carga el stock inicial una sola vez por producto.
- **RF-13:** A partir de la migración, el stock debe gestionarse exclusivamente desde Majito. Las correcciones (ingresos de mercadería, roturas, diferencias de recuento) se registran como ajustes manuales de administración, con motivo.
- **RF-14:** El sistema debe registrar cada movimiento de stock (producto, cantidad, tipo de movimiento — `migracion_inicial`, `descuento_facturacion`, `reintegro_anulacion` o `ajuste_manual` —, usuario que lo generó, ticket asociado cuando corresponda, comprobante, motivo y fecha), de forma que sea posible reconstruir la trazabilidad del stock de un producto. Todo ingreso de mercadería debe registrar el número de comprobante (factura o remito de compra). Administración debe poder consultar el historial completo, filtrado por producto, tipo y rango de fechas.
- **RF-15:** Al pasar un ticket a "facturado", el sistema debe descontar el stock de cada ítem y registrar un movimiento `descuento_facturacion` por cada uno. Si el stock de algún ítem no alcanza, el sistema no debe facturar el ticket ni descontar ninguno, y debe informar qué producto no tiene stock suficiente. Los estados previos a "facturado" no modifican el stock (no hay reserva).
- **RF-20:** El sistema debe registrar la unidad de medida de cada producto, tomada de Tango: metros cuadrados (m²) o piezas. Las cantidades de pedidos, cargas iniciales y ajustes admiten hasta 2 decimales en los productos en m² y solo números enteros en los productos en piezas, y el stock se redondea a 2 decimales en cada operación.
- **RF-21:** El sistema debe ofrecer a Administración, como pantalla de inicio, un panel de resumen con los pedidos que esperan una acción suya (por revisar, listos para facturar, entregados sin cerrar y rechazados sin reemplazo), los pedidos en curso sin cambios hace más de 3 días, la situación del stock (sin stock, stock bajo, sin precio y valor al costo), la cantidad de pedidos facturados en el mes y los últimos movimientos de stock. Cada indicador debe llevar a la pantalla donde se resuelve.
 
 
## 2. Requerimientos no funcionales
 
### Usabilidad
- **RNF-01:** La interfaz debe ser una aplicación web responsiva, utilizable desde PC (administración), tablet (vendedor viajante) y tablet/celular (depósito), sin necesidad de instalación.
- **RNF-02:** Las pantallas de depósito y vendedor deben priorizar controles simples y legibles, dado su uso en movimiento o fuera de oficina.
 
### Seguridad
- **RNF-03:** El acceso a cada funcionalidad debe estar restringido según el rol del usuario autenticado.
- **RNF-04:** Las contraseñas deben protegerse con hash (bcrypt) y las comunicaciones con el backend deben viajar sobre HTTPS en producción.
- **RNF-09:** El precio de costo de los productos solo debe ser accesible para administración: el sistema no debe incluirlo en las respuestas ni en las pantallas destinadas a vendedor y depósito.
 
### Disponibilidad y despliegue
- **RNF-05:** El sistema debe estar desplegado en servicios en la nube (frontend en Vercel, backend en Render, base de datos en MongoDB Atlas), cumpliendo el requisito de la cátedra de tener al menos un componente accesible online.
 
### Mantenibilidad
- **RNF-06:** El código debe organizarse en módulos independientes (usuarios, tickets, productos), cada uno con su propio esquema, servicio y controlador, para facilitar el mantenimiento y la incorporación de funcionalidades futuras (por ejemplo, manejo de devoluciones o reportes).
- **RNF-07:** Todo el desarrollo debe versionarse en un repositorio único de GitHub, con ramas por funcionalidad y Pull Requests como mecanismo de integración a la rama principal.
 
### Integridad de datos
- **RNF-08:** El sistema debe garantizar la consistencia del stock ante operaciones concurrentes (por ejemplo, dos tickets afectando el mismo producto al mismo tiempo). El stock de un producto nunca puede quedar negativo y, si dos tickets compiten por la última unidad disponible, solo uno puede facturarse. Criterio de aceptación: con stock = 1 y dos tickets en "listo_para_facturar" que requieren esa unidad, al facturarlos en simultáneo exactamente uno pasa a "facturado", el otro es rechazado por stock insuficiente y el stock final es 0 (verificado en la prueba del 27/10/2026). La solución técnica (descuento mediante una operación atómica condicionada a que el stock alcance, con reversión de los descuentos ya aplicados si la facturación falla) se detalla en el diseño técnico del sistema.
 
### Rendimiento
- **RNF-10:** Con 5 usuarios simultáneos y el backend ya activo, el listado de pedidos y el catálogo deben responder en menos de 2 segundos en el 95 % de las solicitudes.
 
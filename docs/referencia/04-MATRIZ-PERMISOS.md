# 04 — Matriz de permisos (la misma para la web y Android)

> **AVISO (2026-11-25):** el plan de trabajo vigente es **`PLAN-MVP.md`** (versión simplificada: una app web PWA, Supabase, TypeScript, sin offline ni push). Este documento queda como **referencia** de reglas, KPIs y pantallas; no hay que cumplirlo completo.

**Paquete `granja-erp` · Revisión 4 · 2026-11-25** · Enfoque: **proyecto nuevo desde cero** (documento 16) · Estado: **propuesta para aprobación** · Referencia de reglas: `granja-pollos-web` `main` = `0765e96`.

Copia **exactamente** los permisos actuales: CONTRATO, `servicio.py` (5 barreras), F2, v5, v9, v10 y
`64ebf3e`. No se agrega ni se quita ningún permiso.

**Dónde se aplica cada permiso:**
- **B** = base de datos: RLS, más RPC con `exigir_usuario_activo()` / `exigir_rol()` / autor. **Es la que manda.**
- **U** = interfaz: oculta o deshabilita. Es solo comodidad, nunca seguridad.

**Sujetos:**
- **ADM** = administrador activo;
- **OPE** = operario activo;
- **DES** = cualquier cuenta desactivada;
- **ANO** = sin sesión (clave anónima).

**Leyenda:** C crear · V ver · E editar · B borrar · X otras acciones · "propias" = `created_by = auth.uid()` · — = sin acceso.

| Recurso / acción | ADM | OPE | DES | ANO | Dónde |
|---|---|---|---|---|---|
| Iniciar sesión | Sí | Sí | **No** (se cierra) | — | Auth + B |
| Perfil propio: ver, cambiar nombre y contraseña | V E | V E | — | — | B + Edge |
| Usuarios: crear, editar el rol, desactivar, reactivar, restablecer | Sí | — | — | — | Edge (verifica ADM) |
| Lotes: crear | C | C | — | — | B |
| Lotes: ver | V | V (sin dinero: `v_lotes_op`) | — | — | B |
| Lotes: editar datos (solo si están activos) | E | E (propios) | — | — | B |
| Lotes: totales (aves vivas, vendidas, lb) | Los calcula la base (nadie los escribe) | ← igual | — | — | B (v9) |
| Lotes: cerrar, reabrir, cambiar la fecha de cierre | X | — | — | — | B |
| Lotes: borrar | B (solo si está activo y sin registros dependientes) | B (propios y activos) | — | — | B (v9: nadie borra un cerrado) |
| Registro diario | C V E B | C V; E B propias | — | — | B |
| Bajas | C V E B | C V; E B propias | — | — | B |
| Control de peso / pesaje pre-venta | C V E B | C V; E B propias | — | — | B |
| Alimento: entregas a lote | C V E B (con costo) | C V (sin costo); E B propias | — | — | B (`v_mov_alimento_op`) |
| Alimento: compras y ajustes de bodega | C V E B | V del stock en lb (sin costo) | — | — | B |
| Sanidad | C V E B y anular | C V (sin costo); E propias | — | — | B (`v_sanidad_op`) |
| Ventas: crear (Progreso o Encargo) | C | C | — | — | B |
| Ventas: autorizar, anular, cambiar el estado o el precio | X | — | — | — | B |
| Ventas: entregar | X | Solo **propias**; nunca una Anulada | — | — | B (F2-2) |
| Ventas: borrar | Si no está autorizada | Solo **propias** en Progreso o Encargo | — | — | B (F2-2) |
| Ventas: ver montos, merma y rendimiento | V | — | — | — | B (vista) |
| Ventas de un lote cerrado: modificar | — | — | — | — | B (v9) |
| Cobros / pagos: registrar abonos, marcar pagada o pendiente, borrar pagos (también en un lote cerrado) | C V E B | — | — | — | B |
| Pago **automático** de una venta nueva en efectivo o transferencia (se crea junto con la venta) | C | **C**, solo el pago de **su venta nueva** del mismo plan (`servicio.verificar_operario`, líneas 300-306) | — | — | B (dentro de `rpc_venta`) |
| Al borrar su venta en Progreso, borrar **todos** sus pagos (ni uno más ni uno menos) | B | B (propias) | — | — | B (`verificar_permiso` 278-287) |
| Gastos, categorías de gasto | C V E B | — | — | — | B |
| Ingresos extra | C V E B | — | — | — | B |
| Capital, Kárdex | C V E B | — | — | — | B |
| `lotes_cerrados` (foto del cierre) | V (la escribe solo la RPC de cierre) | — | — | — | B |
| Conversión semanal | C V E B | C V; E B propias | — | — | B (v5 + v10) |
| KPIs productivos (1–8 y 18), seguimiento | V | V | — | — | B |
| KPIs de dinero (9–17), score, desglose de costos, pérdida por mortalidad, balance | V | — | — | — | B |
| Reportes | Todos | Solo sin dinero | — | — | B + U |
| Copia de seguridad | X | — | — | — | Edge |
| Parámetros | V E | V (los necesarios para los cálculos de pantalla) | — | — | B |
| Curva de referencia | V E | V | — | — | B |
| Mensajes: enviar como uno mismo | C | C | — | — | B (v4 + v10) |
| Mensajes: marcar leído, guardado o borrado (recibidos) | X (y moderar) | X (los suyos) | — | — | B (v4 + v10) |
| Avisos: preferencias propias | E | E | — | — | B (v10) |
| Notificaciones push | Recibe las de admin y las generales | Recibe las generales (sin dinero) | No recibe | — | Edge + B |
| Registros (pantalla de corrección) | V B (todas, con recálculos) | V B (propias) | — | — | B |
| Auditoría | V | — | — | — | B (inmutable; nadie E ni B) |
| Funciones internas (recálculo, fórmulas) | Vía RPC | Vía RPC | — | **Nunca** | B (`revoke`) |
| Escritura directa en las tablas de negocio con el token | — | — | — | — | B (`revoke`; solo RPC) |

**Pruebas obligatorias** (pgTAP, en el documento 06):
- cada celda de esta tabla se prueba con los 4 sujetos;
- se verifican el resultado esperado y que **los datos no cambiaron** cuando se rechaza;
- el rechazo cuenta como acierto aunque sea "0 filas" por RLS.

---

## Validación (añadido en la revisión 2)
Contrastada con `datos/servicio.py` (`SOLO_ADMIN`, `verificar_permiso`, `verificar_operario`, `verificar_ventas` y
`verificar_lote_cerrado`), `datos/auth.py`, `paginas/usuarios.py` y las políticas RLS del inventario (documento 14).

| Hallazgo | Corrección |
|---|---|
| La versión 1 decía que el operario **no** toca `pagos_venta`. En realidad, al guardar **su venta nueva** en efectivo o transferencia, se crea el pago en el mismo plan, y al borrar su venta en Progreso se borran sus pagos | Se agregan dos filas que lo reflejan. `rpc_venta` y `rpc_borrar_venta` deben reproducirlo exactamente |
| `SOLO_ADMIN` = gastos, capital, parámetros, curva, pagos, ingresos (escritura) | Coincide con la matriz (parámetros y curva: el operario solo lee) |
| Borrar un usuario | No existe: se desactiva (11 §5) |
| Mensajes: el admin puede borrar mensajes (`mensajes_admin_borrar`, v4) | Coincide ("moderar") |

**Pendiente de comprobar en la Fase 1.2** (con las consultas de solo lectura del 05 §8):
- que las políticas **reales** de producción coinciden con las de los SQL;
- si hay diferencias, se documentan antes de construir las RPC.

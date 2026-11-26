# 05 — Plan de datos, respaldo y recuperación (proyecto nuevo)

> **AVISO (2026-11-25):** el plan de trabajo vigente es **`PLAN-MVP.md`** (versión simplificada: una app web PWA, Supabase, TypeScript, sin offline ni push). Este documento queda como **referencia** de reglas, KPIs y pantallas; no hay que cumplirlo completo.

**Paquete `granja-erp` · Revisión 4 · 2026-11-25** · Enfoque: **proyecto nuevo desde cero** (documento 16) · Estado: **propuesta para aprobación** · Referencia de reglas: `granja-pollos-web` `main` = `0765e96`.

- **Enfoque:** proyecto nuevo desde cero (documento 16). **No es una migración del sistema.**
- **Nota:** el archivo conserva su nombre para no romper las referencias, pero ya no describe una migración.

## 1. Principio
- El sistema nuevo tiene **su propia base**: `granja-erp-dev` y `granja-erp-prod`.
- **Las bases actuales no se modifican** (`granja-pruebas` y `granja-pollos`).
- El historial del sistema actual **se conserva donde está**: Streamlit sigue disponible para consulta.
- Llevar datos históricos al sistema nuevo es **opcional (D1)** y, si se aprueba, es una **carga única** (§5).

## 2. Consultas de solo lectura sobre el sistema actual (las ejecuta Alexis)
Sirven para **diseñar y verificar** el sistema nuevo, no para migrar:

| Consulta | Para qué | Ya existe |
|---|---|---|
| Movimientos de alimento del mismo día y tipo | Medir el efecto del desempate de costos (**CB-10**) | Nueva |
| Conteo por tabla | Saber el volumen real (para las pruebas de rendimiento) | Nueva |
| `consulta_pre_publicacion.sql`, `consulta_entregas_sin_compra.sql`, `consulta_facturas_repetidas.sql` | Conocer los casos reales que el sistema nuevo debe manejar | Sí |

Ninguna escribe. Los resultados se guardan en la bóveda, sin datos personales.

## 3. Base nueva: cómo se crea y se mantiene
1. **Esquema desde cero:**
   - migraciones `0001`, `0002`… en el repositorio nuevo, con la Supabase CLI;
   - el diseño parte del modelo actual (14, Parte A) más las mejoras aprobadas (14, Parte B);
   - las protecciones de v5–v10 se implementan **desde la primera versión**.
2. **Semilla:** los parámetros, la curva de referencia y los catálogos se toman de los valores actuales. Son datos de
   configuración, no historia.
3. **Usuarios:** los crea el admin en el Auth nuevo.
4. **Orden de los ambientes:** cada migración se aplica primero en `granja-erp-dev` y después en `granja-erp-prod`.

## 4. Arranque (ver el 16 §4)
1. Preparación de producción.
2. Saldos iniciales (D21).
3. Piloto con el primer lote nuevo (D20).
4. Uso pleno.
5. Fin del sistema actual cuando sus lotes en curso se cierren.

No hay base compartida ni doble registro del mismo lote.

## 5. Carga única del historial (SOLO si D1 = sí)
1. **Volcado** de la base actual (D18 define dónde se guarda), **restaurado en un proyecto de ensayo aislado**.
2. **Transformación** al esquema nuevo, con un script versionado de un solo uso que se guarda en la bóveda y no en el
   repositorio.
3. **Carga** en `granja-erp-dev` → validación completa (§8) → carga en `granja-erp-prod` **antes** del piloto.
4. **Usuarios:** los `created_by` históricos se asocian a los usuarios nuevos por correo. Las cuentas antiguas sin
   equivalente se asignan a un usuario "Histórico" desactivado.
5. **Lotes cerrados:** se cargan con su foto del cierre. Sus KPIs deben coincidir con la foto (A8).
6. **Datos personales:** la copia de ensayo se borra al terminar (§7).

## 6. Respaldo y recuperación del sistema nuevo
| Capa | Qué | Frecuencia | Dónde | Retención | Quién |
|---|---|---|---|---|---|
| A | Respaldo automático de Supabase (y PITR si el plan lo incluye, D12) | Diario | Supabase | Según el plan (verificar en el panel) | Automático |
| B | Volcado lógico (`supabase db dump`: esquema + datos) | Semanal | GitHub Actions, con la cadena de conexión en los secretos → archivo **cifrado** en un almacenamiento privado (D18) | 12 semanas | Automático |
| C | Volcado previo a cada migración de producción | Antes de cada cambio | Igual que B, más una copia local de Alexis | 30 días | Alexis / CI con aprobación |
| — | Excel descargable (REP-05) | A demanda | El dispositivo del admin | — | Admin (**no** es un respaldo de recuperación) |

**Restauración:**
- **Prueba mensual:** restaurar la capa B en un proyecto de ensayo y verificar conteos y KPIs.
- **Procedimiento en `docs/OPERACION.md`:**
  1. modo mantenimiento (`config_app`, CB-12);
  2. restaurar;
  3. verificar con el §8;
  4. reabrir.
- **Operaciones offline** hechas mientras tanto: esperan en la cola de cada celular y se reenvían con idempotencia.

**El sistema actual** conserva sus propios respaldos, como hasta hoy. Este proyecto no los cambia.

## 7. Datos reales en pruebas
- **Por defecto, no se usan datos de producción en pruebas.** Las pruebas usan la demo, el conjunto de referencia, los casos
  borde y los datos sintéticos.
- **Solo si D1 = sí** (carga del historial):
  - la copia se trabaja en un **proyecto de ensayo aislado**;
  - se **anonimiza** antes de usarla fuera de ese proyecto: clientes, perfiles, mensajes, observaciones y facturas; se
    conservan las cantidades, fechas y montos;
  - se borra al terminar.

## 8. Validaciones de integridad
**De la base nueva:** antes y después de cada migración y en cada restauración:
- conteos y sumas de control;
- aves vivas = fórmula, sin negativos;
- 0 huérfanos (FK);
- 0 facturas repetidas;
- cada lote cerrado tiene su foto;
- KPIs = golden master.

**De la carga del historial (solo si D1 = sí):** origen = destino en conteos, sumas (aves, lb, USD por tabla) y KPIs por
lote. **0 diferencias, o no se carga.**

## 9. Historial de migraciones (que dev y prod no se separen)
- Desde la `0001`, **todas** las migraciones se aplican con la Supabase CLI, que registra el historial en
  `supabase_migrations.schema_migrations`. Primero en dev y después en prod (D13 define quién las ejecuta).
- **Control de deriva:**
  - el CI semanal compara las migraciones del repositorio con el historial de dev y de prod, con una alerta si difieren;
  - **cambios a mano en el panel: prohibidos** (salvo emergencia documentada, que después se convierte en migración).
- Las migraciones aplicadas **nunca se editan**. Las correcciones son migraciones nuevas.
- Como las bases son nuevas, **no hace falta** la "línea base" ni el `migration repair` de las revisiones anteriores.

## 10. Fin del uso del sistema actual (reemplaza al "retiro de escrituras de Streamlit")
**Criterios** (todos obligatorios):
1. El piloto (D20) cumple los requisitos 09 [PUB].
2. Los lotes en curso del sistema actual ya se cerraron en Streamlit.
3. Tu autorización expresa.

**Mecanismo:**
- **No se tocan permisos ni la base actual.**
- Se deja de usar Streamlit para registrar.
- Queda disponible para **consulta histórica** o se archiva (decisión tuya en ese momento).
- Su base y sus respaldos se conservan.

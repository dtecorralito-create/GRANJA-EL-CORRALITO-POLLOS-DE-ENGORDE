# 16 — Enfoque definitivo: proyecto NUEVO desde cero (no es una migración)

> **AVISO (2026-11-25):** el plan de trabajo vigente es **`PLAN-MVP.md`** (versión simplificada: una app web PWA, Supabase, TypeScript, sin offline ni push). Este documento queda como **referencia** de reglas, KPIs y pantallas; no hay que cumplirlo completo.

**Paquete `granja-erp` · Revisión 4 · 2026-11-25** · Enfoque: **proyecto nuevo desde cero** (documento 16) · Estado: **propuesta para aprobación** · Referencia de reglas: `granja-pollos-web` `main` = `0765e96`.

**Este documento manda** sobre cualquier frase de los demás que hable de "migrar", "evolucionar la base actual" o
"convivir sobre la misma base".

## 1. Qué es este proyecto
**Instrucción de Alexis (2026-11-25):** "No es hacer migración; es hacerlo desde cero, todo el proyecto, con las
especificaciones que ya tenemos definidas… es iniciar un proyecto con otro ecosistema de programación."

Por lo tanto:
| Aspecto | Enfoque definitivo |
|---|---|
| Código | **Nuevo**, en el repositorio nuevo `granja-erp` (Next.js + Expo + TypeScript). No se copia ni se adapta código de Python |
| Base de datos | **Nueva:** proyectos de Supabase nuevos (`granja-erp-dev` y `granja-erp-prod`), con **esquema diseñado desde cero** y migraciones propias (`0001`, `0002`…). **No se modifica** ninguna base actual (`granja-pruebas` ni `granja-pollos`) |
| Usuarios | Se crean de nuevo en el Auth nuevo (los crea el admin, con contraseña temporal). No se copian contraseñas |
| Especificación | **Lo ya definido:** `00` (negocio), `03` (153 funcionalidades y 39 pantallas), `04` (permisos), `11`–`13` (seguridad, offline, notificaciones). El sistema nuevo debe cumplirlo **completo** |
| El sistema actual (Streamlit) | **Es la referencia** de cómo deben funcionar las reglas y los cálculos. **No se toca.** Sigue funcionando sobre su propia base hasta que Alexis decida dejar de usarlo |
| Reglas y fórmulas | Se reimplementan desde la especificación y se **verifican** contra el comportamiento del sistema actual (golden master), para que los KPIs y las reglas den lo mismo |
| Datos históricos | **No forman parte del proyecto por defecto.** Si se quieren llevar, es una **decisión aparte (D1)**: una carga única al arrancar, no una migración del sistema |

## 2. Qué se usa del sistema actual (solo como referencia, en solo lectura)
- **Reglas de negocio, fórmulas de los KPIs, validaciones y mensajes:** fuente de la especificación y del golden master.
- **Modelo de datos actual** (14, Parte A): **punto de partida del diseño** del esquema nuevo. Se reproducen las mismas
  entidades y columnas útiles, con mejoras (14, Parte B). No es un esquema que se conserve.
- **Migraciones v5–v10:** se usan como **especificación funcional** de las protecciones (aves vivas, lote cerrado, facturas,
  RLS, usuario activo), que el esquema nuevo debe cumplir **desde la primera migración**.
- **Escenarios de prueba de la auditoría** (tope de aves, concurrencia, JWT, lote cerrado…): se convierten en pruebas del
  proyecto nuevo.
- **Golden master:** se genera **ejecutando la lógica Python actual en una copia local de solo lectura**, fuera del
  repositorio viejo. **No se crea ninguna rama** ni se modifica el repositorio actual.

## 3. Qué cambia en el plan respecto a las revisiones anteriores
| Antes (enfoque de migración) | Ahora (proyecto nuevo) |
|---|---|
| D1: evolucionar la base de producción actual | D1: **¿se cargan o no los datos históricos al arrancar?** (por defecto, no) |
| D2: desarrollar en `granja-pruebas` | D2: **proyecto nuevo `granja-erp-dev`** (recomendado); `granja-pruebas` queda para el sistema actual |
| Migraciones v11+ sobre la base actual; línea base `0001` = v1–v10 | Migraciones propias desde `0001`, diseñadas desde cero |
| Convivencia de Streamlit y las apps nuevas **sobre la misma base**, conciliación diaria, corte y revocación de escrituras de Streamlit (CB-3) | **Arranque por lote** (D20): los lotes **nuevos** se llevan en el sistema nuevo; los lotes en curso **terminan** en Streamlit. No hay base compartida ni doble registro del mismo lote |
| CB-3: retirar al final las escrituras directas | **Desde la primera migración** no hay escritura directa: todo por RPC. Ya no es un cambio tardío |
| Respaldo y anonimización de producción para el ensayo | Solo hace falta **si D1 = cargar el historial**. Para el resto basta con consultas de **solo lectura** que ejecuta Alexis (por ejemplo, medir CB-10) |
| Retiro de Streamlit con revocación de permisos | Streamlit se **deja de usar** cuando terminen sus lotes en curso y Alexis lo decida; queda como **consulta histórica** (o se archiva) |

## 4. Arranque en producción (reemplaza a la antigua "Etapa 6")
1. **Preparar `granja-erp-prod`:**
   - aplicar las migraciones del proyecto;
   - cargar los parámetros y la curva de referencia (los valores actuales, como semilla);
   - crear los usuarios.
2. **Saldos iniciales de dinero:** el Kárdex y el capital del sistema nuevo empiezan con un **saldo inicial** que registra
   el admin (por ejemplo, la caja al día del arranque). **Decisión D21.**
3. **Piloto:**
   - el **primer lote nuevo** se lleva **solo** en el sistema nuevo, en la web y en Android, en beta interna;
   - los lotes en curso siguen en Streamlit hasta cerrarse.
4. **Uso pleno:** cuando el piloto cumpla los criterios (09 [PUB]), todos los lotes nuevos van al sistema nuevo.
5. **Fin del sistema actual:** cuando sus últimos lotes se cierren, Streamlit queda solo para consultar el historial, o se
   archiva, según decidas.

**Si D1 = cargar el historial:** antes del paso 3 se hace una **carga única**:
- desde una copia de la base actual;
- con validación de conteos y KPIs;
- con los datos personales protegidos.

Es una tarea de datos, no una migración del sistema. El procedimiento está en el 05 §5.

## 5. Decisiones nuevas o redefinidas (ver el 08)
- **D1 (redefinida):** cargar o no los datos históricos.
- **D2 (redefinida):** entorno de desarrollo nuevo.
- **D20 (nueva):** arranque por lote.
- **D21 (nueva):** saldos iniciales.
- **CB-3 (reformulada):** sin escrituras directas desde el inicio.

Ninguna está aprobada.

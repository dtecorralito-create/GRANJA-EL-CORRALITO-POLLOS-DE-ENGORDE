# 09 — Requisitos previos para iniciar el desarrollo

> **AVISO (2026-11-25):** el plan de trabajo vigente es **`PLAN-MVP.md`** (versión simplificada: una app web PWA, Supabase, TypeScript, sin offline ni push). Este documento queda como **referencia** de reglas, KPIs y pantallas; no hay que cumplirlo completo.

**Paquete `granja-erp` · Revisión 4 · 2026-11-25** · Enfoque: **proyecto nuevo desde cero** (documento 16) · Estado: **propuesta para aprobación** · Referencia de reglas: `granja-pollos-web` `main` = `0765e96`.

- **Enfoque:** proyecto nuevo desde cero (documento 16).
- Ningún requisito está cumplido, salvo los marcados ✅.

**Clasificación:**
- **[P]** obligatorio antes de programar: crear el repositorio y el entorno de desarrollo **nuevo**. No necesita
  producción.
- **[M]** antes de desarrollar el módulo o la fase indicada.
- **[PR]** antes de **poner en marcha la producción nueva** (`granja-erp-prod`) o usar datos del sistema actual.
- **[PUB]** antes de publicar y dejar de usar el sistema actual.

## [P] Obligatorio antes de programar (Fase 1.1)
| # | Requisito | Estado |
|---|---|---|
| P-01 | Alexis revisa y aprueba los documentos 00–16 (revisión 4) | ⬜ |
| P-02 | Decisiones **D2** (entorno de desarrollo nuevo `granja-erp-dev`) y **D5** (repositorio nuevo `granja-erp`) | ⬜ |
| P-03 | Matriz 03 validada por Alexis, revisándola con la app actual abierta: "no falta nada de lo que uso" | ⬜ |
| P-04 | Matriz 04 validada por Alexis (sobre todo lo que hace el operario, incluido el pago automático) | ⬜ |
| P-05 | Repositorio nuevo privado en GitHub y proyecto Supabase `granja-erp-dev` creados (los crea Alexis o lo autoriza). **Los secretos no se comparten en el chat** | ⬜ |
| P-06 | Golden master: autorizar que se ejecute la lógica Python actual **desde una copia local de solo lectura** (sin crear ramas ni modificar el repositorio actual) | ⬜ |
| P-07 | Regla de trabajo: Codex programa por fases pequeñas, Claude revisa el diff y prueba, y Alexis aprueba cada fase | ✅ (manual de estrategia) |
| P-08 | **Congelar las funcionalidades nuevas en Streamlit** mientras se construye el sistema nuevo (solo arreglos urgentes, y cada uno se agrega a la matriz) | ⬜ |
| P-09 | Versión de referencia confirmada: `main` = `0765e96` (verificado el 2026-11-25). Si Streamlit cambia, se repite el barrido | ✅ |

## [M] Obligatorio antes del módulo o la fase indicada
| # | Requisito | Fase |
|---|---|---|
| M-01 | **CB-1** (idempotencia), **CB-3** (sin escritura directa) y **CB-11** (auditoría) decididos | 1.2 Esquema nuevo |
| M-02 | Diseño del esquema nuevo revisado contra el inventario del sistema actual (14, Parte A) para no perder ninguna entidad ni columna útil | 1.2 |
| M-03 | Cuentas de **Vercel** y **Expo/EAS** creadas | 2.1 Auth |
| M-04 | **D16**, **D17 / CB-9**, **CB-7** y **CB-8** decididos | 2.1 Auth |
| M-05 | **D15** (modo demo) decidido | 3.1 Diseño |
| M-06 | **D4**, **D6** (Firebase creado), **CB-5**, **CB-6**, **CB-12** y **CB-14** decididos | 3.2 Infraestructura |
| M-07 | Golden master inicial generado (demo + referencia + casos borde) y revisado | Antes de la 4.1 |
| M-08 | **D19** (pantallas heredadas) decidido | 4.2 Operación diaria |
| M-09 | **CB-2** y **CB-10** decididos. CB-10 se mide con la **consulta de solo lectura** del 05 §2, que ejecuta Alexis en el sistema actual (no hace falta ninguna copia) | 4.3 Alimento |
| M-10 | **D9 / CB-4** (tabla `clientes`) decidido | 4.5 Ventas |
| M-11 | **D3** confirmado y lista de casos borde de los KPIs aprobada | 4.8 KPIs |
| M-12 | **D7** y **CB-13** decididos | 4.11 Avisos |
| M-13 | **D11** (fotos) decidido; si es sí, se agregan filas a la matriz antes | Donde corresponda |

**Nota:** D14 (archivar el plan anterior) no bloquea ninguna fase.

## [PR] Obligatorio antes de poner en marcha la producción nueva (Etapa 6)
| # | Requisito |
|---|---|
| PR-01 | **D1** (cargar o no el historial), **D12**, **D13**, **D18**, **D20** (arranque por lote) y **D21** (saldos iniciales) decididos |
| PR-02 | Etapa 5 completa: matriz 03 al 100 % ✅ en las dos plataformas, matriz 04 probada con 4 sujetos, golden en 0 diferencias, advisors en 0 críticos, rendimiento medido |
| PR-03 | `granja-erp-prod` creado, con las mismas migraciones que dev, 0 deriva (05 §9), semilla cargada y usuarios creados |
| PR-04 | Respaldo de `granja-erp-prod` configurado (05 §6) y **una restauración de prueba con éxito** |
| PR-05 | Procedimiento de recuperación escrito (`docs/OPERACION.md`) y ensayado |
| PR-06 | **Solo si D1 = sí:** script de transformación y anonimización aprobado, carga del historial validada en dev con 0 diferencias (05 §5, §7 y §8), y después en prod |

## [PUB] Obligatorio antes de publicar y dejar de usar el sistema actual
| # | Requisito |
|---|---|
| PUB-01 | Piloto (Fase 6.2) de 14 días como mínimo, con el primer lote nuevo llevado **solo** en el sistema nuevo |
| PUB-02 | Revisión de seguridad final (ASVS y MASVS) sin hallazgos altos abiertos |
| PUB-03 | Checklist de accesibilidad completa en las dos plataformas, incluida una prueba con el operario real |
| PUB-04 | Beta interna (web + APK por enlace) **durante el piloto**, sin errores críticos en Sentry |
| PUB-05 | Keystore de Android respaldado en el gestor de contraseñas |
| PUB-06 | **D8** y **D10** decididos |
| PUB-07 | Usuarios capacitados (guía corta por rol, que incluye "cada lote se registra en un solo sistema") |
| PUB-08 | Tu aprobación expresa para el uso pleno (Fase 6.3) y, cuando se cierren sus lotes, para dejar de usar Streamlit (05 §10) |

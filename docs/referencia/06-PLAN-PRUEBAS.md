# 06 — Plan de pruebas

> **AVISO (2026-11-25):** el plan de trabajo vigente es **`PLAN-MVP.md`** (versión simplificada: una app web PWA, Supabase, TypeScript, sin offline ni push). Este documento queda como **referencia** de reglas, KPIs y pantallas; no hay que cumplirlo completo.

**Paquete `granja-erp` · Revisión 4 · 2026-11-25** · Enfoque: **proyecto nuevo desde cero** (documento 16) · Estado: **propuesta para aprobación** · Referencia de reglas: `granja-pollos-web` `main` = `0765e96`.

Cada fase se acepta solo con sus pruebas en verde **y ejecutadas de verdad**. Se reporta qué se ejecutó y
qué no.

## 1. Niveles de prueba
| Nivel | Herramienta | Qué cubre | Dónde corre |
|---|---|---|---|
| **Golden master (equivalencia)** | Script Python (repositorio viejo) que genera JSON + Vitest/pgTAP que comparan | KPIs, score, mérito, veredicto, costos de alimento, aves vivas, merma, repartos, avisos, seguimiento y pérdidas: **salida idéntica** a la app actual | CI + manual con una copia de prod |
| **Base de datos** | pgTAP (Supabase CLI local) | Cada RPC: reglas, permisos (matriz 04 × 4 sujetos), idempotencia, transacción, auditoría | CI en cada PR |
| **Unitarias** | Vitest (`packages/dominio`) | Formatos, unidades, esquemas zod, textos, cliente RPC | CI |
| **Componentes** | Testing Library + axe (web) / jest-native (móvil) | Accesibilidad y estados de error de cada componente | CI |
| **E2E web** | Playwright | Recorridos por rol (admin, operario, desactivado) | CI (contra dev) |
| **E2E Android** | Maestro (emulador y celular real) | Mismos recorridos, más **modo avión** y push | Manual por fase + CI nocturna |
| **Concurrencia** | Script de carga (escenarios de `pruebas_vivas_r1/r2.py`) | 20 y 40 usuarios web y Android simultáneos | Por fase con inventario o dinero |
| **Seguridad** | Revisión de Codex + scripts JWT + escáner de secretos | Escritura directa, APK manipulada, sesión robada, advisors | Fase 5.2 y cada fase SQL |
| **Rendimiento** | Lighthouse (web) + medición en un celular de gama baja | Tiempos de carga y guardado, tamaño de la APK | Fase 5.3 |

## 2. Casos obligatorios (heredados de la auditoría; ya demostraron fallos reales)
1. **Tope de aves:** 20 bajas simultáneas sobre 10 aves → exactamente 10 guardadas; **la base** rechaza las otras 10.
2. **Autorizaciones simultáneas:** 4 ventas de 4 aves sobre 10 vivas → 2 autorizadas.
3. **Mezcla:** bajas + autorizaciones simultáneas → total guardado = fórmula, nunca negativo.
4. **Cierre durante bajas:** nunca queda un lote cerrado con aves vivas.
5. **Lote cerrado:**
   - nadie escribe filas operativas (ni el admin, ni con token, ni directo a la base);
   - **los cobros sí**;
   - cambiar solo el costo por recálculo se permite en la base, pero la app lo filtra (A8).
6. **A8:**
   - una compra con fecha pasada no cambia el lote cerrado y sí el abierto;
   - reabrir sin compras → costo 0;
   - los KPIs del cerrado son idénticos hasta reabrir.
7. **Copia superficial:** una compra con fecha pasada **guarda** el nuevo costo de las entregas posteriores (el defecto
   corregido no vuelve).
8. **Facturas:** 40 ventas simultáneas → 40 números distintos.
9. **Ids:** 100 000 ids en 40 hilos → 0 colisiones (R3).
10. **Usuario desactivado:**
    - no inserta, modifica ni borra en conversión, mensajes ni avisos, **ni en ninguna tabla de negocio**;
    - una vez reactivado, sí puede.
11. **Operario:**
    - no entrega ni borra ventas ajenas;
    - no entrega anuladas;
    - **no recibe ninguna columna de dinero** (se verifica la respuesta HTTP, no la pantalla).
12. **Sesión:**
    - un cambio de rol se aplica al momento;
    - un perfil ausente o con rol inválido no entra;
    - una sesión abierta se corta al desactivar.
13. **Venta de 6 y 9 lb** → 15 lb y el total exacto.
14. **Repartos** de gasto y de sanidad → la suma es exactamente el total.

## 3. Casos nuevos (por la arquitectura nueva)
1. **Offline:**
   - 3 bajas en modo avión → se reconecta → se envían **una vez** (se verifica en la base);
   - reintento forzado del mismo `id_operacion` → no se duplica.
2. **Offline con rechazo:** se registran bajas offline; mientras tanto el admin cierra el lote → al sincronizar quedan en
   "Requiere revisión" con el mensaje de la base; no se pierden ni se guardan.
3. **Cola ordenada:** una baja y su corrección offline se aplican en orden.
4. **Push:**
   - con la app cerrada llega el aviso de mortalidad alta;
   - un usuario desactivado no recibe;
   - sin permiso de notificaciones la app sigue funcionando y lo indica.
5. **Paridad web–Android:** el mismo usuario hace la misma operación en las dos y el resultado en la base es idéntico.
6. ~~Convivencia~~ **No aplica** (proyecto nuevo, 16): no hay base compartida con Streamlit.
7. **Versión mínima:** una APK vieja sin las reglas nuevas → se le pide actualizar y no escribe.

## 4. Criterios de aceptación por fase
- Matriz 03: las filas de la fase en ✅ **en las dos plataformas**.
- Matriz 04: las celdas de la fase probadas con los 4 sujetos.
- Golden master: 0 diferencias.
- Advisors de Supabase: 0 críticos.
- Informe de la fase (en la bóveda, no en el repositorio):
  - qué se ejecutó y qué no;
  - resultados con números;
  - commit.

## 5. Checklist de accesibilidad (las dos plataformas)
| Tema | Regla | Prueba |
|---|---|---|
| Tamaño táctil | ≥ 48 dp / 44 px; botones principales de 56 dp | Accessibility Scanner / axe |
| Texto | Respeta el tamaño del sistema hasta el 200 % sin cortes | Ajustes del sistema |
| Contraste | ≥ 4,5:1 en el texto y ≥ 3:1 en los íconos; modo alto contraste para el sol | Verificador de contraste |
| Color | El semáforo siempre lleva ícono + texto ("Bien", "Atención", "Mal") | Simulador de daltonismo |
| Lector de pantalla | Etiquetas en español en todo; gráficas con resumen en texto | TalkBack / NVDA + axe |
| Formularios | Etiqueta visible, error en texto anunciado, teclado numérico, unidad visible | e2e + lector |
| Teclado (web) | Todo se usa con teclado, foco visible, orden lógico | Playwright + revisión manual |
| Confirmaciones | Las acciones irreversibles dicen qué pasará | Revisión de textos |
| Movimiento | Respeta "reducir movimiento" | Ajuste del sistema |
| Sin conexión | Indicador visible y entendible | Modo avión |
| Lenguaje | Simple; cada KPI con "¿Qué significa?" | Lectura con el operario real |

---

## 6. Casos agregados en la revisión 2
| Área | Caso | Documento |
|---|---|---|
| Sesión | El límite absoluto de 8 h cierra la sesión en la web (y en Android según D16); la renovación funciona dentro del límite | 11 §2 |
| Sesión | Cerrar sesión con pendientes: otro usuario no los ve; el dueño los envía al volver | 12 §7 |
| Sesión | La cookie web no es legible por JavaScript (`document.cookie` no la contiene) | 11 §2 |
| Seguridad | La respuesta HTTP del operario no contiene ninguna columna de dinero (todas las vistas y RPC de lectura) | 11 §7 |
| Offline | Todas las del documento 12 §9 | 12 |
| Notificaciones | Todas las del documento 13 §6 | 13 |
| Base nueva | Conteos, sumas de control, aves vivas, FK, facturas, fotos de cierre y KPIs: antes = después de cada migración y restauración (y de la carga del historial, si D1 = sí) | 05 §8 |
| Base nueva | Detección de deriva: un cambio a mano en dev aparece en la alerta del CI | 05 §9 |
| Datos (solo si D1 = sí) | La copia anonimizada no contiene correos, nombres ni teléfonos reales (búsqueda automática de patrones) | 05 §7 |
| Respaldo | Restauración mensual en el proyecto de ensayo, con conteos y KPIs iguales | 05 §6 |
| Paridad | Las 34 pantallas de `paginas/` + las 3 de `app.py` tienen su destino en la web y en Android (las 4 heredadas, según D19) | 03 §PAG |
| Validaciones | Cada uno de los 136 mensajes (82 `assert_` + 54 `raise ErrorNegocio`) tiene un caso que lo provoca y compara el texto | 03 FMT-05 |
| Actualización | Una app con una versión menor que `version_minima` no escribe; la cola guarda y espera | 01 §5.6 |

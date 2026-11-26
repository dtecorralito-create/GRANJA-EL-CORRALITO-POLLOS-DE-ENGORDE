# 10 — Diagramas: arquitectura general y sincronización de Android

> **AVISO (2026-11-25):** el plan de trabajo vigente es **`PLAN-MVP.md`** (versión simplificada: una app web PWA, Supabase, TypeScript, sin offline ni push). Este documento queda como **referencia** de reglas, KPIs y pantallas; no hay que cumplirlo completo.

**Paquete `granja-erp` · Revisión 4 · 2026-11-25** · Enfoque: **proyecto nuevo desde cero** (documento 16) · Estado: **propuesta para aprobación** · Referencia de reglas: `granja-pollos-web` `main` = `0765e96`.

> **Estado:**
> - los diagramas muestran la arquitectura **propuesta**;
> - los elementos que dependen de decisiones pendientes son: auditoría y operaciones (CB-11, CB-1), push y FCM
>   (CB-5, D6), y la cola offline y SQLite (CB-6, D4).

Diagramas en Mermaid: se ven como dibujo en Obsidian y en GitHub.

## 1. Arquitectura general (cómo se comunican Web, Android y Supabase)

```mermaid
flowchart LR
  subgraph USUARIOS
    A[Administrador]
    O[Operario]
  end
  subgraph WEB["Web — Next.js en Vercel"]
    WSC[Server Components<br/>lectura]
    WSA[Server Actions<br/>llaman RPC]
    WCK[(Cookie httpOnly<br/>sesión)]
  end
  subgraph AND["Android — Expo APK"]
    AUI[Pantallas]
    ASQ[(SQLite cifrado<br/>caché + cola)]
    ASY[Sincronizador]
    ASS[(SecureStore<br/>sesión y clave)]
    APN[Receptor push]
  end
  subgraph PKG["packages/dominio (código compartido)"]
    TIP[Tipos generados de la BD]
    ZOD[Validaciones zod]
    FMT[Formatos lb/g, USD, fechas]
    RPCC[Cliente RPC tipado]
  end
  subgraph SB["Supabase (dev / prod)"]
    AUTH[Auth<br/>usuarios compartidos]
    REST[PostgREST<br/>lectura con RLS]
    RPC[RPC security definer<br/>ÚNICA vía de escritura]
    DB[(PostgreSQL<br/>tablas + triggers v9<br/>auditoría + operaciones)]
    CRON[pg_cron<br/>avisos diarios]
    EDGE[Edge Functions<br/>admin-usuarios · enviar-push · respaldo<br/>clave de servicio SOLO aquí]
    STO[(Storage<br/>reportes, respaldos)]
  end
  FCM[Firebase Cloud Messaging]

  A & O --> WEB
  A & O --> AND
  WEB --- PKG
  AND --- PKG
  WSC -->|JWT usuario| REST
  WSA -->|JWT usuario| RPC
  AUI --> ASQ
  ASY -->|JWT usuario + id_operacion| RPC
  AUI -->|online: JWT| REST
  WEB -->|login| AUTH
  AND -->|login| AUTH
  RPC --> DB
  REST --> DB
  CRON --> DB
  DB -->|fila en notificaciones| EDGE
  EDGE -->|push| FCM --> APN
  EDGE --> AUTH
  EDGE --> STO
```

**Lectura del diagrama:**
1. **Una sola base y un solo sistema de usuarios por ambiente.**
2. **La web y Android hablan directo con Supabase,** siempre con el **token del usuario**, nunca con la clave de servicio.
3. **Leer:** PostgREST, filtrado por RLS. El operario solo recibe vistas sin dinero.
4. **Escribir:** solo con las RPC, que validan rol, usuario activo, autor, lote cerrado e idempotencia, y lo dejan en la
   auditoría.
5. **La clave de servicio** existe solo dentro de las Edge Functions.
6. **El código compartido** (tipos, validaciones, formatos y cliente RPC) evita escribir dos veces la misma lógica.

## 2. Sincronización de Android sin conexión

```mermaid
flowchart TD
  S[Usuario guarda un registro de galpón] --> V{Validación local<br/>zod}
  V -- error --> E1[Mensaje en el formulario<br/>no se guarda nada]
  V -- ok --> Q[Transacción SQLite:<br/>registro + fila en COLA<br/>id_operacion UUID · usuario · nº de orden<br/>estado = PENDIENTE]
  Q --> M[Mensaje: 'Guardado en el celular']
  M --> C{¿Hay conexión<br/>y sesión válida?}
  C -- no --> W[Esperar: indicador 'Sin conexión · N pendientes'<br/>reintento al recuperar red / abrir app]
  W --> C
  C -- sí --> T[Tomar el pendiente más antiguo del usuario<br/>estado = ENVIANDO]
  T --> R[Llamar RPC con id_operacion]
  R --> RES{Respuesta}
  RES -- OK --> OK1[estado = ENVIADO<br/>guardar respuesta de la base<br/>refrescar datos del lote]
  RES -- "Ya procesada (id_operacion repetido)" --> OK2[estado = ENVIADO<br/>no se duplica]
  RES -- "Rechazo de negocio<br/>GRANJA_NEGOCIO (lote cerrado,<br/>sin aves, sin stock, sin permiso)" --> REV[estado = REQUIERE REVISIÓN<br/>mensaje claro · queda en el celular<br/>se informa a la auditoría]
  RES -- "Error de red / 5xx / tiempo agotado" --> RET[estado = PENDIENTE<br/>reintento con espera creciente<br/>1s · 5s · 30s · 2min · 10min]
  RES -- "Sesión vencida / usuario desactivado" --> AUTHX[Pausar cola<br/>pedir iniciar sesión<br/>si está desactivado: la cola queda bloqueada<br/>y se muestra 'cuenta desactivada']
  RET --> C
  OK1 --> NEXT{¿Más pendientes?}
  OK2 --> NEXT
  REV --> NEXT
  NEXT -- sí --> T
  NEXT -- no --> FIN[Indicador 'Al día']
  REV --> U{Usuario decide}
  U -- Corregir --> S
  U -- Descartar --> DSC[estado = DESCARTADO<br/>queda en historial local 30 días]

  CRASH[[App cerrada de golpe]] -.-> REC[Al abrir: todo lo que estaba ENVIANDO<br/>vuelve a PENDIENTE y se reenvía<br/>es seguro gracias a id_operacion]
  REC -.-> C
```

**Errores posibles y su efecto:**

| Situación | Qué ve el usuario | Qué pasa con el dato |
|---|---|---|
| Sin red | "Sin conexión · N pendientes" | Espera en el celular, sin límite de tiempo |
| La red se cae a mitad del envío | Nada especial | Se reintenta; la base no duplica (`id_operacion`) |
| El lote se cerró mientras tanto | "Requiere revisión: el lote L está cerrado…" | No se guarda en la base; el usuario lo corrige o lo descarta, y el admin lo ve en la auditoría |
| No quedan aves vivas (otro usuario registró antes) | "Requiere revisión: solo hay N aves vivas" | No se guarda; se corrige la cantidad |
| Stock de alimento insuficiente | "Requiere revisión: no hay suficiente alimento" | No se guarda |
| La sesión venció (8 h) | "Inicia sesión para enviar" | Pausado; se envía al volver a entrar **el mismo usuario** |
| Cuenta desactivada | "Tu cuenta fue desactivada" | No se envía; queda bloqueado en el celular |
| La app se cerró de golpe | Nada | Se recupera al abrir y se reenvía |
| Versión de la app demasiado vieja | "Actualiza la app para enviar" | Pausado hasta actualizar |

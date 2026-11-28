# Plan — Superadministrador, auditoría y actividad de usuarios

Pedido del dueño (28/11/2026). El superadministrador es la cuenta **alexis20criollo@gmail.com**.

## 1. Superadministrador (migración 0017)
- Columna nueva `perfiles.es_super` (booleano), marcada solo para esa cuenta. Ningún usuario de la app puede cambiarla: queda sin permiso de escritura, solo se cambia desde la base.
- Función `es_superadmin()`.
- **Solo el superadministrador autoriza ventas**: las funciones `autorizar_venta` y `autorizar_ventas` lo exigen. Los otros admins ven las ventas pero no el botón de autorizar.
- **Cuenta protegida**: ningún otro admin puede cambiarle el rol, la contraseña ni el estado, ni desactivarla, eliminarla o editar sus datos. Se protege en la base (RLS) y en la app.

## 2. Eliminar un usuario sin perder sus registros
- "Eliminar" pasa a ser un **borrado lógico**:
  - el perfil queda marcado como eliminado, deja de salir en la lista y la cuenta queda bloqueada para siempre;
  - **lotes, ventas, bajas y todo lo demás que registró se conservan**, con su nombre como autor.
- Ya no se borra la cuenta de Supabase, porque eso rompería el vínculo con sus registros.

## 3. Auditoría de movimientos (solo el superadministrador)
- Tabla `auditoria`: fecha y hora, usuario (correo y nombre), acción (creó, modificó o borró), tabla, registro, y **los datos antes y después** del cambio.
- La llena un **disparador automático** en todas las tablas de operación: lotes, diario, bajas, pesos, preventa, ventas, cobros, compras y entregas de alimento, gastos, sanidad, ingresos, capital, parámetros, curva y perfiles.
- **Nadie puede borrarla ni modificarla**, tampoco los admins. Solo el superadministrador la puede leer.

## 4. Actividad de usuarios (solo el superadministrador)
- Tabla `actividad`: qué pantallas abrió cada usuario y cuándo. Se registra al navegar, como máximo una vez por pantalla cada pocos minutos, para no llenar la base.
- Nueva pantalla **/auditoria** (solo el superadministrador; nadie más la ve en el menú) con 3 pestañas:
  1. **Usuarios:** estado, rol, último ingreso, último movimiento y número de cambios.
  2. **Movimientos:** la tabla de auditoría con filtros (usuario, tabla, acción, fechas), el detalle antes/después y exportación a Excel.
  3. **Actividad:** pantallas vistas por usuario y fecha.

## Quién lo hace y cómo se comprueba
- Codex sigue sin cupo, así que lo construye Claude.
- Pruebas automáticas de las reglas y de la protección de la cuenta.
- La migración se aplica en Supabase y luego se verifica:
  - que otro admin no pueda autorizar ventas, ni tocar la cuenta protegida, ni leer la auditoría (simulando su rol en la base);
  - que un borrado lógico conserve los registros.
- Al final, push.

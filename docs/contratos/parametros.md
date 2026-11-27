# Contrato de parámetros operativos

La tabla `parametros` existente (migración 0003) conserva `nombre`, `valor` y `valor_texto`. Usuario activo puede leerla; solo admin puede escribir por RLS. La pantalla consulta y actualiza con `crearClienteServidor`; no se requiere migración ni RPC adicional.

Los 50 valores iniciales corresponden a `supabase/seed/0003_parametros_curva.sql` y `paginas/parametros.py` de la app de referencia. Restaurar un parámetro guarda exclusivamente su valor semilla. Las ediciones se validan en el servidor y en `lib/parametros-reglas.ts`; todas las claves incluidas deben estar presentes antes de guardar.

La tabla de referencia no se modifica en este alcance: su esquema vigente usa `consumo_dia_lb`/`consumo_acum_lb`, mientras que la pantalla Python presenta una columna distinta (`consumo_dia_lb_ave`) y requiere decidir una migración de compatibilidad aparte.

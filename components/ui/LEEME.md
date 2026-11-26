# Componentes de interfaz

Importa los componentes desde `@/components/ui`.

```tsx
import { Boton, Campo, Chips, Tarjeta, CabeceraFormulario } from "@/components/ui";

<CabeceraFormulario titulo="¿Cuántos pollos ingresan?" tema="lotes" />
<Tarjeta>
  <Campo etiqueta="Fecha"><input name="fecha" type="date" required /></Campo>
  <Chips etiqueta="Genética" name="genetica" opciones={["Cobb 500", "Ross 308"]} />
  <Boton type="submit">Guardar</Boton>
</Tarjeta>
```

`CampoNumero` agrega la unidad visible; `Contador` presenta controles grandes de cantidad. `Pestanas` mantiene visible la selección activa. `Navegacion` dibuja barra inferior en móvil y menú en escritorio. `BarraProgresoEtapas` recibe los tramos ya calculados por la lógica de lotes. `Semaforo`, `EstadoVacio` y `Aviso` dan alternativas accesibles para estados y mensajes. Los formularios conservan siempre sus `name` para integrarse con las acciones de servidor.

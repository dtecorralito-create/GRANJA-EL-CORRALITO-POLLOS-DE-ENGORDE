"use client";

import { useState } from "react";
import { Button } from "@/components/ui/shadcn/button";

export function ConfirmarBorradoIngreso({ action, idLote, idIngreso }: { action: (datos: FormData) => void; idLote: string; idIngreso: string }) {
  const [confirmar, setConfirmar] = useState(false);
  return confirmar ? <form action={action} className="flex flex-wrap gap-2">
    <input type="hidden" name="id_lote" value={idLote} /><input type="hidden" name="id_ingreso" value={idIngreso} />
    <Button variant="destructive" className="min-h-11">Confirmar eliminación</Button><Button type="button" variant="outline" className="min-h-11" onClick={() => setConfirmar(false)}>Cancelar</Button>
  </form> : <Button type="button" variant="outline" className="min-h-11" onClick={() => setConfirmar(true)}>Eliminar</Button>;
}

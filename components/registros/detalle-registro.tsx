"use client";

import { useState } from "react";
import { borrarRegistro } from "@/app/registros/actions";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/shadcn/dialog";

export function DetalleRegistro({ tipo, id }: { tipo: string; id: string }) {
  const [abierto, setAbierto] = useState(false);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);
  async function borrar() {
    setCargando(true);
    setError("");
    const resultado = await borrarRegistro(tipo, id);
    if (resultado.error) {
      setError(resultado.error);
      setCargando(false);
      return;
    }
    window.location.assign("/registros");
  }
  return <section className="tarjeta p-4 sm:p-6">
    <Dialog open={abierto} onOpenChange={setAbierto}>
      <DialogTrigger asChild><button type="button" className="h-12 rounded-md border border-destructive px-5 font-medium text-destructive hover:bg-destructive/5">Borrar registro</button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>¿Borrar este registro?</DialogTitle><DialogDescription>Esta acción no se puede deshacer. Si la compra deja el saldo de bodega negativo, la base rechazará el borrado.</DialogDescription></DialogHeader>
        {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
        <DialogFooter>
          <button type="button" onClick={() => setAbierto(false)} className="h-12 rounded-md border px-4" disabled={cargando}>Cancelar</button>
          <button type="button" onClick={borrar} className="h-12 rounded-md bg-destructive px-4 font-medium text-white" disabled={cargando}>{cargando ? "Borrando…" : "Confirmar borrado"}</button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    {error ? <p role="alert" className="mt-3 text-sm text-destructive">{error}</p> : null}
  </section>;
}

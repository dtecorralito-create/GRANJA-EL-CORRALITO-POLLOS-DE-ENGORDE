"use client";

import { Boton } from "@/components/ui";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/shadcn/dialog";

export function ConfirmarBorradoSanidad({ action, idLote, id, etiqueta = "tratamiento" }: { action: (formData: FormData) => void | Promise<void>; idLote: string; id: string; etiqueta?: string }) {
  return <Dialog><DialogTrigger asChild><Boton type="button" variante="peligro">Borrar</Boton></DialogTrigger><DialogContent>
    <DialogHeader><DialogTitle>¿Borrar este {etiqueta}?</DialogTitle><DialogDescription>Esta acción elimina el registro y recalcula el retiro sanitario del lote.</DialogDescription></DialogHeader>
    <DialogFooter><DialogClose asChild><Boton type="button" variante="secundario">Cancelar</Boton></DialogClose><form action={action}><input type="hidden" name="id_lote" value={idLote} /><input type="hidden" name="id" value={id} /><Boton type="submit" variante="peligro">Confirmar borrado</Boton></form></DialogFooter>
  </DialogContent></Dialog>;
}

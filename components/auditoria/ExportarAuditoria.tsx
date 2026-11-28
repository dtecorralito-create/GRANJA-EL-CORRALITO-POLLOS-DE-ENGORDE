"use client";

import { csvAuditoria, type FilaAuditoria } from "@/lib/auditoria";

export function ExportarAuditoria({ filas }: { filas: FilaAuditoria[] }) {
  function descargar() {
    const blob = new Blob([csvAuditoria(filas)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `auditoria-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }
  return (
    <button type="button" onClick={descargar} disabled={!filas.length} className="min-h-11 rounded-full border border-gray-300 bg-white px-5 font-semibold text-gray-900 disabled:opacity-50">
      Exportar Excel
    </button>
  );
}

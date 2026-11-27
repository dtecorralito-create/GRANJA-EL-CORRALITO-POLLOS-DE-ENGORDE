"use client";

import { jsPDF } from "jspdf";
import { lineasTicket, type DatosTicket } from "@/lib/ticket-venta";

export function BotonesTicket({ datos }: { datos: DatosTicket }) {
  function crearPdf() {
    const lineas = lineasTicket(datos);
    const pdf = new jsPDF({ unit: "mm", format: [80, Math.max(110, 54 + lineas.length * 7)] });
    let y = 10;
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(12);
    pdf.text("Granja El Corralito", 40, y, { align: "center" });
    y += 5;
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    pdf.text("Pollos de engorde", 40, y, { align: "center" });
    y += 7;
    pdf.setLineWidth(0.3);
    pdf.line(5, y, 75, y);
    y += 6;
    lineas.forEach(({ etiqueta, valor }) => {
      pdf.setFont("helvetica", etiqueta === "TOTAL" || etiqueta === "SALDO" ? "bold" : "normal");
      pdf.setFontSize(etiqueta === "TOTAL" ? 11 : 8);
      pdf.text(etiqueta, 5, y);
      pdf.text(valor, 75, y, { align: "right", maxWidth: 48 });
      y += etiqueta === "TOTAL" ? 9 : 6;
    });
    y += 3;
    pdf.line(5, y, 75, y);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    pdf.text("Gracias por su compra", 40, y + 7, { align: "center" });
    return pdf;
  }

  function descargar() {
    crearPdf().save(`ticket-venta-${datos.numero}.pdf`);
  }

  async function compartir() {
    const pdf = crearPdf();
    const blob = pdf.output("blob");
    const archivo = new File([blob], `ticket-venta-${datos.numero}.pdf`, { type: "application/pdf" });
    if (navigator.canShare?.({ files: [archivo] }) && navigator.share) {
      await navigator.share({ files: [archivo], title: `Venta ${datos.numero}` });
      return;
    }
    descargar();
  }

  return <div className="my-4 flex flex-wrap gap-2"><button type="button" className="boton boton-primario min-h-12" onClick={descargar}>Descargar ticket (PDF)</button><button type="button" className="boton boton-secundario min-h-12" onClick={compartir}>Compartir</button></div>;
}

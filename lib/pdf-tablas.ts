import { jsPDF } from "jspdf";
import autoTable, { type UserOptions } from "jspdf-autotable";

export type MetadatosPdf = {
  titulo: string;
  lote: string;
  galpon?: string;
  fechas?: string;
  filtros?: string;
};

export function crearPdfTabular(metadatos: MetadatosPdf, horizontal = true) {
  const pdf = new jsPDF({ orientation: horizontal ? "landscape" : "portrait", format: "a4", unit: "mm" });
  const fecha = new Date().toLocaleString("es-SV", { timeZone: "America/El_Salvador" });
  const encabezado = () => {
    pdf.setFillColor(22, 50, 66);
    pdf.rect(0, 0, pdf.internal.pageSize.getWidth(), 32, "F");
    pdf.setTextColor(255, 255, 255);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(15);
    pdf.text("Granja El Corralito", 12, 10);
    pdf.setFontSize(10);
    pdf.text(metadatos.titulo, 12, 17);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    pdf.text(`Lote: ${metadatos.lote} · Galpón: ${metadatos.galpon || "—"} · Fechas: ${metadatos.fechas || "—"}`, 12, 23);
    pdf.text(`Filtros: ${metadatos.filtros || "Sin filtros"} · Generado: ${fecha}`, 12, 28);
  };
  let inicioTabla = 36;
  const tabla = (cabeceras: string[], filas: (string | number)[][], opciones: Partial<UserOptions> = {}) => {
    if (inicioTabla === 36) encabezado();
    autoTable(pdf, {
      head: [cabeceras], body: filas, startY: inicioTabla, margin: { top: 36, left: 12, right: 12, bottom: 16 },
      showHead: "everyPage", theme: "grid", styles: { font: "helvetica", fontSize: 8, cellPadding: 2, textColor: [30, 41, 59], lineColor: [190, 202, 210], lineWidth: 0.15 },
      headStyles: { fillColor: [22, 50, 66], textColor: [255, 255, 255], fontStyle: "bold" },
      alternateRowStyles: { fillColor: [242, 246, 248] },
      didDrawPage: encabezado,
      ...opciones,
    });
    inicioTabla = (pdf as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ? (pdf as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6 : 36;
    if (inicioTabla > pdf.internal.pageSize.getHeight() - 25) { pdf.addPage(); inicioTabla = 36; }
  };
  // Título de sección (para informes de varias tablas en un solo PDF).
  const seccion = (titulo: string, descripcion?: string) => {
    if (inicioTabla === 36) encabezado();
    if (inicioTabla > pdf.internal.pageSize.getHeight() - 45) { pdf.addPage(); encabezado(); inicioTabla = 36; }
    pdf.setTextColor(22, 50, 66);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(11);
    pdf.text(titulo, 12, inicioTabla + 4);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    pdf.setTextColor(70, 80, 90);
    if (descripcion) pdf.text(descripcion, 12, inicioTabla + 9);
    inicioTabla += descripcion ? 12 : 8;
  };
  const finalizar = () => {
    const paginas = pdf.getNumberOfPages();
    for (let i = 1; i <= paginas; i++) {
      pdf.setPage(i);
      pdf.setFontSize(8);
      pdf.setTextColor(70, 80, 90);
      pdf.text(`Página ${i} de ${paginas}`, pdf.internal.pageSize.getWidth() - 12, pdf.internal.pageSize.getHeight() - 6, { align: "right" });
    }
    return pdf;
  };
  return { pdf, tabla, seccion, finalizar };
}

export function formatearValorPdf(columna: string, valor: unknown) {
  if (valor == null || valor === "") return "—";
  if (typeof valor !== "number") return String(valor);
  if (/(usd|total|deuda|precio|monto|costo|ingreso|saldo)/i.test(columna)) return `$${valor.toFixed(2)}`;
  if (/(gramos|\bg\b)/i.test(columna)) return `${Math.round(valor).toString().padStart(4, "0")} g`;
  if (/(lb|libras|peso)/i.test(columna)) return `${valor.toFixed(2)} lb`;
  if (/%|porcentaje|mortalidad|viabilidad|merma|desviaci/i.test(columna)) return `${valor.toFixed(2)} %`;
  return Number.isInteger(valor) ? String(valor) : valor.toFixed(2);
}

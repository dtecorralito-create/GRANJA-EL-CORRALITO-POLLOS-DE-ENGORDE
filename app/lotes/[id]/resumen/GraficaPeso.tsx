"use client";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export default function GraficaPeso({ datos }: { datos: { edad: number; real: number | null; curva: number | null }[] }) {
  const resumen = datos.length ? `Gráfica de peso promedio frente a curva para ${datos.length} edades. Última edad registrada: día ${datos[datos.length - 1].edad}.` : "Aún no hay controles de peso para graficar.";
  return <div><p>{resumen}</p><div style={{ width: "100%", height: 300 }}><ResponsiveContainer><LineChart data={datos} margin={{ top: 10, right: 16, left: 0, bottom: 8 }}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="edad" label={{ value: "Edad (días)", position: "insideBottom", offset: -4 }} /><YAxis unit=" lb" /><Tooltip /><Line type="monotone" dataKey="curva" name="Curva" stroke="var(--color-emerald-700)" connectNulls /><Line type="monotone" dataKey="real" name="Peso promedio" stroke="#bd851c" connectNulls /></LineChart></ResponsiveContainer></div></div>;
}

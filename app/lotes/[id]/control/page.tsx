import { redirect } from "next/navigation";
export default async function ControlInicio({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; redirect(`/lotes/${encodeURIComponent(decodeURIComponent(id))}/control/pesos`); }

import { NextResponse, type NextRequest } from "next/server";
import { crearClienteServidor } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const supabase = await crearClienteServidor();
  await supabase.auth.signOut();
  const motivo = request.nextUrl.searchParams.get("motivo");
  const destino =
    motivo === "inactiva"
      ? "/cuenta-inactiva"
      : motivo === "vencida"
        ? "/login?vencida=1"
        : "/login";
  const response = NextResponse.redirect(new URL(destino, request.url));
  response.cookies.set("sesion_inicio", "", {
    expires: new Date(0),
    path: "/",
  });
  return response;
}

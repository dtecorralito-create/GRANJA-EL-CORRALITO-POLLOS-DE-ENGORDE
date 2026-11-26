import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { decidirRedireccion } from "@/lib/permisos";
export async function middleware(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const clave = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  // Sin configuración de Supabase, mostrar un aviso claro en vez de un error 500.
  if (!url || !clave) {
    return new NextResponse(
      "La app aún no está configurada: faltan las variables de Supabase (NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY).",
      { status: 503, headers: { "content-type": "text/plain; charset=utf-8" } },
    );
  }
  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, clave, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(items) {
        items.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        items.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });
  // Si Supabase no responde (red caída o clave inválida), se trata como "sin sesión" en vez de romper la página.
  let user: Awaited<ReturnType<typeof supabase.auth.getUser>>["data"]["user"] =
    null;
  try {
    const { data } = await supabase.auth.getUser();
    user = data.user;
  } catch {
    user = null;
  }
  const path = request.nextUrl.pathname;
  const inicioValor = Number(request.cookies.get("sesion_inicio")?.value);
  const destino = decidirRedireccion({
    hayUsuario: Boolean(user),
    debeCambiarClave: user?.app_metadata?.debe_cambiar_clave === true,
    inicioMs:
      Number.isFinite(inicioValor) && inicioValor > 0 ? inicioValor : null,
    ahoraMs: Date.now(),
    ruta: path,
  });
  if (destino) {
    const redirectResponse = NextResponse.redirect(
      new URL(destino, request.url),
    );
    response.cookies
      .getAll()
      .forEach((cookie) => redirectResponse.cookies.set(cookie));
    return redirectResponse;
  }
  return response;
}
export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};

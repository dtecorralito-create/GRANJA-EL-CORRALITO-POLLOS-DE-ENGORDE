import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { decidirRedireccion } from "@/lib/permisos";
export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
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
    },
  );
  const {
    data: { user },
  } = await supabase.auth.getUser();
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

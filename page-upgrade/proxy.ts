import { NextResponse, type NextRequest } from 'next/server';
import { GALLETA, leerToken } from '@/app/lib/token.ts';

/** Solo manda al inicio a quien no trae una sesión firmada. No consulta la base ni decide permisos: eso lo hace cada página y cada ruta. */
export async function proxy(req: NextRequest): Promise<NextResponse> {
  if (await leerToken(req.cookies.get(GALLETA)?.value)) return NextResponse.next();
  const inicio = new URL('/', req.url);
  inicio.searchParams.set('volver', req.nextUrl.pathname);
  return NextResponse.redirect(inicio);
}

// El inicio y la API quedan fuera a propósito: la API responde 401 y una sesión inválida no puede crear un ciclo.
export const config = { matcher: ['/((?!api|_next/static|_next/image|favicon.ico|logo.svg|$).*)'] };

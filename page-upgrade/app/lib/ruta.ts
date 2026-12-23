import { NextResponse, type NextRequest } from 'next/server';
import { ErrorNegocio, esJefe } from './dominio.ts';
import { usuarioActual, type Usuario } from './sesion.ts';

const error = (codigo: string, mensaje: string, status: number) => NextResponse.json({ codigo, mensaje }, { status });

/** Envuelve cada ruta que guarda: sesión, permiso y errores se resuelven aquí y en ningún otro lado. */
export function ruta(quien: 'todos' | 'jefes', tarea: (datos: unknown, u: Usuario) => Promise<unknown>) {
  return async (req: NextRequest): Promise<NextResponse> => {
    try {
      const u = await usuarioActual();
      if (!u) return error('SIN_SESION', 'Tu sesión venció. Entra de nuevo.', 401);
      if (quien === 'jefes' && !esJefe(u.rol)) return error('SIN_PERMISO', 'Solo administración o presidencia pueden hacer esto.', 403);
      const datos: unknown = await req.json().catch(() => null);
      return NextResponse.json({ datos: await tarea(datos, u) });
    } catch (e) {
      if (e instanceof ErrorNegocio) return error(e.codigo, e.message, e.estado);
      console.error('Error al guardar:', e);
      return error('ERROR', 'No se guardó. Intenta de nuevo; si sigue igual, avisa a administración.', 500);
    }
  };
}

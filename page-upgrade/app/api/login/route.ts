import { cookies } from 'next/headers';
import { NextResponse, type NextRequest } from 'next/server';
import { claveCorrecta, crearClave } from '@/app/lib/clave.ts';
import { pool, soloLectura } from '@/app/lib/db.ts';
import { buscarUsuario } from '@/app/lib/sesion.ts';
import { DURACION, firmar, GALLETA } from '@/app/lib/token.ts';

// Freno básico contra quien prueba claves. Vive en la memoria de cada servidor, así que no reemplaza una regla de Vercel Firewall.
const INTENTOS = 10, MINUTO = 60_000, intentos = new Map<string, number[]>();
function demasiados(quien: string): boolean {
  const ahora = Date.now(), r = (intentos.get(quien) ?? []).filter((t) => ahora - t < MINUTO);
  r.push(ahora);
  if (intentos.size > 1000) intentos.clear();
  intentos.set(quien, r);
  return r.length > INTENTOS;
}
const SENUELO = crearClave('nadie usa esta clave');

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const x = (await req.json().catch(() => null)) as { usuario?: unknown; clave?: unknown } | null;
    const usuario = typeof x?.usuario === 'string' ? x.usuario.trim().slice(0, 100) : '', clave = typeof x?.clave === 'string' ? x.clave.slice(0, 200) : '';
    if (demasiados(req.headers.get('x-forwarded-for')?.split(',')[0] ?? 'local')) {
      return NextResponse.json({ codigo: 'ESPERA', mensaje: 'Demasiados intentos. Espera un minuto antes de volver a probar.' }, { status: 429 });
    }
    const u = usuario ? await buscarUsuario(usuario) : null, bien = claveCorrecta(clave, u?.pass ?? SENUELO);
    if (!u || !bien) return NextResponse.json({ codigo: 'CLAVE', mensaje: 'El usuario o la contraseña no coinciden. Revisa los dos e intenta de nuevo.' }, { status: 401 });

    // Opcional: guarda la clave con scrypt la próxima vez que cada quien entre. El sistema anterior no entiende ese formato.
    if (process.env.MEJORAR_CLAVES === '1' && !soloLectura() && !u.pass.startsWith('s1$')) {
      await pool().query('UPDATE usuarios SET pass = ? WHERE username = ?', [crearClave(clave), u.username])
        .catch((e: unknown) => console.error('No se pudo mejorar la clave:', e));
    }
    (await cookies()).set(GALLETA, await firmar(u.username), { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: DURACION });
    return NextResponse.json({ datos: null });
  } catch (e) {
    console.error('Error al entrar:', e);
    return NextResponse.json({ codigo: 'ERROR', mensaje: 'No hay conexión con el sistema. Intenta de nuevo en un momento.' }, { status: 500 });
  }
}

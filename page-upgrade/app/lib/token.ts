import { jwtVerify, SignJWT } from 'jose';

export const DURACION = 12 * 60 * 60; // segundos: un turno largo; después se entra de nuevo
/** En producción el prefijo __Host- obliga a HTTPS y a este único dominio. */
export const GALLETA = process.env.NODE_ENV === 'production' ? '__Host-sesion' : 'sesion';

function llave(): Uint8Array {
  const k = process.env.JWT_KEY;
  if (!k) throw new Error('Falta la variable JWT_KEY');
  return new TextEncoder().encode(k);
}

/** Solo lleva el usuario. El rol se lee de la base en cada petición, así un cambio se aplica de inmediato. */
export const firmar = (usuario: string): Promise<string> =>
  new SignJWT({}).setProtectedHeader({ alg: 'HS256' }).setSubject(usuario).setIssuedAt().setExpirationTime(`${DURACION}s`).sign(llave());

export async function leerToken(token: string | undefined): Promise<string | null> {
  if (!token) return null;
  try {
    return (await jwtVerify(token, llave(), { algorithms: ['HS256'] })).payload.sub ?? null;
  } catch {
    return null;
  }
}

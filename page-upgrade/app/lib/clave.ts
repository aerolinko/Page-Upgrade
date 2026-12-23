import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const igual = (a: Buffer, b: Buffer): boolean => a.length === b.length && timingSafeEqual(a, b);

/** scrypt con sal. Ocupa 63 letras, así que cabe donde hoy está el SHA-256 (64). */
export function crearClave(clave: string): string {
  const sal = randomBytes(12);
  return `s1$${sal.toString('base64')}$${scryptSync(clave, sal, 32).toString('base64url')}`;
}

/** Acepta el formato nuevo y el SHA-256 sin sal que hay hoy, para que nadie tenga que cambiar su clave. */
export function claveCorrecta(clave: string, guardada: string): boolean {
  if (guardada.startsWith('s1$')) {
    const [, sal, hash] = guardada.split('$');
    return Boolean(sal && hash) && igual(scryptSync(clave, Buffer.from(sal, 'base64'), 32), Buffer.from(hash, 'base64url'));
  }
  return igual(createHash('sha256').update(clave).digest(), Buffer.from(guardada, 'hex'));
}

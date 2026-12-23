import { cache } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { consulta } from './db.ts';
import { GALLETA, leerToken } from './token.ts';

export interface Usuario { usuario: string; rol: string }

export const buscarUsuario = async (usuario: string): Promise<{ username: string; pass: string; nombre: string } | null> =>
  (await consulta<{ username: string; pass: string; nombre: string }>(
    'SELECT username, pass, nombre FROM usuarios JOIN rol ON rol_id = fk_rol WHERE username = ? LIMIT 1', [usuario]))[0] ?? null;

/** Quien hizo la petición, comprobado contra la base. Se consulta una sola vez por petición. */
export const usuarioActual = cache(async (): Promise<Usuario | null> => {
  const nombre = await leerToken((await cookies()).get(GALLETA)?.value);
  const u = nombre ? await buscarUsuario(nombre) : null;
  return u ? { usuario: u.username, rol: u.nombre } : null;
});

export async function exigirUsuario(): Promise<Usuario> {
  return (await usuarioActual()) ?? redirect('/');
}

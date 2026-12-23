import { registrar } from '@/app/lib/escrituras.ts';
import { ruta } from '@/app/lib/ruta.ts';

export const POST = ruta('todos', (datos, u) => registrar(datos, u.usuario));

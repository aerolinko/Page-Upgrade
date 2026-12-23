import { crearDistribuidor, editarDistribuidor } from '@/app/lib/escrituras.ts';
import { ruta } from '@/app/lib/ruta.ts';

export const POST = ruta('jefes', (datos) => crearDistribuidor(datos));
export const PATCH = ruta('jefes', (datos) => editarDistribuidor(datos));

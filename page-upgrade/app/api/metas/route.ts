import { definirMeta } from '@/app/lib/escrituras.ts';
import { ruta } from '@/app/lib/ruta.ts';

export const POST = ruta('jefes', (datos) => definirMeta(datos));

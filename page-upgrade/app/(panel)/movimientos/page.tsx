import { leerAnios, leerMovimientos, type FiltroMovimientos } from '../../lib/consultas.ts';
import { exigirUsuario } from '../../lib/sesion.ts';
import { Movimientos } from '../../ui/Movimientos';

type Busqueda = Record<string, string | string[] | undefined>;
const uno = <T extends string>(v: string | string[] | undefined, lista: readonly T[]): T => lista.find((x) => x === v) ?? lista[0];

export default async function MovimientosPage({ searchParams }: { searchParams: Promise<Busqueda> }) {
  await exigirUsuario();
  const b = await searchParams, entero = (v: unknown, max: number) => { const n = Number(v); return Number.isInteger(n) && n > 0 && n <= max ? n : 0; };
  const f: FiltroMovimientos = {
    tipo: uno(b.tipo, ['todos', 'produccion', 'venta', 'especial']), peso: uno(b.peso, ['ambos', '3', '6']),
    mes: entero(b.mes, 12), anio: entero(b.anio, 2100),
    buscar: typeof b.buscar === 'string' ? b.buscar : '', anulados: b.anulados !== 'no',
    pagina: Math.min(100_000, Math.max(1, Math.floor(Number(b.pagina)) || 1)),
  };
  const [anios, m] = await Promise.all([leerAnios(), leerMovimientos(f)]);
  return <Movimientos f={f} anios={anios} {...m} />;
}

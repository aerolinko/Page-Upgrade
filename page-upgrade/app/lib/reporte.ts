// Lo que dice el reporte de un mes o de un año. Lo usan la pantalla y el PDF, para que siempre digan lo mismo.
import { diaDelMes, diasDelMes, mayuscula, mesDe, metaDe, nf, nombreMes, sumarMeses, VENTA, type Comprador, type Resumen } from './dominio.ts';

export type Estado = 'Lograda' | 'No lograda' | 'En curso';
export interface Cifra { nombre: string; ahora: number; antes: number | null }
export interface Ficha {
  mes: string; enCurso: boolean; titulo: string; nota: string; meta: number | null;
  /** Mes anterior, o null si no hay datos de ese mes. */
  previo: string | null;
  cifras: Cifra[]; acumulado: number[]; acumuladoPrevio: number[] | null;
  semanas: ReturnType<Resumen['semanas']>; compradores: Comprador[];
}
export interface TarjetaMes { mes: string; vendido: number; meta: number | null; estado: Estado | null; nota: string; dias: number[] }

/** «9 % más que octubre», «lo mismo que octubre». */
export function comparar(ahora: number, antes: number, mes: string): string {
  const p = Math.round((ahora / antes - 1) * 100);
  return p === 0 ? `lo mismo que ${nombreMes(mes)}` : `${Math.abs(p)} % ${p > 0 ? 'más' : 'menos'} que ${nombreMes(mes)}`;
}
const previoDe = (r: Resumen, mes: string): string | null => { const p = sumarMeses(mes, -1); return p >= mesDe(r.datos.desde) ? p : null; };
const acumular = (dias: number[]): number[] => { let s = 0; return [0, ...dias.map((q) => (s += q))]; };

export function fichaMes(r: Resumen, mes: string): Ficha {
  const enCurso = mes === r.mesActual, previo = previoDe(r, mes), hasta = enCurso ? diaDelMes(r.datos.hoy) : 31;
  const meta = metaDe(r.datos.metas, mes, VENTA)?.meta ?? null, V = r.delMes('V', mes), antes = previo ? r.delMes('V', previo, hasta) : 0;
  const especiales = (m: string, d: number) => r.delMes('D', m, d) + r.delMes('O', m, d), nombre = mayuscula(nombreMes(mes));
  const deMeta = meta === null ? 'No tiene meta de ventas.'
    : V >= meta ? `${enCurso ? 'Ya se logró' : 'Se logró'} la meta de ${nf(meta)}.`
    : enCurso ? `La meta es de ${nf(meta)}: faltan ${nf(meta - V)}.` : `No se logró la meta de ${nf(meta)}: faltaron ${nf(meta - V)}.`;
  const dePrevio = previo && antes > 0 ? ` ${enCurso ? 'Lleva' : 'Vendió'} ${comparar(V, antes, previo)}${enCurso ? ' a la misma fecha' : ''}.` : '';
  return {
    mes, enCurso, meta, previo,
    titulo: `${nombre} ${enCurso ? 'va por' : 'cerró con'} ${nf(V)} bolsas vendidas`,
    nota: deMeta + dePrevio,
    cifras: [
      { nombre: 'Vendido', ahora: V, antes: previo && antes },
      { nombre: 'Producido', ahora: r.delMes('P', mes), antes: previo && r.delMes('P', previo, hasta) },
      { nombre: 'Defectuosas y eventos', ahora: especiales(mes, 31), antes: previo && especiales(previo, hasta) },
      { nombre: enCurso ? 'Existencia hoy' : 'Existencia al cierre', ahora: r.existencia('ambos', `${mes}-31`), antes: previo && r.existencia('ambos', `${previo}-${String(hasta).padStart(2, '0')}`) },
    ].map((c) => ({ ...c, antes: typeof c.antes === 'number' ? c.antes : null })),
    acumulado: acumular(r.ventasPorDia(mes)), acumuladoPrevio: previo ? acumular(r.ventasPorDia(previo)) : null,
    semanas: r.semanas(mes), compradores: r.compradores(mes, 'ambos', true),
  };
}

export function fichaAnio(r: Resumen, anio: string): { titulo: string; nota: string; meses: TarjetaMes[] } {
  const meses = r.meses().filter((m) => m.startsWith(anio)).reverse().map((mes): TarjetaMes => {
    const enCurso = mes === r.mesActual, dias = r.ventasPorDia(mes), vendido = dias.reduce((a, b) => a + b, 0), meta = metaDe(r.datos.metas, mes, VENTA)?.meta ?? null;
    const previo = previoDe(r, mes), antes = previo ? r.delMes('V', previo) : 0;
    return {
      mes, vendido, meta, dias,
      estado: meta !== null && vendido >= meta ? 'Lograda' : enCurso ? 'En curso' : meta === null ? null : 'No lograda',
      nota: enCurso ? `Van ${dias.length} de ${diasDelMes(mes)} días` : previo && antes > 0 ? mayuscula(comparar(vendido, antes, previo)) : '',
    };
  });
  const cerrados = meses.filter((m) => m.mes !== r.mesActual), conMeta = cerrados.filter((m) => m.meta !== null), logrados = conMeta.filter((m) => m.estado === 'Lograda').length;
  const mejor = cerrados.length > 1 ? cerrados.reduce((a, b) => (b.vendido > a.vendido ? b : a)) : null;
  return {
    titulo: `${nf(meses.reduce((s, m) => s + m.vendido, 0))} bolsas vendidas en ${anio}`,
    nota: [
      conMeta.length ? `Se logró la meta en ${logrados} de ${conMeta.length} ${conMeta.length === 1 ? 'mes cerrado' : 'meses cerrados'}.` : '',
      mejor && mejor.vendido > 0 ? `El mejor fue ${nombreMes(mejor.mes)}.` : '',
    ].filter(Boolean).join(' '),
    meses,
  };
}

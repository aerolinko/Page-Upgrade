'use client';

import { useState, type ReactNode } from 'react';
import { diaDelMes, mesLargo, nf, nombreMes, sumarMeses, type FiltroPeso, type Resumen } from '../lib/dominio.ts';
import { BarrasCompradores, BarrasCuentas, GraficaSemanas } from './graficas';
import { Cambio, FiltroBolsa, Opciones, Tarjeta } from './piezas';

export function Semanas({ r, mes }: { r: Resumen; mes: string }) {
  const s = r.semanas(mes), previo = sumarMeses(mes, -1), esActual = mes === r.mesActual, total = r.delMes('V', mes), antes = r.delMes('V', previo, esActual ? diaDelMes(r.datos.hoy) : 31);
  return (
    <Tarjeta titulo={`Ventas por semana de ${nombreMes(mes)}`}
      sub={<>{nf(total)} bolsas{antes > 0 && <>; {esActual ? `a esta fecha, ${nombreMes(previo)} llevaba` : `${nombreMes(previo)} vendió`} {nf(antes)} <Cambio ahora={total} antes={antes} /></>}</>}
      tabla={{ titulos: ['Días', '3 kg', '6 kg', 'Total', 'Mes anterior'], filas: s.map((x) => [x.rango, nf(x.kg3), nf(x.kg6), nf(x.kg3 + x.kg6), nf(x.antes)]) }}>
      <GraficaSemanas semanas={s} conAntes={s.some((x) => x.antes > 0)} />
    </Tarjeta>
  );
}

export function Compradores({ r, mes, selector }: { r: Resumen; mes: string; selector?: ReactNode }) {
  const [peso, setPeso] = useState<FiltroPeso>('ambos'), [quien, setQuien] = useState<'todos' | 'particulares'>('todos');
  const todos = r.compradores(mes, peso, true), filas = quien === 'todos' ? todos : todos.filter((d) => d.id !== 0);
  const total = todos.reduce((s, d) => s + d.ahora, 0), dist = todos.reduce((s, d) => s + (d.id ? d.ahora : 0), 0);
  return (
    <Tarjeta titulo={quien === 'todos' ? `Los distribuidores mueven ${total ? Math.round((dist / total) * 100) : 0}\u00a0% de las ventas` : `Los distribuidores compraron ${nf(dist)} bolsas`}
      sub={`${mesLargo(mes)}, bolsas${peso === 'ambos' ? '' : ` de ${peso} kg`} por comprador.`}
      filtros={<>{selector}<FiltroBolsa valor={peso} alCambiar={setPeso} /><Opciones nombre="Compradores" valor={quien} lista={[['todos', 'Todos'], ['particulares', 'Particulares']]} alCambiar={setQuien} /></>}
      tabla={{ titulos: ['Comprador', 'Este mes', 'Mes anterior'], filas: filas.map((d) => [d.nombre, nf(d.ahora), nf(d.antes)]) }}>
      <BarrasCompradores filas={filas} enCurso={mes === r.mesActual} />
    </Tarjeta>
  );
}

export function Cuentas({ r, mes }: { r: Resumen; mes: string }) {
  const c = r.cuentas(mes), cierre = mes === r.mesActual ? 'Hoy' : 'Cierre';
  return (
    <Tarjeta titulo="De dónde sale la existencia" sub={`${mesLargo(mes)}: lo que entró y lo que salió, en bolsas.`}
      tabla={{ titulos: ['Concepto', 'Bolsas'], filas: [['Inicio del mes', nf(c.inicio)], ['Producción', nf(c.P)], ['Ventas', nf(-c.V)], ['Defectuosas', nf(-c.D)], ['Eventos y regalos', nf(-c.O)], [cierre, nf(c.cierre)]] }}>
      <BarrasCuentas c={c} cierre={cierre} />
    </Tarjeta>
  );
}

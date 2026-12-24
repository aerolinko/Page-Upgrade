'use client';

import type { ReactNode } from 'react';
import { DIAS, diaDelMes, diasDelMes, fechaLarga, nf, nombreMes, tope, type Comprador, type Resumen, type Tramo } from '../lib/dominio.ts';
import { Grafica, Leyenda } from './piezas';

const T = ({ x, y, a = 'start', k, children }: { x: number; y: number; a?: 'start' | 'middle' | 'end'; k?: boolean; children: ReactNode }) => <text x={x} y={y} textAnchor={a} className={k ? 'k' : undefined}>{children}</text>;

function Columna({ x, y, w, h, color, abajo }: { x: number; y: number; w: number; h: number; color: string; abajo?: boolean }) {
  if (h < 0.5 || w <= 0) return null;
  const r = Math.min(4, w / 2, h);
  return <path fill={color} d={abajo
    ? `M${x} ${y}v${h - r}q0 ${r} ${r} ${r}h${w - 2 * r}q${r} 0 ${r} ${-r}v${r - h}z`
    : `M${x} ${y + h}v${r - h}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - r}z`} />;
}
const Eje = ({ x1, x2, y, base }: { x1: number; x2: number; y: number; base?: boolean }) => <path stroke={base ? 'var(--suave)' : 'var(--rejilla)'} d={`M${x1} ${y}H${x2}`} />;

export function GraficaMeta({ r, meta }: { r: Resumen; meta: number }) {
  const mes = r.mesActual, N = diasDelMes(mes), t = diaDelMes(r.datos.hoy), cierre = r.proyeccion();
  const c = [0, ...Array.from({ length: t }, (_, i) => r.delMes('V', mes, i + 1))], hoy = c[t];
  return (
    <Grafica alto={280}>{(w) => {
      const l = 54, d = 14, H = w > 560 ? 268 : 230, y0 = 26, mx = tope(Math.max(meta, cierre, hoy) * 1.02);
      const x = (i: number) => l + (i / N) * (w - l - d), y = (v: number) => y0 + H - (v / mx) * H;
      return (
        <svg height={y0 + H + 28} role="img" aria-label="Ventas acumuladas del mes contra la meta">
          {[0, 0.5, 1].map((k) => <g key={k}><Eje x1={l} x2={w - d} y={y(mx * k)} base={!k} /><T x={l - 7} y={y(mx * k) + 4} a="end">{nf(mx * k)}</T></g>)}
          <path stroke="var(--suave)" strokeWidth={1.5} strokeDasharray="6 4" d={`M${l} ${y(meta)}H${w - d}`} />
          <T x={l + 6} y={y(meta) - 8} k>Meta {nf(meta)}</T>
          <path stroke="var(--suave)" strokeWidth={1.5} d={`M${x(0)} ${y(0)}L${x(N)} ${y(meta)}`} />
          <path fill="var(--venta)" opacity={0.12} d={`M${x(0)} ${y(0)}${c.map((v, i) => `L${x(i)} ${y(v)}`).join('')}L${x(t)} ${y(0)}z`} />
          <path fill="none" stroke="var(--venta)" strokeWidth={2.5} strokeLinejoin="round" d={`M${c.map((v, i) => `${x(i)} ${y(v)}`).join('L')}`} />
          {t < N && <path stroke="var(--venta)" strokeWidth={2.5} strokeLinecap="round" strokeDasharray="1 6" d={`M${x(t)} ${y(hoy)}L${x(N)} ${y(cierre)}`} />}
          <T x={x(N * 0.3)} y={y((meta * 9) / 31) + 32}>Ritmo necesario</T>
          {t < N && <><circle cx={x(N)} cy={y(cierre)} r={5} fill="var(--tarjeta)" stroke="var(--venta)" strokeWidth={2.5} /><T x={w - d} y={Math.min(y(cierre) + 22, y0 + H - 6)} a="end" k>Cierre {nf(cierre)}</T></>}
          <circle cx={x(t)} cy={y(hoy)} r={6} fill="var(--venta)" stroke="var(--tarjeta)" strokeWidth={2} />
          <T x={t > N * 0.75 ? x(t) - 10 : x(t) + 2} y={Math.min(y(hoy) + 26, y0 + H - 6)} a={t > N * 0.75 ? 'end' : 'start'} k>Hoy {nf(hoy)}</T>
          {[1, 8, 15, 22, N].map((i) => <T key={i} x={x(i)} y={y0 + H + 20} a="middle">{i}</T>)}
          {Array.from({ length: N }, (_, i) => i + 1).map((i) => <rect key={i} className="zona" x={x(i - 1)} y={y0} width={(w - l - d) / N} height={H}
            data-detalle={`${i} de ${nombreMes(mes)}\n${i <= t ? `Vendido ${nf(c[i])}` : `Proyección ${nf(hoy + ((cierre - hoy) * (i - t)) / (N - t))}`}\nNecesario ${nf((meta * i) / N)}`} />)}
        </svg>
      );
    }}</Grafica>
  );
}

/** Lo vendido hasta cada día, contra la meta y contra el mes anterior. */
export function GraficaAcumulada({ mes, ahora, antes, previo, meta }: { mes: string; ahora: number[]; antes: number[] | null; previo: string | null; meta: number | null }) {
  const t = ahora.length - 1, N = Math.max(diasDelMes(mes), antes ? antes.length - 1 : 0);
  return (
    <>
      <Leyenda items={[['var(--venta)', nombreMes(mes)], ...(previo ? [['var(--suave)', `${nombreMes(previo)} (punteada)`] as const] : [])]} />
      <Grafica alto={260}>{(w) => {
        const l = 54, d = 10, H = 210, y0 = 22, mx = tope(Math.max(1, meta ?? 0, ahora[t], ...(antes ?? [])) * 1.02);
        const x = (i: number) => l + (i / N) * (w - l - d), y = (v: number) => y0 + H - (v / mx) * H, curva = (c: number[]) => `M${c.map((v, i) => `${x(i)} ${y(v)}`).join('L')}`;
        return (
          <svg height={y0 + H + 26} role="img" aria-label="Ventas acumuladas del mes">
            {[0, 0.5, 1].map((k) => <g key={k}><Eje x1={l} x2={w - d} y={y(mx * k)} base={!k} /><T x={l - 7} y={y(mx * k) + 4} a="end">{nf(mx * k)}</T></g>)}
            <path fill="var(--venta)" opacity={0.12} d={`${curva(ahora)}L${x(t)} ${y(0)}L${x(0)} ${y(0)}z`} />
            {meta !== null && <><path stroke="var(--suave)" strokeWidth={1.5} strokeDasharray="6 4" d={`M${l} ${y(meta)}H${w - d}`} /><T x={l + 6} y={y(meta) - 8} k>Meta {nf(meta)}</T></>}
            {antes && <path fill="none" stroke="var(--suave)" strokeWidth={2} strokeDasharray="4 4" strokeLinejoin="round" d={curva(antes)} />}
            <path fill="none" stroke="var(--venta)" strokeWidth={2.5} strokeLinejoin="round" d={curva(ahora)} />
            <circle cx={x(t)} cy={y(ahora[t])} r={5} fill="var(--venta)" stroke="var(--tarjeta)" strokeWidth={2} />
            {[1, 8, 15, 22, 30].filter((i) => i <= N).map((i) => <T key={i} x={x(i)} y={y0 + H + 20} a="middle">{i}</T>)}
            {Array.from({ length: N }, (_, i) => i + 1).map((i) => <rect key={i} className="zona" x={x(i - 1)} y={y0} width={(w - l - d) / N} height={H}
              data-detalle={[`Día ${i}`, i <= t ? `${nombreMes(mes)}: ${nf(ahora[i])}` : '', previo && antes && i < antes.length ? `${nombreMes(previo)}: ${nf(antes[i])}` : ''].filter(Boolean).join('\n')} />)}
          </svg>
        );
      }}</Grafica>
    </>
  );
}

export function GraficaFlujo({ tramos }: { tramos: Tramo[] }) {
  return (
    <>
      <Leyenda items={[['var(--prod)', 'Producción'], ['var(--venta)', 'Ventas'], ['var(--especial)', 'Casos especiales']]} />
      <Grafica alto={390}>{(w) => {
        const l = 54, d = 8, H = 96, y0 = 22 + H, sy = y0 + H + 64, SH = 74, n = tramos.length, bw = (w - l - d) / n, cw = Math.max(1, Math.min(22, bw - 2));
        const mx = tope(Math.max(1, ...tramos.map((b) => Math.max(b.entra, b.ventas + b.especiales)))), ms = tope(Math.max(1, ...tramos.map((b) => b.existencia))), k = H / mx;
        const cx = (i: number) => l + (i + 0.5) * bw, ey = (v: number) => sy + SH - (Math.max(0, v) / ms) * SH, cada = Math.ceil(n / Math.max(2, Math.floor((w - l) / 74)));
        return (
          <svg height={sy + SH + 26} role="img" aria-label="Producción, salidas y existencia">
            {([[y0 - H, mx], [y0 - H / 2, mx / 2], [y0, 0], [y0 + H / 2, mx / 2], [y0 + H, mx]] as const).map(([y, v], i) => <g key={i}><Eje x1={l} x2={w - d} y={y} base={!v} /><T x={l - 7} y={y + 4} a="end">{nf(v)}</T></g>)}
            <T x={l} y={12} k>Entra: producción</T><T x={l} y={y0 + H + 20} k>Sale: ventas y casos especiales</T><T x={l} y={sy - 11} k>Existencia al cierre</T>
            {tramos.map((b, i) => <g key={b.a}>
              <Columna x={cx(i) - cw / 2} y={y0 - b.entra * k} w={cw} h={b.entra * k} color="var(--prod)" />
              <Columna x={cx(i) - cw / 2} y={y0 + 1} w={cw} h={b.ventas * k} color="var(--venta)" abajo />
              {b.especiales > 0 && <rect x={cx(i) - cw / 2} y={y0 + 3 + b.ventas * k} width={cw} height={Math.max(2, b.especiales * k)} fill="var(--especial)" />}
            </g>)}
            <Eje x1={l} x2={w - d} y={sy} /><Eje x1={l} x2={w - d} y={sy + SH} base /><T x={l - 7} y={sy + 4} a="end">{nf(ms)}</T><T x={l - 7} y={sy + SH + 4} a="end">0</T>
            <path fill="var(--prod)" opacity={0.12} d={`M${cx(0)} ${sy + SH}${tramos.map((b, i) => `L${cx(i)} ${ey(b.existencia)}`).join('')}L${cx(n - 1)} ${sy + SH}z`} />
            <path fill="none" stroke="var(--prod)" strokeWidth={2} strokeLinejoin="round" d={`M${tramos.map((b, i) => `${cx(i)} ${ey(b.existencia)}`).join('L')}`} />
            <circle cx={cx(n - 1)} cy={ey(tramos[n - 1].existencia)} r={5} fill="var(--prod)" stroke="var(--tarjeta)" strokeWidth={2} />
            {tramos.map((b, i) => <g key={b.a}>
              {(n - 1 - i) % cada === 0 && <T x={Math.max(l + 18, Math.min(cx(i), w - d - 18))} y={sy + SH + 20} a="middle">{b.nombre}</T>}
              <rect className="zona" x={l + i * bw} y={16} width={bw} height={sy + SH - 16} data-detalle={`${fechaLarga(b.a)}${b.b !== b.a ? ` – ${fechaLarga(b.b)}` : ''}\nProducción ${nf(b.entra)}\nVentas ${nf(b.ventas)}\nCasos especiales ${nf(b.especiales)}\nExistencia ${nf(b.existencia)}`} />
            </g>)}
          </svg>
        );
      }}</Grafica>
    </>
  );
}

export function GraficaSemanas({ semanas, conAntes }: { semanas: ReturnType<Resumen['semanas']>; conAntes: boolean }) {
  return (
    <>
      <Leyenda items={[['var(--venta)', '6 kg'], ['var(--venta-claro)', '3 kg'], ...(conAntes ? [['var(--tinta)', 'Mes anterior (línea)'] as const] : [])]} />
      <Grafica alto={260}>{(w) => {
        const l = 54, d = 6, H = 210, y0 = 22 + H, n = semanas.length, bw = (w - l - d) / n, cw = Math.min(24, bw - 10), mx = tope(Math.max(1, ...semanas.map((s) => Math.max(s.kg3 + s.kg6, s.antes)))), k = H / mx;
        return (
          <svg height={y0 + 26} role="img" aria-label="Ventas por semana">
            {[0, 0.5, 1].map((f) => <g key={f}><Eje x1={l} x2={w - d} y={y0 - H * f} base={!f} /><T x={l - 7} y={y0 - H * f + 4} a="end">{nf(mx * f)}</T></g>)}
            {semanas.map((s, i) => {
              const cx = l + (i + 0.5) * bw, tot = s.kg3 + s.kg6, choca = s.antes * k > tot * k - 6 && s.antes * k < tot * k + 24;
              return (
                <g key={s.rango}>
                  <rect x={cx - cw / 2} y={y0 - s.kg6 * k} width={cw} height={s.kg6 * k} fill="var(--venta)" />
                  <Columna x={cx - cw / 2} y={y0 - tot * k - 2} w={cw} h={s.kg3 * k} color="var(--venta-claro)" />
                  {s.antes > 0 && <path stroke="var(--tinta)" strokeWidth={2} d={`M${cx - cw / 2 - 6} ${y0 - s.antes * k}h${cw + 12}`} />}
                  {tot > 0 && <T x={cx} y={y0 - (choca ? Math.max(tot, s.antes) : tot) * k - 10} a="middle" k>{nf(tot)}</T>}
                  <T x={cx} y={y0 + 20} a="middle">{s.rango}</T>
                  <rect className="zona" x={l + i * bw} y={22} width={bw} height={H} data-detalle={`Días ${s.rango}\n3 kg: ${nf(s.kg3)}\n6 kg: ${nf(s.kg6)}\nTotal ${nf(tot)}${conAntes ? `\nMes anterior ${nf(s.antes)}` : ''}`} />
                </g>
              );
            })}
          </svg>
        );
      }}</Grafica>
    </>
  );
}

export function BarrasCompradores({ filas, enCurso }: { filas: Comprador[]; enCurso: boolean }) {
  const mx = Math.max(1, ...filas.map((d) => Math.max(d.ahora, d.antes)));
  if (!filas.length) return <p>No hay ventas en este mes.</p>;
  return (
    <Grafica>{() => (
      <>
        <div className="barras">{filas.map((d) => [
          <span key={`n${d.id}`}>{d.nombre}{!d.activo && <span style={{ color: 'var(--suave)' }}> (inactivo)</span>}</span>,
          <span key={`b${d.id}`} className="pista" data-detalle={`${d.nombre}\nEste mes: ${nf(d.ahora)}\nMes anterior: ${nf(d.antes)}`}>
            <i style={{ width: `${(d.ahora / mx) * 100}%`, background: d.id ? 'var(--venta)' : 'var(--prod)' }} />{d.antes > 0 && <u style={{ left: `${(d.antes / mx) * 100}%` }} />}
          </span>,
          <b key={`v${d.id}`}>{nf(d.ahora)}</b>,
        ])}</div>
        <div style={{ marginTop: 14 }}><Leyenda items={[...(filas.some((d) => d.id === 0) ? [['var(--prod)', 'Tienda'] as const] : []), ['var(--venta)', 'Distribuidores'], ['var(--tinta)', `${enCurso ? 'Mismos días del mes' : 'Mes'} anterior (línea)`]]} /></div>
      </>
    )}</Grafica>
  );
}

export function BarrasCuentas({ c, cierre }: { c: ReturnType<Resumen['cuentas']>; cierre: string }) {
  let nivel = c.inicio;
  const filas: [string, number, number, string, string][] = [['Inicio del mes', 0, c.inicio, 'var(--suave)', nf(c.inicio)]];
  for (const [n, v, s, color] of [['Producción', c.P, 1, 'var(--prod)'], ['Ventas', c.V, -1, 'var(--venta)'], ['Defectuosas', c.D, -1, 'var(--especial)'], ['Eventos y regalos', c.O, -1, 'var(--especial)']] as const) {
    filas.push([n, s > 0 ? nivel : nivel - v, v, color, v ? `${s > 0 ? '+' : '−'}${nf(v)}` : '0']);
    nivel += s * v;
  }
  filas.push([cierre, 0, c.cierre, 'var(--suave)', nf(c.cierre)]);
  const mx = Math.max(1, ...filas.map(([, a, b]) => a + b));
  return (
    <Grafica>{() => <div className="barras" style={{ rowGap: 16 }}>{filas.map(([n, a, v, color, t]) => [
      <span key={`n${n}`}>{n}</span>,
      <span key={`b${n}`} className="pista" data-detalle={`${n}\n${t} bolsas`}><i style={{ left: `${(Math.max(0, a) / mx) * 100}%`, width: `${v > 0 ? Math.max(0.6, (v / mx) * 100) : 0}%`, background: color, borderRadius: 3 }} /></span>,
      <b key={`v${n}`}>{t}</b>,
    ])}</div>}</Grafica>
  );
}

const ORDEN = [1, 2, 3, 4, 5, 6, 0];
const horaCorta = (h: number): string => `${h > 12 ? h - 12 : h}${h < 12 ? 'a' : 'p'}`;
export const pico = (v: number[][]): { dia: number; hora: number; q: number } => {
  let m = { dia: 1, hora: 6, q: 0 };
  v.forEach((f, dia) => f.forEach((q, j) => { if (q > m.q) m = { dia, hora: 6 + j * 2, q }; }));
  return m;
};
export function MapaHoras({ v }: { v: number[][] }) {
  const m = pico(v);
  return (
    <Grafica alto={240}>{(w) => {
      const l = 40, cw = (w - l) / 7, rh = 30;
      return (
        <svg height={30 + 7 * rh} role="img" aria-label="Ventas por día y hora">
          {Array.from({ length: 7 }, (_, j) => <T key={j} x={l + (j + 0.5) * cw} y={15} a="middle">{horaCorta(6 + j * 2)}{cw >= 58 && `–${horaCorta(8 + j * 2)}`}</T>)}
          {ORDEN.map((dia, i) => <g key={dia}>
            <T x={0} y={26 + i * rh + 19}>{DIAS[dia].slice(0, 3)}</T>
            {v[dia].map((q, j) => <rect key={j} x={l + j * cw + 1} y={27 + i * rh} width={Math.max(0, cw - 2)} height={rh - 2} rx={4}
              fill={q > 0 ? `color-mix(in oklab, var(--venta) ${12 + Math.round((q / m.q) * 5) * 17}%, var(--tarjeta))` : 'var(--rejilla)'} data-detalle={`${DIAS[dia]}, ${horaCorta(6 + j * 2)}–${horaCorta(8 + j * 2)}\n${nf(q)} bolsas en promedio`} />)}
          </g>)}
        </svg>
      );
    }}</Grafica>
  );
}

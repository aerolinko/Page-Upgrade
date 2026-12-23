'use client';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { MESES_NOMBRE, type FiltroPeso } from '../lib/dominio.ts';
import { IconoBaja, IconoDerecha, IconoIzquierda, IconoSube, IconoTabla } from './iconos';

export interface Tabla { titulos: string[]; filas: (string | number)[][] }

export function Tarjeta({ titulo, sub, filtros, tabla, children }: { titulo: string; sub?: ReactNode; filtros?: ReactNode; tabla?: Tabla; children: ReactNode }) {
  const [verTabla, setVerTabla] = useState(false);
  return (
    <Card sx={{ height: '100%' }}>
      <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, height: '100%' }}>
        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="h3" component="h2">{titulo}</Typography>
            {sub && <Typography component="div" variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>{sub}</Typography>}
          </Box>
          {tabla && <IconButton onClick={() => setVerTabla(!verTabla)} aria-label={`${titulo}: ver como tabla`} aria-pressed={verTabla} sx={{ mt: -1, mr: -1 }}><IconoTabla /></IconButton>}
        </Box>
        {filtros && <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.25, alignItems: 'center' }}>{filtros}</Box>}
        {tabla && verTabla ? (
          <TableContainer sx={{ maxHeight: 380 }}>
            <Table size="small" stickyHeader>
              <TableHead><TableRow>{tabla.titulos.map((t, i) => <TableCell key={t} align={i ? 'right' : 'left'}>{t}</TableCell>)}</TableRow></TableHead>
              <TableBody>{tabla.filas.map((f, i) => <TableRow key={i}>{f.map((c, j) => <TableCell key={j} align={j ? 'right' : 'left'}>{c}</TableCell>)}</TableRow>)}</TableBody>
            </Table>
          </TableContainer>
        ) : <Box sx={{ flex: 1 }}>{children}</Box>}
      </CardContent>
    </Card>
  );
}

/** Mide el espacio disponible y muestra el detalle de lo que se toca. */
export function Grafica({ alto, children }: { alto?: number; children: (ancho: number) => ReactNode }) {
  const caja = useRef<HTMLDivElement>(null);
  const [ancho, setAncho] = useState(0);
  const [globo, setGlobo] = useState<{ t: string; x: number; y: number } | null>(null);
  useEffect(() => {
    const el = caja.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setAncho(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const mover = (e: PointerEvent) => {
    const t = e.target instanceof Element ? e.target.closest('[data-detalle]')?.getAttribute('data-detalle') : null;
    setGlobo(t ? { t, x: Math.min(e.clientX + 14, window.innerWidth - 200), y: e.clientY + 18 } : null);
  };
  return (
    <div ref={caja} className="graf" style={{ minHeight: alto }} onPointerMove={mover} onPointerDown={mover} onPointerLeave={() => setGlobo(null)}>
      {ancho > 0 && children(ancho)}
      {globo && <div className="globo" style={{ left: Math.max(8, globo.x), top: globo.y }}>{globo.t}</div>}
    </div>
  );
}

export function Opciones<T extends string>({ valor, lista, alCambiar, nombre, lleno }: { valor: T | null; lista: readonly (readonly [T, ReactNode])[]; alCambiar: (v: T) => void; nombre: string; lleno?: boolean }) {
  return (
    <ToggleButtonGroup exclusive size="small" color="primary" fullWidth={lleno} value={valor} aria-label={nombre} onChange={(_e, v: T | null) => { if (v !== null) alCambiar(v); }}>
      {lista.map(([v, t]) => <ToggleButton key={v} value={v}>{t}</ToggleButton>)}
    </ToggleButtonGroup>
  );
}
const PESOS_FILTRO = [['ambos', 'Ambos'], ['3', '3 kg'], ['6', '6 kg']] as const;
export const FiltroBolsa = ({ valor, alCambiar }: { valor: FiltroPeso; alCambiar: (v: FiltroPeso) => void }) => <Opciones nombre="Tamaño de bolsa" valor={valor} lista={PESOS_FILTRO} alCambiar={alCambiar} />;

/** Mes y año por separado, más las flechas para ir de uno en uno. `meses` son los que tienen datos, en orden. */
export function SelectorMes({ mes, meses, alCambiar }: { mes: string; meses: string[]; alCambiar: (m: string) => void }) {
  const i = meses.indexOf(mes), [anio, m] = mes.split('-'), anios = [...new Set(meses.map((x) => x.slice(0, 4)))].reverse();
  const irAnio = (a: string) => {
    const deEse = meses.filter((x) => x.startsWith(a)); // si ese año no tiene el mismo mes, va al más cercano
    alCambiar(deEse.find((x) => x >= `${a}-${m}`) ?? deEse[deEse.length - 1]);
  };
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
      <IconButton aria-label="Mes anterior" disabled={i <= 0} onClick={() => alCambiar(meses[i - 1])}><IconoIzquierda /></IconButton>
      <TextField select size="small" label="Mes" value={m} onChange={(e) => alCambiar(`${anio}-${e.target.value}`)} sx={{ width: 136, '& .MuiInputBase-root': { bgcolor: 'background.paper' } }}>
        {MESES_NOMBRE.map((n, k) => { const v = String(k + 1).padStart(2, '0'); return <MenuItem key={v} value={v} disabled={!meses.includes(`${anio}-${v}`)}>{n}</MenuItem>; })}
      </TextField>
      <TextField select size="small" label="Año" value={anio} onChange={(e) => irAnio(e.target.value)} sx={{ width: 92, '& .MuiInputBase-root': { bgcolor: 'background.paper' } }}>
        {anios.map((a) => <MenuItem key={a} value={a}>{a}</MenuItem>)}
      </TextField>
      <IconButton aria-label="Mes siguiente" disabled={i >= meses.length - 1} onClick={() => alCambiar(meses[i + 1])}><IconoDerecha /></IconButton>
    </Box>
  );
}

export function Cambio({ ahora, antes }: { ahora: number; antes: number }) {
  if (antes <= 0) return null;
  const p = Math.round(((ahora - antes) / antes) * 100);
  if (p === 0) return <Chip size="small" variant="outlined" label="igual" />;
  return <Chip size="small" variant="outlined" color={p >= 0 ? 'success' : 'error'} icon={p >= 0 ? <IconoSube /> : <IconoBaja />} label={`${p >= 0 ? '+' : '−'}${Math.abs(p)} %`} />;
}

export function Curva({ valores, color, alto = 36 }: { valores: number[]; color: string; alto?: number }) {
  const mx = Math.max(1, ...valores), n = Math.max(1, valores.length - 1);
  return (
    <svg viewBox="0 0 100 34" preserveAspectRatio="none" aria-hidden="true" style={{ display: 'block', width: '100%', height: alto }}>
      <path fill="none" stroke={color} strokeWidth={2} vectorEffect="non-scaling-stroke" strokeLinejoin="round" d={`M${valores.map((v, i) => `${2 + (i / n) * 96} ${31 - (Math.max(0, v) / mx) * 27}`).join('L')}`} />
    </svg>
  );
}

export const Leyenda = ({ items }: { items: readonly (readonly [string, string])[] }) => (
  <div className="leyenda">{items.map(([c, t]) => <span key={t}><i style={{ background: c }} />{t}</span>)}</div>
);

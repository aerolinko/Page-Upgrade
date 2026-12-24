'use client';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import Chip from '@mui/material/Chip';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { mayuscula, nf, nombreMes, Resumen, type DatosResumen } from '../lib/dominio.ts';
import { fichaAnio, type Estado, type TarjetaMes } from '../lib/reporte.ts';
import { Opciones } from './piezas';

const COLOR: Record<Estado, 'success' | 'error' | 'primary'> = { Lograda: 'success', 'No lograda': 'error', 'En curso': 'primary' };

/** Todos los meses de un año. Cada tarjeta abre el reporte de ese mes. */
export function Reportes({ datos, pedido }: { datos: DatosResumen; pedido: string }) {
  const r = useMemo(() => new Resumen(datos), [datos]), anios = useMemo(() => [...new Set(r.meses().map((m) => m.slice(0, 4)))].reverse(), [r]);
  const [anio, setAnio] = useState(anios.includes(pedido) ? pedido : anios[0]), { titulo, nota, meses } = useMemo(() => fichaAnio(r, anio), [r, anio]);
  const cambiar = (a: string) => { setAnio(a); window.history.replaceState(null, '', `/reportes?anio=${a}`); }; // para volver al mismo año desde un mes
  const mx = Math.max(1, ...meses.map((m) => Math.max(m.vendido, m.meta ?? 0))) * 1.08, pico = Math.max(1, ...meses.flatMap((m) => m.dias));
  return (
    <>
      {anios.length > 1 && <Box>{anios.length <= 4
        ? <Opciones nombre="Año" valor={anio} lista={anios.map((a) => [a, a] as const)} alCambiar={cambiar} />
        : <TextField select size="small" label="Año" value={anio} onChange={(e) => cambiar(e.target.value)} sx={{ width: 120 }}>{anios.map((a) => <MenuItem key={a} value={a}>{a}</MenuItem>)}</TextField>}</Box>}
      <Box>
        <Typography variant="h2" aria-live="polite">{titulo}</Typography>
        <Typography color="text.secondary" sx={{ mt: 0.5 }}>{nota} Toca un mes para ver su reporte.</Typography>
      </Box>
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 250px), 1fr))' }}>
        {meses.map((m) => <Mes key={m.mes} m={m} mx={mx} pico={pico} />)}
      </Box>
    </>
  );
}

function Mes({ m, mx, pico }: { m: TarjetaMes; mx: number; pico: number }) {
  return (
    <Card>
      <CardActionArea component={Link} href={`/reportes/${m.mes}`} sx={{ p: 2, height: '100%', display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', justifyContent: 'stretch', justifyItems: 'stretch', gap: 0.75, alignContent: 'start' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, minHeight: 24 }}>
          <Typography variant="h3" component="h2">{mayuscula(nombreMes(m.mes))}</Typography>
          {m.estado && <Chip size="small" variant="outlined" color={COLOR[m.estado]} label={m.estado} />}
        </Box>
        <Typography variant="h4" component="p">{nf(m.vendido)} <Typography component="span" color="text.secondary">bolsas</Typography></Typography>
        <Box aria-hidden="true" sx={{ position: 'relative', height: 12, my: 0.5, borderRadius: '3px', bgcolor: 'var(--rejilla)' }}>
          <Box sx={{ width: `${(m.vendido / mx) * 100}%`, height: '100%', borderRadius: '3px', bgcolor: 'var(--prod)' }} />
          {m.meta !== null && <Box sx={{ position: 'absolute', top: -3, bottom: -3, left: `${(m.meta / mx) * 100}%`, width: '2px', bgcolor: 'var(--tinta)' }} />}
        </Box>
        <Typography variant="body2" color="text.secondary">{m.meta === null ? 'Sin meta' : `Meta ${nf(m.meta)}`}<br />{m.nota || '\u00a0'}</Typography>
        <svg viewBox="0 0 186 34" preserveAspectRatio="none" aria-hidden="true" style={{ display: 'block', width: '100%', height: 36 }}>
          {m.dias.map((q, i) => <rect key={i} x={i * 6} width={4.4} y={34 - (q / pico) * 34} height={(q / pico) * 34} fill="var(--venta)" />)}
        </svg>
      </CardActionArea>
    </Card>
  );
}
